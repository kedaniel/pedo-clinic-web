import { z } from "zod";
import { ERROR_CODES } from "./errors.ts";

// Every API answer is {data} on success or {error:{code,message}} on failure, on every path.
export const errorBodySchema = z.object({
  error: z.object({ code: z.enum(ERROR_CODES), message: z.string() }),
});
