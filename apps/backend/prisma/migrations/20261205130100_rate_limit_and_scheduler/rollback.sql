-- Rollback of 20261205130100_rate_limit_and_scheduler.
BEGIN;
DROP TABLE IF EXISTS "SchedulerLease";
DROP TABLE IF EXISTS "RateLimitHit";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261205130100_rate_limit_and_scheduler';
COMMIT;
