// The only file that reads process.env. Everything else imports config() from here.
import { z } from "zod";

const emptyAsUnset = (v: unknown) => (v === "" ? undefined : v);

const envSchema = z.object({
  NODE_ENV: z.preprocess(emptyAsUnset, z.enum(["development", "test", "production"]).default("development")),
  PORT: z.preprocess(emptyAsUnset, z.coerce.number().int().positive().default(4000)),
  /** Pooled connection string at runtime (serverless). Migrations use DIRECT_DATABASE_URL via prisma.config.ts. */
  DATABASE_URL: z.preprocess(emptyAsUnset, z.url()),
  /**
   * The database a Vercel preview uses instead of DATABASE_URL (DECISIONS.md 29): a Neon preview branch with fake
   * demo data. A preview without it refuses to start, so a preview can never read or write production.
   */
  PREVIEW_DATABASE_URL: z.preprocess(emptyAsUnset, z.url().optional()),
  JWT_SECRET: z.preprocess(emptyAsUnset, z.string().min(32)),
  /** Comma-separated list of web origins allowed by CORS. */
  CORS_ORIGINS: z.preprocess(emptyAsUnset, z.string().default("http://localhost:5173")),
  /** Set by Vercel on every deployment ("production", "preview", "development"). */
  VERCEL_ENV: z.preprocess(emptyAsUnset, z.string().optional()),
  /** Set by Vercel: this deployment's branch URL, without https://. */
  VERCEL_BRANCH_URL: z.preprocess(emptyAsUnset, z.string().optional()),
  /** The one clinic time zone. Applied on the server; clients only format. */
  CLINIC_TIME_ZONE: z.preprocess(emptyAsUnset, z.string().default("Africa/Cairo")),
  /** Browser push (plan A5). Generate once with `npx web-push generate-vapid-keys`. All three or none. */
  WEB_PUSH_PUBLIC_KEY: z.preprocess(emptyAsUnset, z.string().optional()),
  WEB_PUSH_PRIVATE_KEY: z.preprocess(emptyAsUnset, z.string().optional()),
  /** A contact for push services, for example mailto:clinic@example.com. */
  WEB_PUSH_SUBJECT: z.preprocess(emptyAsUnset, z.string().optional()),
  /** Email (plan A5): an SMTP URL such as smtps://user:app-password@smtp.gmail.com:465, and the From line. */
  SMTP_URL: z.preprocess(emptyAsUnset, z.url().optional()),
  EMAIL_FROM: z.preprocess(emptyAsUnset, z.string().optional()),
  /** Lets the daily GitHub workflow run the scheduled jobs (POST /jobs/run). Unset: the route answers 404. */
  JOBS_TOKEN: z.preprocess(emptyAsUnset, z.string().min(32).optional()),
});

type Config = {
  env: "development" | "test" | "production";
  port: number;
  databaseUrl: string;
  jwtSecret: Uint8Array;
  corsOrigins: (string | RegExp)[];
  clinicTimeZone: string;
  /** Null when not set up: that reminder channel is off and the app says so. */
  webPush: { publicKey: string; privateKey: string; subject: string } | null;
  email: { smtpUrl: string; from: string } | null;
  jobsToken: string | null;
  /** Where links in reminders point: the first web origin. */
  webUrl: string;
  auth: {
    accessTokenTtlSeconds: number;
    refreshTokenTtlDays: number;
    refreshGraceDays: number;
    inviteTtlDays: number;
    resetTtlMinutes: number;
    /** A typed reset code travels by WhatsApp and may be read later than an emailed link. */
    resetCodeTtlHours: number;
    bcryptCost: number;
  };
};

let cached: Config | undefined;

/**
 * "https://a.example/, https://b.example" -> ["https://a.example", "https://b.example"].
 * A browser's Origin header never has a trailing slash or quotes, so a value pasted with either would
 * silently block every request.
 */
export function parseOrigins(raw: string): string[] {
  return raw
    .split(",")
    .map((o) =>
      o
        .trim()
        .replace(/^["']|["']$/g, "")
        .replace(/\/+$/, ""),
    )
    .filter(Boolean);
}

/**
 * On a Vercel preview, the website previews are allowed too (DECISIONS.md 28): the branch link
 * pedo-clinic-web-git-<branch>-<team>.vercel.app, and any deployment link pedo-clinic-web-<id>-<team>.vercel.app
 * of the same team (the team is the last part of the API's own branch host). Previews hold fake data only.
 */
export function previewWebOrigins(vercelEnv: string | undefined, branchUrl: string | undefined): (string | RegExp)[] {
  if (vercelEnv !== "preview" || !branchUrl) return [];
  const match = /^pedo-clinic-api-(git-[a-z0-9-]+-([a-z0-9]+)\.vercel\.app)$/.exec(branchUrl);
  if (!match) return [];
  return [
    `https://pedo-clinic-web-${match[1]}`,
    new RegExp(`^https://pedo-clinic-web-[a-z0-9-]+-${match[2]}\\.vercel\\.app$`),
  ];
}

/** Production and local runs use DATABASE_URL; a Vercel preview only ever uses PREVIEW_DATABASE_URL. */
export function databaseUrlFor(env: {
  VERCEL_ENV?: string;
  DATABASE_URL: string;
  PREVIEW_DATABASE_URL?: string;
}): string {
  if (env.VERCEL_ENV !== "preview") return env.DATABASE_URL;
  if (!env.PREVIEW_DATABASE_URL) throw new Error("A preview needs PREVIEW_DATABASE_URL; it never uses production.");
  return env.PREVIEW_DATABASE_URL;
}

export function config(): Config {
  if (cached) return cached;
  const env = envSchema.parse(process.env);
  cached = {
    env: env.NODE_ENV,
    port: env.PORT,
    databaseUrl: databaseUrlFor(env),
    jwtSecret: new TextEncoder().encode(env.JWT_SECRET),
    corsOrigins: [...parseOrigins(env.CORS_ORIGINS), ...previewWebOrigins(env.VERCEL_ENV, env.VERCEL_BRANCH_URL)],
    clinicTimeZone: env.CLINIC_TIME_ZONE,
    webPush:
      env.WEB_PUSH_PUBLIC_KEY && env.WEB_PUSH_PRIVATE_KEY && env.WEB_PUSH_SUBJECT
        ? { publicKey: env.WEB_PUSH_PUBLIC_KEY, privateKey: env.WEB_PUSH_PRIVATE_KEY, subject: env.WEB_PUSH_SUBJECT }
        : null,
    email: env.SMTP_URL && env.EMAIL_FROM ? { smtpUrl: env.SMTP_URL, from: env.EMAIL_FROM } : null,
    jobsToken: env.JOBS_TOKEN ?? null,
    webUrl: parseOrigins(env.CORS_ORIGINS)[0] ?? "http://localhost:5173",
    auth: {
      accessTokenTtlSeconds: 15 * 60,
      refreshTokenTtlDays: 30,
      refreshGraceDays: 7,
      inviteTtlDays: 7,
      resetTtlMinutes: 60,
      resetCodeTtlHours: 24,
      bcryptCost: env.NODE_ENV === "test" ? 4 : 12,
    },
  };
  return cached;
}
