-- The doctor's medicines list and medicine groups (plan F1).
BEGIN;

-- CreateTable
CREATE TABLE "MedicineGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "MedicineGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Medicine" (
    "id" SERIAL NOT NULL,
    "genericName" TEXT NOT NULL,
    "tradeName" TEXT NOT NULL,
    "strength" TEXT NOT NULL,
    "groupId" INTEGER NOT NULL,
    "dosePerKgMg" DECIMAL(10,3),
    "maxSingleDoseMg" DECIMAL(10,3),
    "maxDailyDoseMg" DECIMAL(10,3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Medicine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MedicineGroup_name_key" ON "MedicineGroup"("name");

-- CreateIndex
CREATE INDEX "Medicine_groupId_idx" ON "Medicine"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "Medicine_tradeName_strength_key" ON "Medicine"("tradeName", "strength");

-- AddForeignKey
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "MedicineGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- SQL-only check: doses are positive when set.
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_doses_check" CHECK ("dosePerKgMg" > 0 AND "maxSingleDoseMg" > 0 AND "maxDailyDoseMg" > 0);

COMMIT;
