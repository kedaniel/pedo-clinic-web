-- Visit types, visits, comments with their revisions, prescriptions and school reports (plan F1).
BEGIN;

-- CreateEnum
CREATE TYPE "VisitKind" AS ENUM ('NEW', 'FOLLOW_UP');

-- CreateEnum
CREATE TYPE "CommentVisibility" AS ENUM ('DOCTOR_ONLY', 'SHARED');

-- CreateEnum
CREATE TYPE "DocumentKind" AS ENUM ('PRESCRIPTION', 'SCHOOL_REPORT');

-- CreateTable
CREATE TABLE "VisitType" (
    "id" SERIAL NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VisitType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Visit" (
    "id" SERIAL NOT NULL,
    "childId" INTEGER NOT NULL,
    "branchId" INTEGER NOT NULL,
    "visitTypeId" INTEGER NOT NULL,
    "kind" "VisitKind",
    "openedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "openedById" INTEGER,
    "weightGrams" INTEGER,
    "followUpOn" DATE,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitComment" (
    "id" SERIAL NOT NULL,
    "visitId" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "visibility" "CommentVisibility" NOT NULL,
    "correctsId" INTEGER,
    "authorId" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "VisitComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitCommentRevision" (
    "id" SERIAL NOT NULL,
    "commentId" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "visibility" "CommentVisibility" NOT NULL,
    "editedById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitCommentRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" SERIAL NOT NULL,
    "visitId" INTEGER NOT NULL,
    "kind" "DocumentKind" NOT NULL,
    "language" "Language" NOT NULL,
    "reportText" TEXT,
    "notes" TEXT,
    "replacesId" INTEGER,
    "authorId" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrescriptionItem" (
    "id" SERIAL NOT NULL,
    "documentId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "medicineId" INTEGER NOT NULL,
    "doseMg" DECIMAL(10,3),
    "suggestedDoseMg" DECIMAL(10,3),
    "instructions" TEXT NOT NULL,
    "maxDoseAckAt" TIMESTAMPTZ(3),
    "allergyAckAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PrescriptionItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Visit_childId_openedAt_idx" ON "Visit"("childId", "openedAt");

-- CreateIndex
CREATE INDEX "Visit_branchId_openedAt_idx" ON "Visit"("branchId", "openedAt");

-- CreateIndex
CREATE INDEX "Visit_visitTypeId_idx" ON "Visit"("visitTypeId");

-- CreateIndex
CREATE INDEX "Visit_openedById_idx" ON "Visit"("openedById");

-- CreateIndex
CREATE INDEX "VisitComment_visitId_idx" ON "VisitComment"("visitId");

-- CreateIndex
CREATE INDEX "VisitComment_correctsId_idx" ON "VisitComment"("correctsId");

-- CreateIndex
CREATE INDEX "VisitComment_authorId_idx" ON "VisitComment"("authorId");

-- CreateIndex
CREATE INDEX "VisitCommentRevision_commentId_idx" ON "VisitCommentRevision"("commentId");

-- CreateIndex
CREATE INDEX "VisitCommentRevision_editedById_idx" ON "VisitCommentRevision"("editedById");

-- CreateIndex
CREATE UNIQUE INDEX "Document_replacesId_key" ON "Document"("replacesId");

-- CreateIndex
CREATE INDEX "Document_visitId_idx" ON "Document"("visitId");

-- CreateIndex
CREATE INDEX "Document_authorId_idx" ON "Document"("authorId");

-- CreateIndex
CREATE INDEX "PrescriptionItem_medicineId_idx" ON "PrescriptionItem"("medicineId");

-- CreateIndex
CREATE UNIQUE INDEX "PrescriptionItem_documentId_position_key" ON "PrescriptionItem"("documentId", "position");

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_visitTypeId_fkey" FOREIGN KEY ("visitTypeId") REFERENCES "VisitType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_openedById_fkey" FOREIGN KEY ("openedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitComment" ADD CONSTRAINT "VisitComment_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitComment" ADD CONSTRAINT "VisitComment_correctsId_fkey" FOREIGN KEY ("correctsId") REFERENCES "VisitComment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitComment" ADD CONSTRAINT "VisitComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitCommentRevision" ADD CONSTRAINT "VisitCommentRevision_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "VisitComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitCommentRevision" ADD CONSTRAINT "VisitCommentRevision_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_replacesId_fkey" FOREIGN KEY ("replacesId") REFERENCES "Document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrescriptionItem" ADD CONSTRAINT "PrescriptionItem_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrescriptionItem" ADD CONSTRAINT "PrescriptionItem_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "Medicine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- SQL-only check: a plausible child weight.
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_weight_check" CHECK ("weightGrams" > 0 AND "weightGrams" < 200000);

-- SQL-only check: only a school report has report text.
ALTER TABLE "Document" ADD CONSTRAINT "Document_report_text_check" CHECK ((kind = 'SCHOOL_REPORT') = ("reportText" IS NOT NULL));

-- SQL-only check: doses are positive when set.
ALTER TABLE "PrescriptionItem" ADD CONSTRAINT "PrescriptionItem_doses_check" CHECK ("doseMg" > 0 AND "suggestedDoseMg" > 0);

COMMIT;
