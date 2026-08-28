import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const frontendRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: frontendRoot,
  base: "./",
  plugins: [react()],
  build: {
    outDir: resolve(frontendRoot, "../../build/frontend"),
    emptyOutDir: true,
    sourcemap: false
  },
  server: {
    strictPort: false,
    port: 5174
  }
});
