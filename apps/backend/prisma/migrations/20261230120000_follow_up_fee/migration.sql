-- Release 2, part 5 (docs/rules/finance.md 8-9): a follow-up fee per branch, and its own kind of bill line so income
-- can be split. Old fee lines of follow-ups get the new kind; no amount changes.
BEGIN;

ALTER TABLE "Branch" ADD COLUMN "followUpFeePiastres" INTEGER;
ALTER TABLE "Branch" ADD CONSTRAINT "Branch_follow_up_fee_check" CHECK ("followUpFeePiastres" >= 0);

-- A value added to an enum cannot be used in the same transaction, so the type is rebuilt instead.
ALTER TABLE "BillLine" DROP CONSTRAINT "BillLine_kind_check";
ALTER TYPE "BillLineKind" RENAME TO "BillLineKind_old";
CREATE TYPE "BillLineKind" AS ENUM ('VISIT_FEE', 'FOLLOW_UP_FEE', 'VACCINE');
ALTER TABLE "BillLine" ALTER COLUMN "kind" TYPE "BillLineKind" USING "kind"::text::"BillLineKind";
DROP TYPE "BillLineKind_old";
ALTER TABLE "BillLine" ADD CONSTRAINT "BillLine_kind_check" CHECK ("amountPiastres" >= 0 AND (kind = 'VACCINE') = ("vaccineDoseId" IS NOT NULL));

UPDATE "BillLine" l SET "kind" = 'FOLLOW_UP_FEE'
FROM "Bill" b JOIN "Visit" v ON v.id = b."visitId"
WHERE l."billId" = b.id AND l."kind" = 'VISIT_FEE' AND v."kind" = 'FOLLOW_UP';

COMMIT;
