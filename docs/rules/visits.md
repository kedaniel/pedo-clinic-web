# Visits and documents rulings

Status: Ruled on 2026-12-06 (grill-me session) · Owner: Karen

## Rulings

1. **No online booking.** Children walk in; the receptionist or the doctor (Karen, 2026-12-30,
   DR-71) checks the child in on arrival. A child is checked in once a day. Guardians
   see a "Book appointment" button that opens WhatsApp with the number of the child's registered branch (the
   number is a per-branch setting).
2. Each child is **registered in one branch** (Nozha, Triumph or Gardenia); a visit records the branch where it
   happened.
3. The doctor marks each visit **"new visit" or "follow-up"** when opening it.
4. **Visit comments** are either doctor-only or shared with the guardians. A doctor-only comment may become
   shared, never the reverse.
5. Comments are **editable for 24 hours, then locked**. Later fixes are correction comments. Every change keeps
   who and when.
6. **Documents** from a visit: prescription and school medical report. The doctor prints them; guardians see
   them in the child's profile once the doctor has sent them (rule 15). Guardians see only the final prescription,
   not the dose calculation.
7. Documents are **editable for 24 hours, then locked**. After that the doctor issues a new document that
   replaces it; the old one stays as "replaced", visible to the doctor only. Each document has a number and an
   issue date.
8. School reports carry the **letterhead of the visit's branch** and a space for the doctor's signature and stamp;
   prescriptions follow rule 16.
9. **Language**: screens in Arabic and English (each user picks; right to left supported). Prescriptions and
   their instructions print in Arabic or English as the mother chooses (default: the guardian's app language;
   the doctor switches at the print step; Karen, 2026-12-11). The doctor picks Arabic or English for each school report. Trade
   names stay as written on the box. The child's name is stored in Arabic; English is optional.
10. **Reason and status** (Karen, 2026-12-10): whoever checks the child in picks the reason (check-up, vaccine,
    fever, cough or cold, tummy, rash, or other with a few words). The doctor taps **Call in** to move the child
    from waiting to in room; the desk sees the status. Visit types marked urgent show an "Urgent" badge.
11. **Finish visit** (Karen, 2026-12-11): one button at the end of the visit screen marks the child as seen, so
    the desk shows the bill is ready. It does not lock anything: notes and documents keep their 24-hour window.
12. **Locked visit screen** (Karen, 2026-12-12): after 24 hours the visit is read-only. A banner says why. Notes,
    measurements, new documents, vaccines and Finish are hidden; view and print stay, and so do a correction
    note (rule 5) and replacing a document (rule 7), which Karen chose to keep.
13. **Saving says what is wrong** (Karen, 2026-12-30, DR-88 and DR-89): Save document can always be tapped and names
    each missing item ("Medicine 2: number of days"); a failed save keeps everything typed. A follow-up date can be
    picked or typed, is saved only once it is complete, and a refused date shows a message.
    The date is optional, because the follow-up depends on the illness (Dr. Samuel, 2027-01-01): a visit without one is
    saved and finished with no warning.
14. **Diagnosis** (Karen, 2026-12-30, DR-80 and DR-81): each visit has its own diagnosis field, for the doctor only.
    It is optional, editable for 24 hours, then locked; a later fix is a correction kept beside the original with who
    and when. The child's visit history shows each visit's diagnosis and the medicines prescribed with their doses.
15. **Send** (Karen, 2026-12-30, DR-79, "when the dr taps send"): the family sees a document only after the doctor taps
    **Send to family**. Until then it shows "Not sent". Sending again keeps the first time. A document that replaces a
    sent one is sent at once, so the family never keeps an outdated one. Documents from before this rule count as sent.
    Built for school reports too, so both kinds behave the same way.
16. **Prescription sheet** (Karen, 2026-12-30, DR-78): every prescription prints on A5 in the layout of the clinic's
    asthma sheet: doctor's name and titles, a box with the child's name, age, weight, length, file number and date, one
    row per medicine with the duration underlined, the diagnosis, the doctor's logo and room to sign, the WhatsApp QR
    code, the clinic logo and the branches. The doctor types these details and picks the logos once in the app; they are
    never in the public code. Titles and addresses stay in Arabic on English prints too, as in the approved sample.

## Deferred (and why)

- **Colours of the prescription sheet**: Karen has not confirmed them, so it prints in black and grey (the `paper-*`
  tokens hold the colours).
- Online booking into time slots: backlog (needs working hours, slots and holidays rules).

## Out of scope

- Free editing of locked comments or documents.

## Checked by

- `apps/backend/tests/integration/doctor-visits.test.ts` (24-hour window, revisions, sharing, follow-up) and
  `apps/backend/tests/integration/doctor-documents.test.ts` (documents, replacement, what guardians see)
