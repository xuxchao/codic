import type { InitializeResult } from "@codic/protocol";

declare global {
  interface Window {
    codic: {
      initializeAgent(): Promise<InitializeResult>;
    };
  }
}

export {};
