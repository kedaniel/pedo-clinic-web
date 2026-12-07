-- Rollback of 20261207150200_child_profile. Destroys the rows of these tables.
BEGIN;
DROP TABLE IF EXISTS "FoodTried";
DROP TABLE IF EXISTS "ChronicCondition";
DROP TABLE IF EXISTS "Allergy";
DROP TABLE IF EXISTS "GuardianChild";
DROP TABLE IF EXISTS "Child";
DROP TYPE IF EXISTS "AllergyKind";
DROP TYPE IF EXISTS "Relationship";
DROP TYPE IF EXISTS "Sex";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207150200_child_profile';
COMMIT;
