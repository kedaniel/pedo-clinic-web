// One-time codes a person types from WhatsApp or scans from a QR code: invitations and password resets
// (docs/rules/roles.md 5-6). Crockford base32 (no I, L, O, U), 10 characters, shown as XXXXX-XXXXX.

export const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 10;

/** What the person typed -> the canonical code: uppercase, no spaces or dashes, look-alike letters mapped. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "").replace(/[IL]/g, "1").replace(/O/g, "0");
}

/** "ABCDE12345" -> "ABCDE-12345", for the WhatsApp message and the printout. */
export function formatCode(code: string): string {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}
