-- Parent phones (roles.md 9): the mother's and father's mobile numbers per child, entered by the first parent.
BEGIN;

-- CreateTable
CREATE TABLE "ParentPhone" (
    "childId" INTEGER NOT NULL,
    "relationship" "Relationship" NOT NULL,
    "phone" TEXT,
    "updatedById" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ParentPhone_pkey" PRIMARY KEY ("childId","relationship"),
    CONSTRAINT "ParentPhone_relationship_check" CHECK (relationship IN ('MOTHER', 'FATHER')),
    CONSTRAINT "ParentPhone_phone_format_check" CHECK (phone ~ '^\+[1-9][0-9]{7,14}$')
);

-- CreateIndex
CREATE INDEX "ParentPhone_updatedById_idx" ON "ParentPhone"("updatedById");

-- AddForeignKey
ALTER TABLE "ParentPhone" ADD CONSTRAINT "ParentPhone_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentPhone" ADD CONSTRAINT "ParentPhone_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
