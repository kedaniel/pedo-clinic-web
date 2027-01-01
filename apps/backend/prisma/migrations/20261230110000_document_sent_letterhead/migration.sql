-- Release 2, part 3 (docs/rules/visits.md 15-16): when a document was sent to the family, and the clinic's letterhead.
-- Additive. Documents saved before this were visible at once, so they count as already sent.
BEGIN;

ALTER TABLE "Document" ADD COLUMN "sentAt" TIMESTAMPTZ(3);
UPDATE "Document" SET "sentAt" = "createdAt";

CREATE TABLE "Letterhead" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "titles" TEXT NOT NULL,
    "contacts" TEXT NOT NULL,
    "whatsappPhone" TEXT,
    "doctorLogo" TEXT,
    "clinicLogo" TEXT,
    "updatedById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "Letterhead_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Letterhead_single_row_check" CHECK ("id" = 1)
);
CREATE INDEX "Letterhead_updatedById_idx" ON "Letterhead"("updatedById");
ALTER TABLE "Letterhead" ADD CONSTRAINT "Letterhead_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
