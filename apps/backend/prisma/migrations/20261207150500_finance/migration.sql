-- Visit fees and vaccine prices per branch, bills with lines, expenses and their categories (plan F1).
BEGIN;

-- CreateEnum
CREATE TYPE "BillLineKind" AS ENUM ('VISIT_FEE', 'VACCINE');

-- CreateTable
CREATE TABLE "VisitFee" (
    "branchId" INTEGER NOT NULL,
    "visitTypeId" INTEGER NOT NULL,
    "amountPiastres" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VisitFee_pkey" PRIMARY KEY ("branchId","visitTypeId")
);

-- CreateTable
CREATE TABLE "VaccinePrice" (
    "branchId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "amountPiastres" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VaccinePrice_pkey" PRIMARY KEY ("branchId","productId")
);

-- CreateTable
CREATE TABLE "Bill" (
    "id" SERIAL NOT NULL,
    "visitId" INTEGER NOT NULL,
    "discountPiastres" INTEGER NOT NULL DEFAULT 0,
    "discountReason" TEXT,
    "collectedAt" TIMESTAMPTZ(3),
    "collectedById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Bill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillLine" (
    "id" SERIAL NOT NULL,
    "billId" INTEGER NOT NULL,
    "kind" "BillLineKind" NOT NULL,
    "vaccineDoseId" INTEGER,
    "amountPiastres" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BillLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpenseCategory" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" SERIAL NOT NULL,
    "spentOn" DATE NOT NULL,
    "branchId" INTEGER NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "amountPiastres" INTEGER NOT NULL,
    "note" TEXT,
    "createdById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VisitFee_visitTypeId_idx" ON "VisitFee"("visitTypeId");

-- CreateIndex
CREATE INDEX "VaccinePrice_productId_idx" ON "VaccinePrice"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "Bill_visitId_key" ON "Bill"("visitId");

-- CreateIndex
CREATE INDEX "Bill_collectedById_idx" ON "Bill"("collectedById");

-- CreateIndex
CREATE INDEX "Bill_collectedAt_idx" ON "Bill"("collectedAt");

-- CreateIndex
CREATE UNIQUE INDEX "BillLine_vaccineDoseId_key" ON "BillLine"("vaccineDoseId");

-- CreateIndex
CREATE INDEX "BillLine_billId_idx" ON "BillLine"("billId");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseCategory_name_key" ON "ExpenseCategory"("name");

-- CreateIndex
CREATE INDEX "Expense_branchId_spentOn_idx" ON "Expense"("branchId", "spentOn");

-- CreateIndex
CREATE INDEX "Expense_categoryId_idx" ON "Expense"("categoryId");

-- CreateIndex
CREATE INDEX "Expense_createdById_idx" ON "Expense"("createdById");

-- AddForeignKey
ALTER TABLE "VisitFee" ADD CONSTRAINT "VisitFee_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitFee" ADD CONSTRAINT "VisitFee_visitTypeId_fkey" FOREIGN KEY ("visitTypeId") REFERENCES "VisitType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccinePrice" ADD CONSTRAINT "VaccinePrice_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccinePrice" ADD CONSTRAINT "VaccinePrice_productId_fkey" FOREIGN KEY ("productId") REFERENCES "VaccineProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bill" ADD CONSTRAINT "Bill_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bill" ADD CONSTRAINT "Bill_collectedById_fkey" FOREIGN KEY ("collectedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillLine" ADD CONSTRAINT "BillLine_billId_fkey" FOREIGN KEY ("billId") REFERENCES "Bill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillLine" ADD CONSTRAINT "BillLine_vaccineDoseId_fkey" FOREIGN KEY ("vaccineDoseId") REFERENCES "VaccineDose"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- SQL-only check: no negative prices.
ALTER TABLE "VisitFee" ADD CONSTRAINT "VisitFee_amount_check" CHECK ("amountPiastres" >= 0);

-- SQL-only check: no negative prices.
ALTER TABLE "VaccinePrice" ADD CONSTRAINT "VaccinePrice_amount_check" CHECK ("amountPiastres" >= 0);

-- SQL-only check: a discount needs a reason.
ALTER TABLE "Bill" ADD CONSTRAINT "Bill_discount_check" CHECK ("discountPiastres" >= 0 AND ("discountPiastres" = 0 OR btrim(coalesce("discountReason", '')) <> ''));

-- SQL-only check: a vaccine line names its dose.
ALTER TABLE "BillLine" ADD CONSTRAINT "BillLine_kind_check" CHECK ("amountPiastres" >= 0 AND (kind = 'VACCINE') = ("vaccineDoseId" IS NOT NULL));

-- SQL-only check: an expense costs something.
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_amount_check" CHECK ("amountPiastres" > 0);

COMMIT;
