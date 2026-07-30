import { _electron as electron, expect, test } from "@playwright/test";
import electronPath from "electron";
import { fileURLToPath } from "node:url";
import path from "node:path";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const desktopDirectory = path.resolve(testDirectory, "..");

test("renderer has only the validated bridge and can initialize the agent", async () => {
  const application = await electron.launch({
    executablePath: electronPath,
    args: [desktopDirectory],
  });

  try {
    const window = await application.firstWindow();
    await window.waitForLoadState("domcontentloaded");

    const exposedCapabilities = await window.evaluate(() => ({
      requireType: typeof Reflect.get(globalThis, "require"),
      processType: typeof Reflect.get(globalThis, "process"),
      bridgeKeys: Object.keys(window.codic),
    }));

    expect(exposedCapabilities).toEqual({
      requireType: "undefined",
      processType: "undefined",
      bridgeKeys: ["initializeAgent"],
    });

    const handshake = await window.evaluate(() => window.codic.initializeAgent());
    expect(handshake).toMatchObject({
      server: { name: "codic-agent", version: "0.0.0" },
      protocolVersion: "1.0.0",
      capabilities: ["initialize"],
    });

    await expect(window.getByRole("heading", { name: "Agent connected" })).toBeVisible();
    await expect(window.getByText("Protocol 1.0.0")).toBeVisible();
  } finally {
    await application.close();
  }
});
