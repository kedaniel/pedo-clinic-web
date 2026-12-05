import bcrypt from "bcryptjs";
import { config } from "../config.ts";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, config().auth.bcryptCost);
}

// Compared against when the user has no password, so a wrong email costs the same time as a wrong password.
let dummyHash: string | undefined;

export function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  dummyHash ??= bcrypt.hashSync("no-such-user", config().auth.bcryptCost);
  return bcrypt.compare(password, hash ?? dummyHash).then((match) => match && hash !== null);
}
