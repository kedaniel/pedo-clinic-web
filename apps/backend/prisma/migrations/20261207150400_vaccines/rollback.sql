-- Rollback of 20261207150400_vaccines. Destroys the rows of these tables.
BEGIN;
DROP TABLE IF EXISTS "VaccineDateOverride";
DROP TABLE IF EXISTS "VaccineDose";
DROP TABLE IF EXISTS "ChildVaccinePlan";
DROP TABLE IF EXISTS "DoseRule";
DROP TABLE IF EXISTS "ProductDisease";
DROP TABLE IF EXISTS "VaccineProduct";
DROP TABLE IF EXISTS "Disease";
DROP TYPE IF EXISTS "DoseStatus";
DROP TYPE IF EXISTS "DoseSource";
DROP TYPE IF EXISTS "VaccineProgramme";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207150400_vaccines';
COMMIT;
