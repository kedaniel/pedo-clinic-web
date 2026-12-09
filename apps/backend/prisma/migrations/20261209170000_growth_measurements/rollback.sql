-- Rollback of 20261209170000_growth_measurements. Destroys recorded lengths, heights and head circumferences.
BEGIN;
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "headMm";
ALTER TABLE "Visit" DROP COLUMN IF EXISTS "heightMm";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261209170000_growth_measurements';
COMMIT;
