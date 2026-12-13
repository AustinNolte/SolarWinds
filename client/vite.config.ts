import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "::",
    proxy: { "/api": process.env.BACKEND_ADDRESS ?? "http://localhost:3000" },
  },
});
