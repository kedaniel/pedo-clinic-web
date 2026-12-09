-- Rollback of 20261209160000_parent_phones. Destroys the parents' phone numbers entered in the app.
BEGIN;
DROP TABLE IF EXISTS "ParentPhone";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261209160000_parent_phones';
COMMIT;
