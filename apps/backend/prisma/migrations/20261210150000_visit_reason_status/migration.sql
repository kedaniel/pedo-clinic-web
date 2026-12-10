-- Visit reason and waiting / in room (visits.md 10, Karen 2026-12-10): the receptionist picks why the child came,
-- the doctor's Call in stamps calledInAt; visit types can be marked urgent for the queue badge. Additive only.
BEGIN;

-- CreateEnum
CREATE TYPE "VisitReason" AS ENUM ('CHECK_UP', 'VACCINE', 'FEVER', 'COUGH_COLD', 'TUMMY', 'RASH', 'OTHER');

-- AlterTable
ALTER TABLE "Visit" ADD COLUMN "reason" "VisitReason",
ADD COLUMN "reasonNote" TEXT,
ADD COLUMN "calledInAt" TIMESTAMPTZ(3);

ALTER TABLE "Visit" ADD CONSTRAINT "Visit_reason_note_check"
  CHECK ("reasonNote" IS NULL OR ("reason" = 'OTHER' AND char_length("reasonNote") BETWEEN 1 AND 100));

-- AlterTable
ALTER TABLE "VisitType" ADD COLUMN "urgent" BOOLEAN NOT NULL DEFAULT false;

-- The visit type already named urgent (demo data) gets the badge.
UPDATE "VisitType" SET "urgent" = true WHERE lower("nameEn") LIKE 'urgent%';

COMMIT;
