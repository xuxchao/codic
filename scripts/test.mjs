import { runPnpm } from "./run-pnpm.mjs";

runPnpm(["run", "build"]);
runPnpm(["exec", "vitest", "run"]);
runPnpm([
  "--dir",
  "apps/desktop",
  "exec",
  "playwright",
  "test",
  "test/renderer-bridge.test.ts",
]);
runPnpm(["run", "test:forge-start"]);
