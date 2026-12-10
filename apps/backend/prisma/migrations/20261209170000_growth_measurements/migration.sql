-- Growth measurements (growth.md 1): length or height and head circumference at a visit, in millimetres.
BEGIN;

-- AlterTable
ALTER TABLE "Visit" ADD COLUMN "heightMm" INTEGER,
ADD COLUMN "headMm" INTEGER;

ALTER TABLE "Visit" ADD CONSTRAINT "Visit_height_check" CHECK ("heightMm" BETWEEN 300 AND 2200);
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_head_check" CHECK ("headMm" BETWEEN 250 AND 650);

COMMIT;
