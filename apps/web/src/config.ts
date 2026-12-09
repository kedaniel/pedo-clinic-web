// The only reader of import.meta.env in the web app.
import { previewApiUrl } from "./preview-api.ts";

export const API_URL: string =
  import.meta.env.VITE_PREVIEW_API_URL ||
  previewApiUrl(window.location.hostname) ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:4000";

/**
 * The demo profile switcher (DECISIONS.md 30) shows only on a Vercel preview build or on this computer, where the
 * database holds the fake demo accounts. A production build never has it: VITE_PREVIEW_API_URL is empty there.
 */
export const DEMO_SWITCHER: boolean =
  Boolean(import.meta.env.VITE_PREVIEW_API_URL) || ["localhost", "127.0.0.1"].includes(window.location.hostname);
