-- Children, guardian links, allergies, chronic conditions and the first-foods checklist (plan F1).
BEGIN;

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('FEMALE', 'MALE');

-- CreateEnum
CREATE TYPE "Relationship" AS ENUM ('MOTHER', 'FATHER', 'GRANDPARENT', 'OTHER');

-- CreateEnum
CREATE TYPE "AllergyKind" AS ENUM ('MEDICINE', 'FOOD');

-- CreateTable
CREATE TABLE "Child" (
    "id" SERIAL NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT,
    "birthDate" DATE NOT NULL,
    "sex" "Sex" NOT NULL,
    "branchId" INTEGER NOT NULL,
    "avatar" TEXT NOT NULL,
    "colour" TEXT NOT NULL,
    "createdById" INTEGER,
    "updatedById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Child_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuardianChild" (
    "guardianId" INTEGER NOT NULL,
    "childId" INTEGER NOT NULL,
    "relationship" "Relationship" NOT NULL,

    CONSTRAINT "GuardianChild_pkey" PRIMARY KEY ("guardianId","childId")
);

-- CreateTable
CREATE TABLE "Allergy" (
    "id" SERIAL NOT NULL,
    "childId" INTEGER NOT NULL,
    "kind" "AllergyKind" NOT NULL,
    "medicineId" INTEGER,
    "foodCode" TEXT,
    "otherFood" TEXT,
    "createdById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Allergy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChronicCondition" (
    "id" SERIAL NOT NULL,
    "childId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "createdById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ChronicCondition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodTried" (
    "childId" INTEGER NOT NULL,
    "foodCode" TEXT NOT NULL,
    "triedOn" DATE NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FoodTried_pkey" PRIMARY KEY ("childId","foodCode")
);

-- CreateIndex
CREATE INDEX "Child_branchId_idx" ON "Child"("branchId");

-- CreateIndex
CREATE INDEX "Child_createdById_idx" ON "Child"("createdById");

-- CreateIndex
CREATE INDEX "Child_updatedById_idx" ON "Child"("updatedById");

-- CreateIndex
CREATE INDEX "GuardianChild_childId_idx" ON "GuardianChild"("childId");

-- CreateIndex
CREATE INDEX "Allergy_childId_idx" ON "Allergy"("childId");

-- CreateIndex
CREATE INDEX "Allergy_medicineId_idx" ON "Allergy"("medicineId");

-- CreateIndex
CREATE INDEX "Allergy_createdById_idx" ON "Allergy"("createdById");

-- CreateIndex
CREATE INDEX "ChronicCondition_childId_idx" ON "ChronicCondition"("childId");

-- CreateIndex
CREATE INDEX "ChronicCondition_createdById_idx" ON "ChronicCondition"("createdById");

-- AddForeignKey
ALTER TABLE "Child" ADD CONSTRAINT "Child_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Child" ADD CONSTRAINT "Child_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Child" ADD CONSTRAINT "Child_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuardianChild" ADD CONSTRAINT "GuardianChild_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuardianChild" ADD CONSTRAINT "GuardianChild_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "Medicine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChronicCondition" ADD CONSTRAINT "ChronicCondition_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChronicCondition" ADD CONSTRAINT "ChronicCondition_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodTried" ADD CONSTRAINT "FoodTried_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- SQL-only check: the Arabic name is required.
ALTER TABLE "Child" ADD CONSTRAINT "Child_name_ar_check" CHECK (btrim("nameAr") <> '');

-- SQL-only check: a medicine allergy names a medicine; a food allergy is a list code or "other" text.
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_target_check" CHECK ((kind = 'MEDICINE' AND "medicineId" IS NOT NULL AND "foodCode" IS NULL AND "otherFood" IS NULL) OR (kind = 'FOOD' AND "medicineId" IS NULL AND num_nonnulls("foodCode", "otherFood") = 1));

COMMIT;
