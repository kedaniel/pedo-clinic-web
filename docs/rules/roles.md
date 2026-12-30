# Roles and accounts rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. **One doctor** works in all three branches and sees every child. Built so a second doctor can be added
   later. The demo doctor is "Dr. Samuel" and the demo receptionist "Eman": Karen chose on 2026-12-12 to put
   these two names in the public code (`DECISIONS.md` 44). Patients stay fake.
2. **One admin account, run by the receptionist.** It registers children and sends invitations in every branch.
   The doctor also registers children and checks them in, in any branch; only the receptionist invites parents
   (Karen, 2026-12-30, DR-71 and DR-72).
   It never sees visit comments or finance totals. It sees the bill it collects (`docs/rules/finance.md`).
   It reads each child's vaccine schedule (no notes, no money) to print the vaccine card with the invitation QR
   right after inviting a parent (Karen, 2026-12-10); only the doctor plans or changes the schedule.
3. **Several guardians per child** (mother, father, grandmother), each with their own account, each invited
   separately by the receptionist. One guardian can hold several children. Guardians never see each other's
   details. A guardian sees only the children linked to them; scope lives in the query.
4. **The child is a profile, not a login.**
5. **Guardian invitation**: the receptionist sends a one-time invitation code by WhatsApp (single use, expires
   after 7 days, can be resent). The printed vaccination schedule carries the same code as a QR code. The
   guardian enters the code and **sets her own password**; nobody at the clinic ever knows it. A
   receptionist-chosen password was considered and rejected. Right after inviting, the receptionist's screen
   also shows the code as a QR the parent scans at the desk; it opens the app with the code filled in
   (Karen, 2026-12-09).
6. **Guardians sign in with mobile number and password**; email is optional. Forgot password: an emailed reset
   link if she gave an email, otherwise the receptionist sends a one-time reset code the same way.
7. **Staff (doctor, receptionist) sign in with email and password.**
8. **Leaving or deletion request**: the guardian account closes at once (no sign-in, no reminders). The
   children's medical records stay with the doctor for a retention period after the last visit, then are
   deleted or anonymised. Finance totals stay, without names. The same applies when a child ages out.
9. **Both parents' mobile numbers are required** (Karen, 2026-12-09). After joining, a parent must fill in the
   mother's and father's numbers that the clinic does not already have from an account, or tick "not
   available", before the app shows anything else. A typed number is a contact, not an account: the
   receptionist sees it with Call, WhatsApp and Invite, and only she invites (ruling 3).

## Deferred (and why)

- Retention period length: the doctor decides (he may check the Medical Syndicate's rules).
- Google sign-in: later; it may only be linked to an account that already accepted an invitation.
- Full admin scope, per-branch admins, more doctors: backlog; one doctor and one admin today.

## Out of scope

- Shared family logins (they break one-device-per-person and hide who recorded what).
- SMS one-time codes (paid).

## Checked by

- `apps/backend/tests/unit/permission-matrix.test.ts` (the capability table, row by row) and
  `apps/backend/tests/integration/guardians.test.ts` (invitation, sign-in, reset, closing, scope)
- `apps/backend/tests/integration/parent-phones.test.ts` (ruling 9)
- `apps/backend/tests/integration/reception.test.ts` (the receptionist registers, invites, resends, sends reset
  codes and closes accounts; she reads no clinical detail and no totals)
