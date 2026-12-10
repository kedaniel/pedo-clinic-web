# Mobile app rulings

Status: Ruled on 2026-12-10 (grill-me session) · Owner: Karen

## Rulings

1. **Both stores.** The app goes to Google Play (25 USD once) and the Apple App Store (99 USD a year). This is
   the one exception to the zero-budget rule; Karen accepted the store fees on 2026-12-10.
2. **Guardians first, then the doctor.** The receptionist keeps the web app at the desk. Printing (prescriptions,
   school reports, the vaccine schedule) stays on the web for everyone.
3. **The doctor gets everything on the phone except printing**: queue, child profile, allergies, visits,
   comments, prescriptions, vaccines, and also prices, finance, the medicines list and the vaccine catalogue.
4. **A reminder on a locked screen names the child and the kind of reminder only**, never medical detail:
   "Ali has a vaccine due on Thursday 12 Dec." The vaccine name and any visit detail show only inside the app.
5. **Offline, the mother sees the last data she loaded, read only**, with an "updated at" note and an offline
   banner. Nothing can be changed until she is back online. The copy stays in the app's private storage and is
   wiped at sign-out.
6. **App lock**: the doctor's app asks for fingerprint, face or the phone's PIN each time it opens after 5
   minutes away. Mothers can turn the same lock on in Me; it is off by default for them.
7. **One phone and one browser per person** (amends `docs/rules/auth.md` 2): a person keeps at most one phone
   session and one browser session. Signing in on a new phone ends the old phone only; signing in on a new
   browser ends the old browser only; sign-out everywhere ends both.
8. **Same look, phone habits**: the Option A colours, fonts, stickers and words (`docs/rules/ui.md`), from the
   same design tokens, but phone patterns: bottom tabs, swipe back, sheets from the bottom, pull to refresh.
   Screens are not copied pixel for pixel from the web.

## Deferred (and why)

- **Who owns the store accounts** (the clinic as an organisation, Dr. Samuel, or Karen): Karen postponed it on
  2026-12-10. It blocks only the first store upload and iPhone test builds, not Android test builds. Apple's
  guideline 5.1.1(ix) expects a health app to be published under the clinic's own name, and an organisation
  account needs a free D-U-N-S number that can take weeks, so this should be settled before chunk MA ends.
- **A store reviewer account**: both stores need a sign-in for review, but `DECISIONS.md` 32 removes demo
  accounts from the live site before launch. Decide with the store accounts.

## Out of scope

- The receptionist's screens on the phone.
- Printing from the phone.
- Changing anything while offline.
- Real child photos and file uploads (still waiting for file storage, as on the web).

## Checked by

- Not yet: each plan step in `docs/plans/plan-m-mobile.md` names its test.
