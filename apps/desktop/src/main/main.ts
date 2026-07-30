import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initializeParamsSchema, PROTOCOL_VERSION } from "@codic/protocol";
import { AgentClient } from "./agent-client.js";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
let agentClient: AgentClient | undefined;

function getAgentClient(): AgentClient {
  if (!agentClient) {
    const agentEntry =
      process.env.CODIC_AGENT_ENTRY ??
      path.resolve(app.getAppPath(), "../agent/dist/index.js");
    agentClient = new AgentClient(agentEntry);
  }
  return agentClient;
}

function registerApplicationBridge(): void {
  ipcMain.handle("agent:initialize", () => {
    const params = initializeParamsSchema.parse({
      client: { name: "codic-desktop", version: app.getVersion() },
      protocolVersion: PROTOCOL_VERSION,
      capabilities: ["renderer-bridge"],
      platform: { os: process.platform, arch: process.arch },
    });
    return getAgentClient().initialize(params);
  });
}

async function createWindow(): Promise<void> {
  const window = new BrowserWindow({
    backgroundColor: "#f4f6f4",
    height: 760,
    minHeight: 620,
    minWidth: 860,
    show: false,
    title: "Codic",
    width: 1120,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(moduleDirectory, "preload.cjs"),
      sandbox: true,
    },
  });

  window.once("ready-to-show", () => window.show());

  const devServerUrl =
    typeof MAIN_WINDOW_VITE_DEV_SERVER_URL !== "undefined"
      ? MAIN_WINDOW_VITE_DEV_SERVER_URL
      : undefined;
  if (devServerUrl) {
    await window.loadURL(devServerUrl);
  } else {
    const rendererName =
      typeof MAIN_WINDOW_VITE_NAME !== "undefined"
        ? MAIN_WINDOW_VITE_NAME
        : "main_window";
    await window.loadFile(
      path.join(moduleDirectory, `../renderer/${rendererName}/index.html`),
    );
  }
}

app.whenReady().then(async () => {
  registerApplicationBridge();
  await createWindow();
});

app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => agentClient?.close());

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;
