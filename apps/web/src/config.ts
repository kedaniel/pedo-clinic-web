// The only reader of import.meta.env in the web app.
import { previewApiUrl, sameOriginApiUrl } from "./preview-api.ts";

export const API_URL: string =
  import.meta.env.VITE_PREVIEW_API_URL ||
  previewApiUrl(window.location.hostname) ||
  sameOriginApiUrl(window.location.hostname) ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:4000";

/**
 * Before launch the live site carries the fake demo accounts too, so Karen can try it (DECISIONS.md 32). Set to
 * false, and remove the demo data, before real families use the app (TODO.md, "Before launch").
 */
const DEMO_ON_LIVE_BEFORE_LAUNCH = true;

/**
 * The demo profile switcher (DECISIONS.md 30) shows on a Vercel preview build, on this computer, and on the live
 * site while DEMO_ON_LIVE_BEFORE_LAUNCH is true.
 */
export const DEMO_SWITCHER: boolean =
  DEMO_ON_LIVE_BEFORE_LAUNCH ||
  Boolean(import.meta.env.VITE_PREVIEW_API_URL) ||
  ["localhost", "127.0.0.1"].includes(window.location.hostname);
