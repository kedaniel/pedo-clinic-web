// The only reader of import.meta.env in the web app.
import { previewApiUrl } from "./preview-api.ts";

export const API_URL: string =
  previewApiUrl(window.location.hostname) ?? import.meta.env.VITE_API_URL ?? "http://localhost:4000";
