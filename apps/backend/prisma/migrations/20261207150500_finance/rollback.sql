-- Rollback of 20261207150500_finance. Destroys the rows of these tables.
BEGIN;
DROP TABLE IF EXISTS "Expense";
DROP TABLE IF EXISTS "ExpenseCategory";
DROP TABLE IF EXISTS "BillLine";
DROP TABLE IF EXISTS "Bill";
DROP TABLE IF EXISTS "VaccinePrice";
DROP TABLE IF EXISTS "VisitFee";
DROP TYPE IF EXISTS "BillLineKind";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261207150500_finance';
COMMIT;
