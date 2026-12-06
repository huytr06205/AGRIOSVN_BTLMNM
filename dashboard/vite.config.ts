import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    assetsDir: "ui-assets",
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["recharts"],
          maps: ["leaflet", "react-leaflet"],
          icons: ["lucide-react"],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/farmos-api": { target: "http://localhost:8080", changeOrigin: true, rewrite: (p) => p.replace(/^\/farmos-api/, "") },
      "/iot-api": { target: "http://localhost:8001", changeOrigin: true, rewrite: (p) => p.replace(/^\/iot-api/, "") },
    },
  },
});
