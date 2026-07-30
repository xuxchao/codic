import { build } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const desktopDirectory = path.resolve(scriptDirectory, "..");

for (const configName of [
  "vite.main.config.ts",
  "vite.preload.config.ts",
  "vite.renderer.config.ts",
]) {
  await build({ configFile: path.join(desktopDirectory, configName) });
}
