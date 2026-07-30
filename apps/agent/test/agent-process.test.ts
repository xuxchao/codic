import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const agentEntry = path.resolve(testDirectory, "../dist/index.js");
const children = new Set<ChildProcessWithoutNullStreams>();

afterEach(() => {
  for (const child of children) {
    child.kill();
  }
  children.clear();
});

async function exchangeLine(line: string): Promise<{
  response: unknown;
  stdoutLines: string[];
  diagnostics: string;
}> {
  const child = spawn(process.execPath, [agentEntry], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  children.add(child);

  const stdout = createInterface({ input: child.stdout });
  const stdoutLines: string[] = [];
  stdout.on("line", (outputLine) => stdoutLines.push(outputLine));

  let diagnostics = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    diagnostics += chunk;
  });

  const response = new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Agent did not respond. stderr: ${diagnostics}`));
    }, 2_000);
    stdout.once("line", (line) => {
      clearTimeout(timeout);
      resolve(line);
    });
    child.once("error", reject);
  });

  child.stdin.write(`${line}\n`);
  const responseLine = await response;
  await new Promise((resolve) => setTimeout(resolve, 25));
  return {
    response: JSON.parse(responseLine),
    stdoutLines,
    diagnostics,
  };
}

async function exchange(request: unknown): Promise<unknown> {
  return (await exchangeLine(JSON.stringify(request))).response;
}

describe("agent process protocol", () => {
  test("exchanges identity, protocol version, capabilities, and platform during initialization", async () => {
    const response = await exchange({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        client: { name: "codic-desktop", version: "0.0.0" },
        protocolVersion: "1.0.0",
        capabilities: ["workspace-selection"],
        platform: { os: "win32", arch: "x64" },
      },
    });

    expect(response).toEqual({
      jsonrpc: "2.0",
      id: 1,
      result: {
        server: { name: "codic-agent", version: "0.0.0" },
        protocolVersion: "1.0.0",
        capabilities: ["initialize"],
        platform: { os: process.platform, arch: process.arch },
      },
    });
  });

  test("rejects an initialization handshake with an incompatible protocol version", async () => {
    const response = await exchange({
      jsonrpc: "2.0",
      id: 2,
      method: "initialize",
      params: {
        client: { name: "codic-desktop", version: "0.0.0" },
        protocolVersion: "2.0.0",
        capabilities: [],
        platform: { os: "win32", arch: "x64" },
      },
    });

    expect(response).toEqual({
      jsonrpc: "2.0",
      id: 2,
      error: {
        code: -32001,
        message: "Unsupported protocol version",
        data: { supportedProtocolVersion: "1.0.0" },
      },
    });
  });

  test("rejects an initialization handshake that fails shared schema validation", async () => {
    const response = await exchange({
      jsonrpc: "2.0",
      id: 3,
      method: "initialize",
      params: {
        protocolVersion: "1.0.0",
        capabilities: [],
        platform: { os: "win32", arch: "x64" },
      },
    });

    expect(response).toEqual({
      jsonrpc: "2.0",
      id: 3,
      error: {
        code: -32602,
        message: "Invalid params",
      },
    });
  });

  test("rejects malformed JSON without crashing the protocol process", async () => {
    const { response } = await exchangeLine("{");

    expect(response).toEqual({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: -32700,
        message: "Parse error",
      },
    });
  });

  test("keeps diagnostics on stderr and protocol messages on stdout", async () => {
    const streams = await exchangeLine(
      JSON.stringify({
        jsonrpc: "2.0",
        id: "stream-check",
        method: "initialize",
        params: {
          client: { name: "codic-desktop", version: "0.0.0" },
          protocolVersion: "1.0.0",
          capabilities: [],
          platform: { os: "win32", arch: "x64" },
        },
      }),
    );

    expect(streams.stdoutLines).toHaveLength(1);
    expect(JSON.parse(streams.stdoutLines[0]!)).toMatchObject({
      jsonrpc: "2.0",
      id: "stream-check",
      result: { protocolVersion: "1.0.0" },
    });
    expect(streams.diagnostics).toContain("codic-agent ready");
  });
});
