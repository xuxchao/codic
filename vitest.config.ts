import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["apps/agent/test/**/*.test.ts"],
  },
});
