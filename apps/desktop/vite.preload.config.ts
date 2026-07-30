import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  build: {
    emptyOutDir: false,
    outDir: ".vite/build",
    ssr: path.resolve(__dirname, "src/preload/preload.ts"),
    rollupOptions: {
      external: ["electron"],
      output: {
        entryFileNames: "preload.cjs",
        format: "cjs",
      },
    },
    target: "node22",
  },
});
