import react from "@vitejs/plugin-react";
import { msw } from "msw/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  plugins: [react(), command === "serve" && msw({ mode: "worker-only" })],
}));
