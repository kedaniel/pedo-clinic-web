-- Weight-based prescriptions (medicines.md 9-14, Karen 2026-12-12): the medicine's form, strength in numbers,
-- dose per kg per day, fixed dose, defaults and inactive switch; each prescription line keeps its amount, times
-- per day and duration. Additive only: the old per-dose column "dosePerKgMg" stays until a later migration.
BEGIN;

-- CreateEnum
CREATE TYPE "MedicineForm" AS ENUM ('SYRUP', 'DROPS', 'TABLET', 'SUPPOSITORY', 'OTHER');
CREATE TYPE "DoseUnit" AS ENUM ('ML', 'DROP', 'TABLET', 'SUPPOSITORY');
CREATE TYPE "DurationKind" AS ENUM ('DAYS', 'WHEN_NEEDED', 'UNTIL_FINISHED');

-- AlterTable
ALTER TABLE "Medicine" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "dosePerKgDayMg" DECIMAL(10,3),
ADD COLUMN "dropsPerMl" INTEGER,
ADD COLUMN "durationDays" INTEGER,
ADD COLUMN "fixedDose" TEXT,
ADD COLUMN "form" "MedicineForm",
ADD COLUMN "nameAr" TEXT,
ADD COLUMN "strengthMg" DECIMAL(10,3),
ADD COLUMN "strengthMl" DECIMAL(10,3),
ADD COLUMN "timesPerDay" INTEGER,
ADD COLUMN "usageNoteAr" TEXT;

ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_rules_check" CHECK ("strengthMg" > 0 AND "strengthMl" > 0 AND "dosePerKgDayMg" > 0 AND "dropsPerMl" BETWEEN 1 AND 100 AND "timesPerDay" BETWEEN 1 AND 12 AND "durationDays" BETWEEN 1 AND 365);

-- AlterTable
ALTER TABLE "PrescriptionItem" ADD COLUMN "doseAmount" DECIMAL(10,3),
ADD COLUMN "doseUnit" "DoseUnit",
ADD COLUMN "dosesPerDay" INTEGER,
ADD COLUMN "durationDays" INTEGER,
ADD COLUMN "durationKind" "DurationKind";

ALTER TABLE "PrescriptionItem" ADD CONSTRAINT "PrescriptionItem_rules_check" CHECK ("doseAmount" > 0 AND "dosesPerDay" BETWEEN 1 AND 12 AND ("durationKind" = 'DAYS') = ("durationDays" IS NOT NULL));

COMMIT;
