-- Rollback of 20261207150000_accounts_and_branches. Destroys the rows of these tables.
BEGIN;
DROP TABLE IF EXISTS "Branch";
-- Guardians (they have no email) cannot survive: delete them before email becomes NOT NULL again.
DELETE FROM "User" WHERE email IS NULL;
ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "User_sign_in_check";
ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "User_phone_format_check";
DROP INDEX IF EXISTS "User_phone_key";
ALTER TABLE "User" ALTER COLUMN "email" SET NOT NULL;
ALTER TABLE "User" DROP COLUMN "role", DROP COLUMN "phone", DROP COLUMN "language", DROP COLUMN "closedAt";
DROP TYPE IF EXISTS "Language";
DROP TYPE IF EXISTS "Role";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207150000_accounts_and_branches';
COMMIT;
