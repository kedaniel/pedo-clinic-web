# Plan M: the mobile app (Expo) on the same API

Roadmap step D4 (`docs/plans/roadmap.md`). Rulings: `docs/rules/mobile.md` (grill-me, 2026-12-10), plus every
feature ruling the web already follows. This file is the plan only; no app code is written until Karen approves
the dependency list in step M0.

## Where the procedure comes from

space-v2 moved the jpc-space web app to an Expo app between August and November 2026. Its steps, read from its
own repository (docs/superpowers in MarkBotros0/space-v2), were:

1. **A design spec first** (the "full migration design"): what goes to the phone, hard constraints, the surface
   measured in numbers, phases by role that each end with something usable on a device, a definition of done
   per domain.
2. **Phase 0, the mobile foundation**: role navigation moved into the shared package as data, the brand theme
   from the web's tokens, UI primitives, a session store with a boot gate, role-aware tabs, forms and query
   defaults, the sign-in screen. Decisions locked up front (one route per destination, not per role).
3. **One plan per role**, each one PR, each ending with the role's flow shown on a device.
4. **UI foundations as a gate**: a spike proving the styling library on the current Expo SDK before any screen,
   tokens generated from one source, a component catalogue showing every state.
5. **A UI sweep**: read-only Maestro flows on an Android emulator in GitHub Actions, on demand, at the hardest
   cell (360 dp, font scale 1.3, light and dark), and a list of "rules from the sweep".
6. **Release**: EAS Build and Submit from the cloud with a token, version and build number moving together,
   an owner-actions backlog for what only the owner can do.
7. **Cutover** of the old web app.

What changes here: our web app stays, so there is **no cutover and no shared-database freeze** (space-v2's most
expensive detour). Our backend already has token auth, the envelope, shared Zod contracts and error codes, so
the backend work is small. And we follow space-v2's later lessons from the start instead of redoing screens:
design kit and sweep rules first, no parity chasing, no native visual experiments outside the catalogue.

## Measured surface (2026-12-10)

| What                                                 | Count                                                                                                                                                                   |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guardian screens (`apps/web/src/features/guardian/`) | home, vaccines, growth, guide, visits, profile, more, sign-in screens, parent phones, book                                                                              |
| Doctor screens (`apps/web/src/features/staff/`)      | queue, child, visit, comments, documents, history, measurements, medicines and import, vaccine catalogue and products, give vaccine, finance (prices, expenses, report) |
| Words in two languages (`apps/web/src/i18n/`)        | about 1,100 lines of English and Arabic messages                                                                                                                        |
| Pure screen models with tests                        | guardian, staff, reception, finance, vaccine and growth models                                                                                                          |

Shared already: contracts, error codes, permissions table, growth maths, dose and vaccine rules
(`packages/shared/src/`). Still inside the web app and needed by mobile: the messages, the screen models and the
query keys. Step M1 moves them.

## Locked decisions (written to `DECISIONS.md` 37 to 39)

- **One route per destination, role-driven content** (space-v2 D1). The bottom tabs come from a per-role nav
  list in `packages/shared`, so the web and the phone agree on what each role sees.
- **Styling is a gate, not a guess.** Step M2 starts with a one-day spike: NativeWind with our Tailwind 4 tokens
  (NativeWind 5 supports Tailwind 4; its release state is checked that day). If it fails, the fallback is plain
  React Native styles generated from the same `apps/web/src/design/tokens.json`. Either way tokens stay data
  and no screen uses a raw colour.
- **Tests stay on Node's runner** (`DECISIONS.md` 3): pure models and rules are tested with `node --test`.
  Screens are checked by the Maestro sweep, as the web has no component tests yet. Jest is not added.
- **Push goes through Expo's push service**, which is free and sits in front of Firebase (Android) and Apple's
  service. The backend calls its HTTP API with `fetch`; no server package is added.

## Chunks and pull requests

Four pull requests (`DECISIONS.md` 19), each branched from `main`. Steps marked [KAREN] are hers only.

### Chunk M: mobile foundation (one PR)

| Step | What                                                                                                                                                                                                                                                                                                                                                                               |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0   | [KAREN] approves the dependency list below. [KAREN] creates a free Expo account and adds the repository secret EXPO_TOKEN.                                                                                                                                                                                                                                                         |
| M1   | Move to `packages/shared`, characterised first (web tests pass before and after): the English and Arabic messages, the pure screen models, the query-key factories, and a per-role nav list. The web imports them from shared.                                                                                                                                                     |
| M2   | Styling spike (gate), then the Expo app in apps/mobile: expo-router with typed routes, no non-route files under app/, fonts (Nunito, Baloo Bhaijaan 2), Arabic right to left, light and dark, the guardian and staff palettes from the tokens, a kit (button, card, field, sheet, tabs, empty, error, skeleton, offline banner) and a hidden catalogue screen showing every state. |
| M3   | Sign-in on the phone: refresh token in the phone's secure store, boot gate, the same one-retry refresh as the web with a 15 s timeout, never signing out on a network error. Backend: refresh tokens carry a client kind (web or phone) so a person keeps one of each (ruling 7); additive migration with `rollback.sql`. App lock (ruling 6).                                     |
| M4   | Offline read-only cache (ruling 5): last answers kept in app storage, wiped at sign-out, "updated at" and the offline banner.                                                                                                                                                                                                                                                      |
| M5   | Build pipeline: a manual GitHub workflow runs EAS Build (free tier: 15 Android and 15 iOS builds a month) and posts the Android test file link; version and build number move together with a guard test; a `release-app` skill; the Maestro sweep workflow on an Android emulator, on demand.                                                                                     |
| M6   | Guides: an apps/mobile CLAUDE.md (code map, navigation actions, sweep rules), root `CLAUDE.md` commands, `docs/plans/roadmap.md`.                                                                                                                                                                                                                                                  |

