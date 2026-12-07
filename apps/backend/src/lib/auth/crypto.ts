import { createHash, randomBytes } from "node:crypto";
import { CODE_ALPHABET, CODE_LENGTH } from "@pedo/shared";

/** 32 random bytes, base64url. Given to the client once; only its digest is stored. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * A one-time code a person types (invitation or reset by WhatsApp): 10 Crockford base32 characters, 50 bits.
 * 256 is a multiple of 32, so `byte % 32` has no bias. Only its digest is stored.
 */
export function randomCode(): string {
  return [...randomBytes(CODE_LENGTH)].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}
