-- Rollback of 20261207150100_medicines. Destroys the rows of these tables.
BEGIN;
DROP TABLE IF EXISTS "Medicine";
DROP TABLE IF EXISTS "MedicineGroup";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207150100_medicines';
COMMIT;
