-- Rollback of 20261230120000_follow_up_fee. Loses the follow-up fees typed; collected amounts stay, as visit fees.
BEGIN;
ALTER TABLE "BillLine" DROP CONSTRAINT IF EXISTS "BillLine_kind_check";
ALTER TYPE "BillLineKind" RENAME TO "BillLineKind_old";
CREATE TYPE "BillLineKind" AS ENUM ('VISIT_FEE', 'VACCINE');
ALTER TABLE "BillLine" ALTER COLUMN "kind" TYPE "BillLineKind"
  USING (CASE "kind"::text WHEN 'FOLLOW_UP_FEE' THEN 'VISIT_FEE' ELSE "kind"::text END)::"BillLineKind";
DROP TYPE "BillLineKind_old";
ALTER TABLE "BillLine" ADD CONSTRAINT "BillLine_kind_check" CHECK ("amountPiastres" >= 0 AND (kind = 'VACCINE') = ("vaccineDoseId" IS NOT NULL));
ALTER TABLE "Branch" DROP COLUMN IF EXISTS "followUpFeePiastres";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261230120000_follow_up_fee';
COMMIT;
