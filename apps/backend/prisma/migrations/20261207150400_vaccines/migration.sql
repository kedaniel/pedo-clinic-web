-- Diseases, vaccine products, dose rules, the child's plan, doses and date overrides (plan F1).
BEGIN;

-- CreateEnum
CREATE TYPE "VaccineProgramme" AS ENUM ('GOVERNMENT', 'PRIVATE');

-- CreateEnum
CREATE TYPE "DoseSource" AS ENUM ('CLINIC', 'GUARDIAN');

-- CreateEnum
CREATE TYPE "DoseStatus" AS ENUM ('REPORTED', 'VERIFIED', 'REJECTED');

-- CreateTable
CREATE TABLE "Disease" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Disease_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaccineProduct" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "programme" "VaccineProgramme" NOT NULL,
    "parentNoteAr" TEXT NOT NULL,
    "parentNoteEn" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VaccineProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductDisease" (
    "productId" INTEGER NOT NULL,
    "diseaseId" INTEGER NOT NULL,

    CONSTRAINT "ProductDisease_pkey" PRIMARY KEY ("productId","diseaseId")
);

-- CreateTable
CREATE TABLE "DoseRule" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "doseNumber" INTEGER NOT NULL,
    "recommendedAgeDays" INTEGER NOT NULL,
    "minAgeDays" INTEGER NOT NULL,
    "minGapDays" INTEGER,
    "maxAgeDays" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DoseRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChildVaccinePlan" (
    "childId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,

    CONSTRAINT "ChildVaccinePlan_pkey" PRIMARY KEY ("childId","productId")
);

-- CreateTable
CREATE TABLE "VaccineDose" (
    "id" SERIAL NOT NULL,
    "childId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "doseNumber" INTEGER NOT NULL,
    "givenOn" DATE NOT NULL,
    "source" "DoseSource" NOT NULL,
    "status" "DoseStatus" NOT NULL,
    "visitId" INTEGER,
    "recordedById" INTEGER,
    "verifiedById" INTEGER,
    "verifiedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VaccineDose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaccineDateOverride" (
    "childId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "doseNumber" INTEGER NOT NULL,
    "dueOn" DATE NOT NULL,
    "setById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VaccineDateOverride_pkey" PRIMARY KEY ("childId","productId","doseNumber")
);

-- CreateIndex
CREATE UNIQUE INDEX "Disease_code_key" ON "Disease"("code");

-- CreateIndex
CREATE UNIQUE INDEX "VaccineProduct_name_key" ON "VaccineProduct"("name");

-- CreateIndex
CREATE INDEX "ProductDisease_diseaseId_idx" ON "ProductDisease"("diseaseId");

-- CreateIndex
CREATE UNIQUE INDEX "DoseRule_productId_doseNumber_key" ON "DoseRule"("productId", "doseNumber");

-- CreateIndex
CREATE INDEX "ChildVaccinePlan_productId_idx" ON "ChildVaccinePlan"("productId");

-- CreateIndex
CREATE INDEX "VaccineDose_childId_productId_idx" ON "VaccineDose"("childId", "productId");

-- CreateIndex
CREATE INDEX "VaccineDose_productId_idx" ON "VaccineDose"("productId");

-- CreateIndex
CREATE INDEX "VaccineDose_visitId_idx" ON "VaccineDose"("visitId");

-- CreateIndex
CREATE INDEX "VaccineDose_recordedById_idx" ON "VaccineDose"("recordedById");

-- CreateIndex
CREATE INDEX "VaccineDose_verifiedById_idx" ON "VaccineDose"("verifiedById");

-- CreateIndex
CREATE INDEX "VaccineDateOverride_productId_idx" ON "VaccineDateOverride"("productId");

-- CreateIndex
CREATE INDEX "VaccineDateOverride_setById_idx" ON "VaccineDateOverride"("setById");

-- AddForeignKey
ALTER TABLE "ProductDisease" ADD CONSTRAINT "ProductDisease_productId_fkey" FOREIGN KEY ("productId") REFERENCES "VaccineProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductDisease" ADD CONSTRAINT "ProductDisease_diseaseId_fkey" FOREIGN KEY ("diseaseId") REFERENCES "Disease"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DoseRule" ADD CONSTRAINT "DoseRule_productId_fkey" FOREIGN KEY ("productId") REFERENCES "VaccineProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChildVaccinePlan" ADD CONSTRAINT "ChildVaccinePlan_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChildVaccinePlan" ADD CONSTRAINT "ChildVaccinePlan_productId_fkey" FOREIGN KEY ("productId") REFERENCES "VaccineProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_productId_fkey" FOREIGN KEY ("productId") REFERENCES "VaccineProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDateOverride" ADD CONSTRAINT "VaccineDateOverride_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDateOverride" ADD CONSTRAINT "VaccineDateOverride_productId_fkey" FOREIGN KEY ("productId") REFERENCES "VaccineProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineDateOverride" ADD CONSTRAINT "VaccineDateOverride_setById_fkey" FOREIGN KEY ("setById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- SQL-only check: ages are ordered.
ALTER TABLE "DoseRule" ADD CONSTRAINT "DoseRule_ages_check" CHECK ("doseNumber" >= 1 AND "minAgeDays" >= 0 AND "minAgeDays" <= "recommendedAgeDays" AND "recommendedAgeDays" <= "maxAgeDays" AND "minGapDays" >= 0);

-- SQL-only check: a clinic dose is verified and belongs to a visit.
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_source_check" CHECK (source = 'GUARDIAN' OR (status = 'VERIFIED' AND "visitId" IS NOT NULL));

-- SQL-only check: dose numbers start at 1.
ALTER TABLE "VaccineDose" ADD CONSTRAINT "VaccineDose_dose_number_check" CHECK ("doseNumber" >= 1);

-- SQL-only index: one live (not rejected) record per child, product and dose number.
CREATE UNIQUE INDEX "VaccineDose_one_live_dose_key" ON "VaccineDose"("childId", "productId", "doseNumber") WHERE status <> 'REJECTED';

COMMIT;
