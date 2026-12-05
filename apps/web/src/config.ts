// The only reader of import.meta.env in the web app.
export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
