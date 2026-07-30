import { createInterface } from "node:readline";
import {
  initializeRequestSchema,
  initializeResponseSchema,
  jsonRpcErrorResponseSchema,
  PROTOCOL_VERSION,
} from "@codic/protocol";

const input = createInterface({ input: process.stdin });
process.stderr.write("codic-agent ready\n");

input.on("line", (line) => {
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    const response = jsonRpcErrorResponseSchema.parse({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" },
    });
    process.stdout.write(`${JSON.stringify(response)}\n`);
    return;
  }

  const parsedRequest = initializeRequestSchema.safeParse(message);

  if (!parsedRequest.success) {
    const candidateId =
      typeof message === "object" &&
      message !== null &&
      "id" in message &&
      (typeof message.id === "string" || typeof message.id === "number")
        ? message.id
        : null;
    const response = jsonRpcErrorResponseSchema.parse({
      jsonrpc: "2.0",
      id: candidateId,
      error: { code: -32602, message: "Invalid params" },
    });
    process.stdout.write(`${JSON.stringify(response)}\n`);
    return;
  }

  const request = parsedRequest.data;

  if (request.params.protocolVersion !== PROTOCOL_VERSION) {
    const response = jsonRpcErrorResponseSchema.parse({
      jsonrpc: "2.0",
      id: request.id,
      error: {
        code: -32001,
        message: "Unsupported protocol version",
        data: { supportedProtocolVersion: PROTOCOL_VERSION },
      },
    });
    process.stdout.write(`${JSON.stringify(response)}\n`);
    return;
  }

  const response = initializeResponseSchema.parse({
    jsonrpc: "2.0",
    id: request.id,
    result: {
      server: { name: "codic-agent", version: "0.0.0" },
      protocolVersion: PROTOCOL_VERSION,
      capabilities: ["initialize"],
      platform: { os: process.platform, arch: process.arch },
    },
  });

  process.stdout.write(`${JSON.stringify(response)}\n`);
});
