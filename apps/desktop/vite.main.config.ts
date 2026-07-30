import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  build: {
    emptyOutDir: true,
    lib: {
      entry: path.resolve(__dirname, "src/main/main.ts"),
      fileName: () => "main.cjs",
      formats: ["cjs"],
    },
    outDir: ".vite/build",
    rollupOptions: {
      external: [/^node:/, "electron"],
    },
    target: "node22",
  },
});
