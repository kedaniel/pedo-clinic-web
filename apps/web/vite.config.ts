import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // "source" makes @pedo/shared resolve to its TypeScript source, so the web build never needs shared/dist.
  resolve: { conditions: ["source", ...defaultClientConditions] },
  server: { port: 5173 },
});
