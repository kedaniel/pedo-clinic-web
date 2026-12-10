-- Rollback of 20261210150000_visit_reason_status. Destroys visit reasons, call-in times and the urgent flags.
BEGIN;
ALTER TABLE "VisitType" DROP COLUMN IF EXISTS "urgent";
ALTER TABLE "Visit" DROP CONSTRAINT IF EXISTS "Visit_reason_note_check";
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "calledInAt";
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "reasonNote";
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "reason";
DROP TYPE IF EXISTS "VisitReason";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261210150000_visit_reason_status';
COMMIT;
