import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes, base64url. Given to the client once; only its digest is stored. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
