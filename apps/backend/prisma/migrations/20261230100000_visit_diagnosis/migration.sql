-- Diagnosis of a visit (visits.md 14, Karen 2026-12-30, DR-80): its own field, editable for 24 hours, and
-- append-only corrections after that. Additive only.
BEGIN;

-- AlterTable
ALTER TABLE "Visit" ADD COLUMN "diagnosis" TEXT;

-- CreateTable
CREATE TABLE "DiagnosisCorrection" (
    "id" SERIAL NOT NULL,
    "visitId" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "authorId" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosisCorrection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosisCorrection_visitId_idx" ON "DiagnosisCorrection"("visitId");

-- CreateIndex
CREATE INDEX "DiagnosisCorrection_authorId_idx" ON "DiagnosisCorrection"("authorId");

-- AddForeignKey
ALTER TABLE "DiagnosisCorrection" ADD CONSTRAINT "DiagnosisCorrection_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosisCorrection" ADD CONSTRAINT "DiagnosisCorrection_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
