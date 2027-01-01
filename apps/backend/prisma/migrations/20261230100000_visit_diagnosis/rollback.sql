-- Rollback of 20261230100000_visit_diagnosis. Destroys every diagnosis and its corrections.
BEGIN;
DROP TABLE IF EXISTS "DiagnosisCorrection";
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "diagnosis";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261230100000_visit_diagnosis';
COMMIT;
