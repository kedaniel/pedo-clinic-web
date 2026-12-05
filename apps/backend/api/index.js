// Vercel entry: one serverless function serves the whole API (vercel.json rewrites every path here).
// Built output only; `pnpm build` writes dist/ first.
import { createApp } from "../dist/app.js";

export default createApp();
