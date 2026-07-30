import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import {
  initializeRequestSchema,
  initializeResponseSchema,
  jsonRpcErrorResponseSchema,
  type InitializeParams,
  type InitializeResult,
} from "@codic/protocol";

type PendingInitialization = {
  resolve: (result: InitializeResult) => void;
  reject: (error: Error) => void;
};

export class AgentClient {
  readonly #child: ChildProcessWithoutNullStreams;
  readonly #pending = new Map<string | number, PendingInitialization>();
  #nextRequestId = 1;

  constructor(agentEntry: string) {
    this.#child = spawn(process.execPath, [agentEntry], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });

    const protocolOutput = createInterface({ input: this.#child.stdout });
    protocolOutput.on("line", (line) => this.#handleProtocolLine(line));

    this.#child.stderr.setEncoding("utf8");
    this.#child.stderr.on("data", (diagnostic: string) => {
      console.error(`[agent] ${diagnostic.trimEnd()}`);
    });

    this.#child.once("exit", (code, signal) => {
      this.#rejectAll(
        new Error(`Agent exited before responding (code=${code}, signal=${signal})`),
      );
    });
    this.#child.once("error", (error) => this.#rejectAll(error));
  }

  initialize(params: InitializeParams): Promise<InitializeResult> {
    const id = this.#nextRequestId++;
    const request = initializeRequestSchema.parse({
      jsonrpc: "2.0",
      id,
      method: "initialize",
      params,
    });

    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.#child.stdin.write(`${JSON.stringify(request)}\n`, (error) => {
        if (error) {
          this.#pending.delete(id);
          reject(error);
        }
      });
    });
  }

  close(): void {
    this.#child.kill();
  }

  #handleProtocolLine(line: string): void {
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      this.#rejectAll(new Error("Agent emitted invalid JSON on stdout"));
      return;
    }

    const response = initializeResponseSchema.safeParse(message);
    if (response.success) {
      const pending = this.#pending.get(response.data.id);
      if (pending) {
        this.#pending.delete(response.data.id);
        pending.resolve(response.data.result);
      }
      return;
    }

    const errorResponse = jsonRpcErrorResponseSchema.safeParse(message);
    if (errorResponse.success) {
      const pending = this.#pending.get(errorResponse.data.id ?? "");
      if (pending) {
        this.#pending.delete(errorResponse.data.id ?? "");
        pending.reject(new Error(errorResponse.data.error.message));
      }
      return;
    }

    this.#rejectAll(new Error("Agent emitted a response that failed protocol validation"));
  }

  #rejectAll(error: Error): void {
    for (const pending of this.#pending.values()) {
      pending.reject(error);
    }
    this.#pending.clear();
  }
}
