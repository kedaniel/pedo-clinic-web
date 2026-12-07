-- Rollback of 20261207160000_reminders. Destroys push subscriptions and the reminder log.
BEGIN;
DROP TABLE IF EXISTS "ReminderSent";
DROP TABLE IF EXISTS "PushSubscription";
ALTER TABLE "User" DROP COLUMN IF EXISTS "emailReminders";
DROP TYPE IF EXISTS "ReminderChannel";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207160000_reminders';
COMMIT;
