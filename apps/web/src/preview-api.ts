// A Vercel preview of the website (pedo-clinic-web-git-<branch>-<team>.vercel.app) talks to the API preview of
// the same branch, whose database holds that branch's demo data (DECISIONS.md 28). Production and local work keep
// VITE_API_URL. Pure, so it is tested without a browser.

export function previewApiUrl(hostname: string): string | null {
  const match = /^pedo-clinic-web-(git-[a-z0-9-]+\.vercel\.app)$/.exec(hostname);
  return match ? `https://pedo-clinic-api-${match[1]}` : null;
}
