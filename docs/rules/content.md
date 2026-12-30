# Education and public website rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. **Education content and public website text live in the code**; a change goes through a release. Branch
   settings the app uses (WhatsApp number, prices) stay in the app.
2. The **education section is organised by age stage** and opens on the child's current stage: short "what to
   expect at this age" cards, then short articles (for example starting solids, introducing allergens). Only the
   template is built now; the content comes later.
3. The **public website** shows the clinic, its three branches and how to book (WhatsApp).
4. **Mothers' booklet** (Karen, 2026-12-30, BK-01 to BK-10): the clinic's cards become one booklet in the Guide, in
   Arabic and English, in five chapters, the pages for the child's age first. Nothing on a card is left out and no
   medical advice changes ("never drop any piece of info", "dont change any medical advice"). The look is minimal until
   the content is settled; the richer design and animations come in Release 3.
5. **Only pages the doctor has no open question on are shown.** `docs/rules/booklet-pages.md` lists all 30 pages, what
   each hidden one waits for, and every misprint corrected. The doctor's name and titles come from the letterhead
   (visits.md 16), never from the code.

## Deferred (and why)

- **25 booklet pages**: they wait for Dr. Samuel's answers (`docs/rules/booklet-pages.md`). The growth charts on the
  weight and height page also wait for DR-91.
- Printing the booklet: not in Release 2.
- Tip of the day: needs a stream of content.
- Images in content: need file storage.

## Out of scope

- Quizzes and paid subscriptions (seen in a similar app; outside the clinic's goal).
- Advertising policy and online consultations: future backlog.

## Checked by

- `apps/web/src/features/guardian/booklet/booklet.test.ts` (both languages, same numbers, ages first)
