import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { defineConfig } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";

export default defineConfig({
  root: path.resolve(__dirname, "client"),

  plugins: [
    react(),
    tailwindcss(),
    vitePluginManusRuntime(),
  ],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client/src"),
      "@shared": path.resolve(__dirname, "shared"),
    },
  },

  server: {
    port: 3000,
    host: true,
    allowedHosts: "all",

    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: p => p.replace(/^\/api/, ""),
      },
    },

    fs: {
      strict: false,
    },

    hmr: {
      overlay: true,
    },
  },
});
