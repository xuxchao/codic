import { runPnpm } from "../../../scripts/run-pnpm.mjs";

runPnpm(["--filter", "@codic/agent...", "build"]);
runPnpm(["exec", "electron-forge", "start"]);
