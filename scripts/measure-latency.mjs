// Measures the live app from wherever it runs (a GitHub runner, or a laptop in Cairo): cold and warm API times,
// the CORS preflight the browser adds to every signed-in call, the region Vercel runs the function in, and the web
// bundle size. Read-only: GET and OPTIONS on public paths, nothing signed in, nothing written.
// Usage: node scripts/measure-latency.mjs [apiUrl] [webUrl]
const API = process.argv[2] ?? "https://pedo-clinic-api.vercel.app";
const WEB = process.argv[3] ?? "https://pedo-clinic-web.vercel.app";

async function timed(url, init = {}) {
  const start = performance.now();
  const res = await fetch(url, { ...init, cache: "no-store" });
  const body = await res.arrayBuffer();
  return {
    ms: Math.round(performance.now() - start),
    status: res.status,
    bytes: body.byteLength,
    headers: res.headers,
  };
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function main() {
  const first = await timed(`${API}/health`);
  console.log(
    `API /health first call: ${first.ms} ms (status ${first.status}), x-vercel-id ${first.headers.get("x-vercel-id")}`,
  );
  const warm = [];
  for (let i = 0; i < 10; i++) warm.push((await timed(`${API}/health`)).ms);
  console.log(`API /health warm: median ${median(warm)} ms, all ${warm.join(" ")}`);

  const preflight = await timed(`${API}/children-recent`, {
    method: "OPTIONS",
    headers: {
      origin: WEB,
      "access-control-request-method": "GET",
      "access-control-request-headers": "authorization,content-type",
    },
  });
  console.log(
    `Preflight OPTIONS: ${preflight.ms} ms, status ${preflight.status}, max-age ${preflight.headers.get("access-control-max-age") ?? "none"}`,
  );
  const gated = await timed(`${API}/children-recent`);
  console.log(
    `Signed-out GET /children-recent (token check only, no database): ${gated.ms} ms, status ${gated.status}`,
  );

  const page = await timed(WEB);
  const html = new TextDecoder().decode(await (await fetch(WEB)).arrayBuffer());
  console.log(
    `Web index.html: ${page.ms} ms, ${page.bytes} bytes, x-vercel-cache ${page.headers.get("x-vercel-cache")}`,
  );
  for (const src of html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)) {
    const asset = await timed(`${WEB}${src[1]}`, { headers: { "accept-encoding": "br, gzip" } });
    console.log(
      `  ${src[1]}: ${asset.ms} ms, ${asset.bytes} bytes decoded, cache-control ${asset.headers.get("cache-control")}`,
    );
  }
}

await main();
