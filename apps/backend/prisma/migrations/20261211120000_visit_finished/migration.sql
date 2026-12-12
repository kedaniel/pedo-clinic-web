-- Finish visit (visits.md 11, Karen 2026-12-11): the doctor marks the child as seen so the desk knows the bill is
-- ready. Additive only.
BEGIN;

-- AlterTable
ALTER TABLE "Visit" ADD COLUMN "finishedAt" TIMESTAMPTZ(3);

COMMIT;
