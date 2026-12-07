import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "https://baca-kuat.harithnabilf.workers.dev" } },
  build: { outDir: "dist", sourcemap: false },
});