Done when: Karen installs the Android test build, signs in as a demo mother and a demo doctor, sees the tabs per
role in English and Arabic, light and dark, and the app still shows her last data in airplane mode.

### Chunk MA: the mother's app (one PR)

| Step | What                                                                                                                                                                                                                                                                       |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MA1  | Join with an invitation code, password, language; home with child switcher, hero, next up; the parents' phone numbers step.                                                                                                                                                |
| MA2  | Child profile with the calm allergy card; visits, shared comments, final prescriptions and school reports (read only); "Book appointment" opens WhatsApp.                                                                                                                  |
| MA3  | Vaccine sticker road, dose given elsewhere ("reported by guardian"), parent notes.                                                                                                                                                                                         |
| MA4  | Growth: height ruler and the WHO curves, drawn with SVG from the shared maths.                                                                                                                                                                                             |
| MA5  | Month guide.                                                                                                                                                                                                                                                               |
| MA6  | Phone reminders: the app registers its push token (a new device-token table, additive migration), the daily job sends through Expo's push service with lock-screen wording per ruling 4, and the mother turns push on in Me as she does on the web. App lock option in Me. |

Done when: the mother's full flow on the Android test build, plus a push reminder on a locked phone.

### Chunk MD: the doctor's app (one PR)

| Step | What                                                                                                                                                      |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MD1  | Today's queue across branches, search, child profile with the red allergy banner, chronic diseases.                                                       |
| MD2  | Visits: new or follow-up, measurements, comments with visibility, 24-hour lock, corrections.                                                              |
| MD3  | Prescriptions and school reports: weight-based dose, maximum-dose and allergy warnings, numbering and lock. Printing stays on the web; the phone says so. |
| MD4  | Vaccines: give a dose, verify guardian entries, the vaccine catalogue and products with dose rules.                                                       |
| MD5  | Medicines list and its import (paste from a spreadsheet; no file picker).                                                                                 |
| MD6  | Finance: prices per branch, expenses, the income, expenses and net report.                                                                                |

Done when: a full visit on the phone, from queue to prescription, shows up on the web desk for printing.

### Chunk MR: store release (one PR, mostly [KAREN])

| Step | What                                                                                                                                                                                |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MR1  | [KAREN] Store accounts (deferred in `docs/rules/mobile.md`), Apple and Google fees.                                                                                                 |
| MR2  | Privacy policy page (on the public website, roadmap D1), Apple's App Privacy answers, Google's data safety and health app forms, store texts and screenshots in English and Arabic. |
| MR3  | A reviewer account the stores can sign in with (to rule with MR1, see `DECISIONS.md` 32).                                                                                           |
| MR4  | [KAREN] Google's closed test (12 testers for 14 days for a new personal account) and TestFlight.                                                                                    |
| MR5  | [KAREN] Submit to both stores.                                                                                                                                                      |

## Dependencies (step M0, approved by Karen on 2026-12-10)

Expo and its router; React Native with safe-area and screens; expo-secure-store (tokens);
expo-local-authentication (app lock); expo-notifications (push); expo-font with the Expo Google Fonts packages
for Nunito and Baloo Bhaijaan 2; react-native-svg (growth curves, QR); expo-linking (WhatsApp); async storage
with TanStack Query's persister (offline cache); NativeWind (if the spike passes). EAS CLI and Maestro run only
in GitHub Actions and are not repository dependencies. Exact versions are the ones that match the Expo SDK
current on the day M2 starts.

## Risks

- **iPhone testing waits on the Apple account** (deferred ruling). Android test builds need no store account.
- **Metro and pnpm**: Metro does not follow pnpm's nested links well (space-v2 needed hoisting), and our shared
  package is read from source with `.ts` import extensions. Both are part of the M2 spike.
- **Right to left on React Native** needs an app restart when the language changes; the switch says so.
- **GitHub pauses scheduled workflows** after 60 days without activity, which would also stop phone reminders
  (already in `TODO.md`).

## Left out, and why

- The receptionist on the phone, and printing from the phone: ruled out (`docs/rules/mobile.md`).
- Component tests with Jest: a new test runner against `DECISIONS.md` 3; the sweep covers screens.
- Over-the-air updates: free up to 1,000 monthly users, but not needed before launch.
- Sentry: opt-in later, as on the web.
