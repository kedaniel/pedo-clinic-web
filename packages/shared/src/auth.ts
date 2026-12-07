import { z } from "zod";
import { CODE_ALPHABET, CODE_LENGTH, normalizeCode } from "./codes.ts";
import { ROLES } from "./permissions.ts";
import { normalizePhone } from "./phone.ts";

// Emails are stored lowercase and trimmed (the database has a CHECK for it).
const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const passwordSchema = z.string().min(10).max(200);

/**
 * Staff sign in with email, guardians with their mobile number (docs/rules/roles.md 6-7). One field takes
 * either: with an "@" it is an email, otherwise a phone, normalised to E.164.
 */
const signInIdSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .transform((value, ctx) => {
    if (value.includes("@")) {
      const email = emailSchema.safeParse(value);
      if (email.success) return { email: email.data };
    } else {
      const phone = normalizePhone(value);
      if (phone) return { phone };
    }
    ctx.addIssue({ code: "custom", message: "Enter an email or a mobile number." });
    return z.NEVER;
  });

export const loginRequestSchema = z.object({ login: signInIdSchema, password: z.string().min(1).max(200) });
export const refreshRequestSchema = z.object({ refreshToken: z.string().min(20).max(200) });

const SHORT_CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** A typed one-time code (normalised) or an emailed link token (kept as is). */
const oneTimeTokenSchema = z
  .string()
  .trim()
  .min(CODE_LENGTH)
  .max(200)
  .transform((value) => {
    const code = normalizeCode(value);
    return SHORT_CODE.test(code) ? code : value;
  });

export const acceptInviteRequestSchema = z.object({ token: oneTimeTokenSchema, password: passwordSchema });
export const resetConfirmSchema = z.object({ token: oneTimeTokenSchema, password: passwordSchema });

const tokenPairSchema = z.object({
  accessToken: z.string(),
  accessTokenExpiresAt: z.iso.datetime(),
  refreshToken: z.string(),
});

/** The signed-in user as every client sees it. Both login and refresh answer with this shape. */
export const sessionUserSchema = z.object({
  id: z.number().int().positive(),
  /** Null for a guardian who signs in with a mobile number and gave no email. */
  email: z.string().nullable(),
  phone: z.string().nullable(),
  name: z.string(),
  role: z.enum(ROLES),
  language: z.enum(["AR", "EN"]),
});

export const sessionSchema = tokenPairSchema.extend({ user: sessionUserSchema });

export type SessionUser = z.infer<typeof sessionUserSchema>;
export type Session = z.infer<typeof sessionSchema>;
