import { errors, jwtVerify, SignJWT } from "jose";
import { ErrorCode } from "@pedo/shared";
import { config } from "../config.ts";
import { ApiError } from "../http/api-error.ts";

const AUDIENCE = "pedo-clinic-api";
const ISSUER = "pedo-clinic";

/** issuedAtMs comes from the iat_ms claim (see session-cutoff.ts). */
type AccessClaims = { userId: number; issuedAtMs: number };

/** 15-minute HS256 JWT. Subject is the user id; any role or scope claims are derived from rows at sign-in. */
export async function signAccessToken(userId: number, now = new Date()): Promise<{ token: string; expiresAt: Date }> {
  const iat = Math.floor(now.getTime() / 1000);
  const exp = iat + config().auth.accessTokenTtlSeconds;
  const token = await new SignJWT({ iat_ms: now.getTime() })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setAudience(AUDIENCE)
    .setIssuer(ISSUER)
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .sign(config().jwtSecret);
  return { token, expiresAt: new Date(exp * 1000) };
}

export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  try {
    const { payload } = await jwtVerify(token, config().jwtSecret, {
      audience: AUDIENCE,
      issuer: ISSUER,
      algorithms: ["HS256"],
    });
    const userId = Number(payload.sub);
    const issuedAtMs = payload.iat_ms;
    if (!Number.isSafeInteger(userId) || userId <= 0 || typeof issuedAtMs !== "number") throw new Error("bad claims");
    return { userId, issuedAtMs };
  } catch (err) {
    if (err instanceof errors.JWTExpired) throw new ApiError(ErrorCode.TOKEN_EXPIRED, "Access token expired.");
    throw new ApiError(ErrorCode.UNAUTHENTICATED, "Invalid access token.");
  }
}
