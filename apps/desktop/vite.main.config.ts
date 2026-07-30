import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  build: {
    emptyOutDir: true,
    outDir: ".vite/build",
    ssr: path.resolve(__dirname, "src/main/main.ts"),
    rollupOptions: {
      external: ["electron"],
      output: {
        entryFileNames: "main.js",
        format: "es",
      },
    },
    target: "node22",
  },
});
