// Creates a staff account (doctor or receptionist) and emails the one-time invitation code to that address, so
// the first real accounts can be made on production without anyone seeing the code (DECISIONS.md 33). Run by the
// manual workflow .github/workflows/create-staff.yml. Re-running for the same email re-issues the code. Prints
// neither the code nor the database URL.
import { formatCode } from "@pedo/shared";
import { z } from "zod";
import { createInvite } from "../src/lib/auth/invites.ts";
import { config } from "../src/lib/config.ts";
import { disconnectDb } from "../src/lib/db.ts";
import { sendEmail } from "../src/lib/reminders/channels.ts";

const input = z.object({
  STAFF_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  STAFF_NAME: z.string().trim().min(1).max(80),
  STAFF_ROLE: z.enum(["DOCTOR", "RECEPTIONIST"]),
});

function message(code: string, site: string): string {
  const c = formatCode(code);
  return [
    `Your clinic app account is ready. Open ${site}, choose "I have an invitation code", enter ${c} and set your`,
    "own password. The code works once, for 7 days.",
    "",
    `حسابك في تطبيق العيادة جاهز. افتح ${site} واختر "معي كود دعوة" واكتب الكود ${c} ثم اختر كلمة المرور.`,
    "الكود صالح لمرة واحدة ولمدة 7 أيام.",
  ].join("\n");
}

async function main(): Promise<void> {
  const staff = input.parse(process.env);
  if (!config().email) throw new Error("Email is not set up: add the SMTP_URL and EMAIL_FROM secrets first.");
  const code = await createInvite({ email: staff.STAFF_EMAIL, name: staff.STAFF_NAME, role: staff.STAFF_ROLE });
  await sendEmail(staff.STAFF_EMAIL, "Your clinic app invitation", message(code, config().webUrl));
  console.log(`Invitation emailed for a ${staff.STAFF_ROLE.toLowerCase()} account.`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
