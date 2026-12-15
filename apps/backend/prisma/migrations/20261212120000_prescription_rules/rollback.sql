-- Rollback of 20261212120000_prescription_rules. Destroys the new medicine fields and each line's amount,
-- times per day and duration.
BEGIN;
ALTER TABLE "PrescriptionItem" DROP CONSTRAINT IF EXISTS "PrescriptionItem_rules_check";
ALTER TABLE "PrescriptionItem" DROP COLUMN IF EXISTS "doseAmount",
DROP COLUMN IF EXISTS "doseUnit",
DROP COLUMN IF EXISTS "dosesPerDay",
DROP COLUMN IF EXISTS "durationDays",
DROP COLUMN IF EXISTS "durationKind";
ALTER TABLE "Medicine" DROP CONSTRAINT IF EXISTS "Medicine_rules_check";
ALTER TABLE "Medicine" DROP COLUMN IF EXISTS "active",
DROP COLUMN IF EXISTS "dosePerKgDayMg",
DROP COLUMN IF EXISTS "dropsPerMl",
DROP COLUMN IF EXISTS "durationDays",
DROP COLUMN IF EXISTS "fixedDose",
DROP COLUMN IF EXISTS "form",
DROP COLUMN IF EXISTS "nameAr",
DROP COLUMN IF EXISTS "strengthMg",
DROP COLUMN IF EXISTS "strengthMl",
DROP COLUMN IF EXISTS "timesPerDay",
DROP COLUMN IF EXISTS "usageNoteAr";
DROP TYPE IF EXISTS "DurationKind";
DROP TYPE IF EXISTS "DoseUnit";
DROP TYPE IF EXISTS "MedicineForm";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261212120000_prescription_rules';
COMMIT;
