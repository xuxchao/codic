import { spawnSync } from "node:child_process";

const pnpmEntry = process.env.npm_execpath;
if (!pnpmEntry) {
  throw new Error("pnpm entry point is unavailable");
}

export function runPnpm(args) {
  const result = spawnSync(process.execPath, [pnpmEntry, ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
