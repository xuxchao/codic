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

function getWindowsProcesses() {
  if (process.platform !== "win32") {
    return [];
  }
  const result = spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name | ConvertTo-Json -Compress",
    ],
    { encoding: "utf8", windowsHide: true },
  );
  if (result.status !== 0) {
    throw new Error(`Unable to inspect Windows processes: ${result.stderr}`);
  }
  const processes = JSON.parse(result.stdout);
  return Array.isArray(processes) ? processes : [processes];
}

function getDescendantElectronProcessIds(rootProcessId) {
  if (process.platform !== "win32" || !rootProcessId) {
    return [];
  }
  const processes = getWindowsProcesses();
  const descendantProcessIds = new Set([rootProcessId]);
  let foundDescendant = true;

  while (foundDescendant) {
    foundDescendant = false;
    for (const processInfo of processes) {
      if (
        descendantProcessIds.has(processInfo.ParentProcessId) &&
        !descendantProcessIds.has(processInfo.ProcessId)
      ) {
        descendantProcessIds.add(processInfo.ProcessId);
        foundDescendant = true;
      }
    }
  }

  return processes
    .filter(
      (processInfo) =>
        processInfo.Name?.toLowerCase() === "electron.exe" &&
        descendantProcessIds.has(processInfo.ProcessId),
    )
    .map((processInfo) => processInfo.ProcessId);
}

function killWindowsProcessTree(processId) {
  spawnSync("taskkill", ["/pid", String(processId), "/t", "/f"], {
    stdio: "ignore",
    windowsHide: true,
  });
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
    killWindowsProcessTree(forge.pid);
  } else {
    forge.kill("SIGTERM");
  }
}

let forgeError;
let launchedElectronProcessIds = [];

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
} catch (error) {
  forgeError = error;
} finally {
  launchedElectronProcessIds = getDescendantElectronProcessIds(forge.pid);
  stopProcessTree();
}

await new Promise((resolve) => setTimeout(resolve, 750));
const runningProcessIds = new Set(
  getWindowsProcesses().map((processInfo) => processInfo.ProcessId),
);
const leakedElectronProcessIds = launchedElectronProcessIds.filter(
  (processId) => runningProcessIds.has(processId),
);

for (const processId of leakedElectronProcessIds) {
  killWindowsProcessTree(processId);
}

if (forgeError) {
  throw forgeError;
}

if (leakedElectronProcessIds.length > 0) {
  throw new Error(
    `Forge start leaked Electron processes: ${leakedElectronProcessIds.join(", ")}`,
  );
}
