// The only file that reads process.env. Everything else imports config() from here.
import { z } from "zod";

const emptyAsUnset = (v: unknown) => (v === "" ? undefined : v);

const envSchema = z.object({
  NODE_ENV: z.preprocess(emptyAsUnset, z.enum(["development", "test", "production"]).default("development")),
  PORT: z.preprocess(emptyAsUnset, z.coerce.number().int().positive().default(4000)),
  /** Pooled connection string at runtime (serverless). Migrations use DIRECT_DATABASE_URL via prisma.config.ts. */
  DATABASE_URL: z.preprocess(emptyAsUnset, z.url()),
  JWT_SECRET: z.preprocess(emptyAsUnset, z.string().min(32)),
  /** Comma-separated list of web origins allowed by CORS. */
  CORS_ORIGINS: z.preprocess(emptyAsUnset, z.string().default("http://localhost:5173")),
  /** The one clinic time zone. Applied on the server; clients only format. */
  CLINIC_TIME_ZONE: z.preprocess(emptyAsUnset, z.string().default("Africa/Cairo")),
});

type Config = {
  env: "development" | "test" | "production";
  port: number;
  databaseUrl: string;
  jwtSecret: Uint8Array;
  corsOrigins: string[];
  clinicTimeZone: string;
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

export function config(): Config {
  if (cached) return cached;
  const env = envSchema.parse(process.env);
  cached = {
    env: env.NODE_ENV,
    port: env.PORT,
    databaseUrl: env.DATABASE_URL,
    jwtSecret: new TextEncoder().encode(env.JWT_SECRET),
    corsOrigins: parseOrigins(env.CORS_ORIGINS),
    clinicTimeZone: env.CLINIC_TIME_ZONE,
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
