import { contextBridge, ipcRenderer } from "electron";
import { initializeResultSchema, type InitializeResult } from "@codic/protocol";

const bridge = Object.freeze({
  async initializeAgent(): Promise<InitializeResult> {
    const result: unknown = await ipcRenderer.invoke("agent:initialize");
    return initializeResultSchema.parse(result);
  },
});

contextBridge.exposeInMainWorld("codic", bridge);
