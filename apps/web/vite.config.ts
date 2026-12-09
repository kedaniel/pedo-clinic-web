import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig } from "vite";
import { previewApiUrl } from "./src/preview-api.ts";

// On a Vercel preview build, every link of that deployment (branch link or deployment link) talks to the API
// preview of the same branch: Vercel gives the build its branch host (DECISIONS.md 28).
const previewApi = process.env.VERCEL_ENV === "preview" ? previewApiUrl(process.env.VERCEL_BRANCH_URL ?? "") : null;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // "source" makes @pedo/shared resolve to its TypeScript source, so the web build never needs shared/dist.
  resolve: { conditions: ["source", ...defaultClientConditions] },
  server: { port: 5173 },
  define: { "import.meta.env.VITE_PREVIEW_API_URL": JSON.stringify(previewApi ?? "") },
});
