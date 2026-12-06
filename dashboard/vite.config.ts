import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: { assetsDir: "ui-assets" },
  server: {
    port: 5173,
    proxy: {
      "/farmos-api": { target: "http://localhost:8080", changeOrigin: true, rewrite: (p) => p.replace(/^\/farmos-api/, "") },
      "/iot-api": { target: "http://localhost:8001", changeOrigin: true, rewrite: (p) => p.replace(/^\/iot-api/, "") },
    },
  },
});
