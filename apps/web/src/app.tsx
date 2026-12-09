import { DemoSwitcher } from "./features/demo/switcher.tsx";
import { GuardianApp } from "./features/guardian/shell.tsx";
import { StaffApp } from "./features/staff/shell.tsx";
import { useSession } from "./hooks/use-session.ts";

// Guardians (and anyone signed out) get the guardian app with its sign-in; staff get the staff app (plan B).
export function App() {
  const session = useSession();
  const role = session?.user.role;
  return (
    <>
      {role && role !== "GUARDIAN" ? <StaffApp role={role} /> : <GuardianApp />}
      <DemoSwitcher />
    </>
  );
}
