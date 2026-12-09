# Roles and accounts rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. **One doctor** works in all three branches and sees every child. Built so a second doctor can be added
   later. (His real name is entered in the live app only, never in this public repo.)
2. **One admin account, run by the receptionist.** It registers children and sends invitations in every branch.
   It never sees visit comments or finance totals. It sees the bill it collects (`docs/rules/finance.md`).
3. **Several guardians per child** (mother, father, grandmother), each with their own account, each invited
   separately by the receptionist. One guardian can hold several children. Guardians never see each other's
   details. A guardian sees only the children linked to them; scope lives in the query.
4. **The child is a profile, not a login.**
5. **Guardian invitation**: the receptionist sends a one-time invitation code by WhatsApp (single use, expires
   after 7 days, can be resent). The printed vaccination schedule carries the same code as a QR code. The
   guardian enters the code and **sets her own password**; nobody at the clinic ever knows it. A
   receptionist-chosen password was considered and rejected.
6. **Guardians sign in with mobile number and password**; email is optional. Forgot password: an emailed reset
   link if she gave an email, otherwise the receptionist sends a one-time reset code the same way.
7. **Staff (doctor, receptionist) sign in with email and password.**
8. **Leaving or deletion request**: the guardian account closes at once (no sign-in, no reminders). The
   children's medical records stay with the doctor for a retention period after the last visit, then are
   deleted or anonymised. Finance totals stay, without names. The same applies when a child ages out.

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
- `apps/backend/tests/integration/reception.test.ts` (the receptionist registers, invites, resends, sends reset
  codes and closes accounts; she reads no clinical detail and no totals)
