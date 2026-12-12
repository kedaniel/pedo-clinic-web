-- Rollback of 20261211120000_visit_finished. Destroys the finish times.
BEGIN;
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "finishedAt";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261211120000_visit_finished';
COMMIT;
