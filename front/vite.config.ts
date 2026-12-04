import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Forward /api requests to the Next.js backend during development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
  preview: {
    allowedHosts: ["psu-internship.onrender.com", "psu-internship-1.onrender.com"],
    proxy: {
      "/api": {
        target: process.env.API_PROXY_TARGET || "https://psu-internship.onrender.com",
        changeOrigin: true,
        xfwd: true,
      },
    },
  },
});
