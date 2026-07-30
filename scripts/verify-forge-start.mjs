import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const pnpmEntry = process.env.npm_execpath;

if (!pnpmEntry) {
  throw new Error("pnpm entry point is unavailable");
}

const forge = spawn(
  process.execPath,
  [pnpmEntry, "--filter", "@codic/desktop", "start"],
  {
    cwd: repositoryRoot,
    env: { ...process.env, CI: "1", FORCE_COLOR: "0" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);

let output = "";

function stopProcessTree() {
  if (forge.exitCode !== null || !forge.pid) {
    return;
  }
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(forge.pid), "/t", "/f"], {
      stdio: "ignore",
      windowsHide: true,
    });
  } else {
    forge.kill("SIGTERM");
  }
}

try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Forge start did not initialize the agent.\n${output}`));
    }, 30_000);

    const inspectOutput = (chunk) => {
      output += chunk.toString();
      if (
        output.includes("App threw an error during load") ||
        output.includes("ReferenceError: require is not defined")
      ) {
        clearTimeout(timeout);
        reject(new Error(`Forge main process failed to load.\n${output}`));
      } else if (output.includes("[agent] codic-agent ready")) {
        clearTimeout(timeout);
        resolve();
      }
    };

    forge.stdout.on("data", inspectOutput);
    forge.stderr.on("data", inspectOutput);
    forge.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    forge.once("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Forge exited before agent initialization (code=${code}).\n${output}`));
    });
  });
} finally {
  stopProcessTree();
}
