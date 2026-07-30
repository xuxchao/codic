import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  base: "./",
  plugins: [react()],
  root: path.resolve(__dirname, "src/renderer"),
  build: {
    emptyOutDir: true,
    outDir: path.resolve(__dirname, ".vite/renderer/main_window"),
  },
});
