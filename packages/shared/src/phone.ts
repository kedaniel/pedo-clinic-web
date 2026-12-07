// Mobile numbers are stored in E.164 (the database checks the format). Guardians type them the local way.

const E164 = /^\+[1-9][0-9]{7,14}$/;

/**
 * "0100 123 4567", "00201001234567" or "+20 100 123 4567" -> "+201001234567". A number starting with a single 0
 * is taken as Egyptian, the clinic's country. Returns null when the result is not a valid E.164 number.
 */
export function normalizePhone(input: string): string | null {
  const digits = input.trim().replace(/[\s\-().]/g, "");
  let e164 = digits;
  if (digits.startsWith("00")) e164 = `+${digits.slice(2)}`;
  else if (/^0[1-9]/.test(digits)) e164 = `+20${digits.slice(1)}`;
  return E164.test(e164) ? e164 : null;
}
