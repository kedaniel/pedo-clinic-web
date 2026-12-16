// A Vercel preview of the website (pedo-clinic-web-git-<branch>-<team>.vercel.app) talks to the API preview of
// the same branch, whose database holds that branch's demo data (DECISIONS.md 28). Production and local work keep
// VITE_API_URL. Pure, so it is tested without a browser.

export function previewApiUrl(hostname: string): string | null {
  const match = /^pedo-clinic-web-(git-[a-z0-9-]+\.vercel\.app)$/.exec(hostname);
  return match ? `https://pedo-clinic-api-${match[1]}` : null;
}

/**
 * The live website reaches the API through its own /api path, which apps/web/vercel.json forwards to the API
 * project (plan P): no cross-origin request, so no CORS question before each call.
 */
export function sameOriginApiUrl(hostname: string): string | null {
  return hostname === "pedo-clinic-web.vercel.app" ? "/api" : null;
}
