# UI direction rulings

Status: Ruled on 2026-12-06, direction confirmed on 2026-12-07 · Owner: Karen

## Rulings

1. **Guardian app: the "engaging" direction**, modelled on the energy of a baby feeding-guide app Karen
   shared: warm off-white ground, a butter-yellow hero with a large illustrated scene, pastel cards (mint,
   peach, sky, butter) with large illustrations, one green accent for the single primary action per screen,
   Nunito, body text 16 px or more, blob shapes behind avatars, wavy dividers and faint doodles.
2. **Each child has an illustrated avatar and a colour**, so a guardian with several children tells them apart
   at a glance.
3. **Playful around the medical information, never instead of it.** Names, dates, doses and the source ("Dr.
   Mona, 1 Dec") stay plain and readable. No red or warning styling for normal values; anything needing
   attention is a calm amber card with a clear next step. Warm, non-judgmental wording ("we'll remind you").
4. **Screens agreed so far**: home (child switcher, hero tip carousel, next up, one primary button, "for this
   month" cards); month guide (age chips, picture-book carousel, monthly list); vaccine sticker path (done
   stops are stickers, the next stop glows with its date card, future stops are dashed outlines); sticker
   reveal after a vaccine (confetti, the vaccine and date, a "fussy tonight" note and a "call the clinic if"
   card); sticker book; growth (height ruler with marks and a decorative giraffe, a one-line summary, the
   proper chart one tap away).
5. Mobile first at 375 px, bottom navigation with 5 labelled icons, tap targets of 48 px or more, WCAG AA
   contrast, Arabic (RTL) and English. Secondary text (doctor and date lines, short explanations) is 13 px or
   more in a dark grey. Guardians see private vaccines labelled "Optional · paid". Every vaccine sticker is
   different (the 9-month one is a Rocket), and the vaccine path keeps all its text on one side.
6. **Staff screens** keep a calm, structured layout; the allergy warning there stays strong, because it protects
   the child.
7. **Booking** stays WhatsApp only (no date or time picker in the app): the guardian picks the child and the
   reason, and the app opens WhatsApp to the child's registered branch with a prefilled message that includes
   her preferred day. The receptionist confirms the time there.
8. **Onboarding** is invite code, then her own password, then a last screen that shows the child the
   receptionist already registered ("Here's Ali"). Guardians never add children themselves.
9. **Child pictures** are the illustrated avatar and colour only; real photos wait for file storage (backlog).
10. **Allergies for guardians** show as a calm amber card with plain wording ("Ali is allergic to penicillin.
    Always tell the doctor or pharmacist."), never red. Staff keep the strong red banner.
11. **Milestones** (first smile, first steps) are postponed to the backlog until the clinic has sponsors.
12. **Chosen direction: Option A, "Storybook & stickers"** (decided 2026-12-07). Karen compared it with B ("Calm &
    premium") and C ("Bold & colorful") and chose A without waiting for the doctor's opinion. Guardian screens
    follow A in English and Arabic (right-to-left). B and C stay in the mock-ups only as references. If the
    doctor later wants another direction, colours, fonts and spacing are design tokens, so the change is mostly
    a token swap plus new artwork (see `apps/web/CLAUDE.md`).
13. **Staff header and branch colours** (Karen, 2026-12-11): the staff menu starts with a brand block (the
    sign-in page's own scene as a small logo, the clinic name, the signed-in name); on a phone a top bar holds it
    with sign out, language and the demo switcher above the section tabs. Today's queue opens with a yellow
    welcome band (greeting, date, branch, counters that filter the queue). Branches have colours: Nozha mint,
    Triumph peach, Gardenia sky, on branch chips, queue pills and a 4 px stripe for the chosen branch.
    Illustrations stay in the menu header and the welcome band; clinical screens stay plain. Dates always read
    "1 Dec 2026" or with the Arabic month name.

Brief: Karen's UI brief of 2026-12-06. Mock-ups (private canvas, fake data): "Clinic app UI directions", page
"Mother app, engaging".

## Open

- Real illustrations (the mock-ups use simple placeholder drawings).

## Checked by

- `apps/web/scripts/tokens.test.ts`: contrast of every pastel card, the amber callout and the stickers (rulings
  1, 3, 5, 10), light and dark.
- `apps/web/src/features/guardian/models.test.ts`: sticker path order (4), booking link and days (7).
- `apps/web/src/i18n/i18n.test.ts`: Arabic and English carry the same words (5).
- By hand at 375 px in both themes and languages for each guardian screen (`docs/plans/plan-a-mother.md`).
