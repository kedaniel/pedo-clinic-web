-- Rollback of 20261205130000_auth_users_and_tokens. Destroys all users and tokens.
BEGIN;
DROP TABLE IF EXISTS "PasswordResetToken";
DROP TABLE IF EXISTS "InviteToken";
DROP TABLE IF EXISTS "RefreshToken";
DROP TABLE IF EXISTS "User";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261205130000_auth_users_and_tokens';
COMMIT;
