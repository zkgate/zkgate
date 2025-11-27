import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api": {
        target: "https://zkterm.io",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  preview: {
    allowedHosts: ["zkgate.tech", "www.zkgate.tech"],
    port: 4173,
    proxy: {
      "/api": {
        target: "https://zkterm.io",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(
    Boolean
  ),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
