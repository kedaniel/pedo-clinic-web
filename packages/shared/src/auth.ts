import { z } from "zod";

// Emails are stored lowercase and trimmed (the database has a CHECK for it).
const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const passwordSchema = z.string().min(10).max(200);

export const loginRequestSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });
export const refreshRequestSchema = z.object({ refreshToken: z.string().min(20).max(200) });
export const acceptInviteRequestSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});
export const resetConfirmSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });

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
  name: z.string(),
});

export const sessionSchema = tokenPairSchema.extend({ user: sessionUserSchema });

export type SessionUser = z.infer<typeof sessionUserSchema>;
export type Session = z.infer<typeof sessionSchema>;
