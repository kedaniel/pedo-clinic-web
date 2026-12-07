-- Roles, sign-in by phone or email, closed accounts, and clinic branches (plan F1).
BEGIN;

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('DOCTOR', 'RECEPTIONIST', 'GUARDIAN');

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('AR', 'EN');

-- AlterTable. "role" has no default on purpose: if any user exists this aborts (nothing changes), because
-- nobody should guess a role. No environment has users yet (sign-up is invite-only and seeds are local).
ALTER TABLE "User" ADD COLUMN     "closedAt" TIMESTAMPTZ(3),
ADD COLUMN     "language" "Language" NOT NULL DEFAULT 'AR',
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "role" "Role" NOT NULL,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Branch" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "addressAr" TEXT NOT NULL,
    "addressEn" TEXT NOT NULL,
    "whatsappPhone" TEXT NOT NULL,
    "governmentVaccineFeePiastres" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Branch_code_key" ON "Branch"("code");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- SQL-only check: phones are E.164.
ALTER TABLE "User" ADD CONSTRAINT "User_phone_format_check" CHECK (phone ~ '^\+[1-9][0-9]{7,14}$');

-- SQL-only check: guardians sign in by phone, staff by email.
ALTER TABLE "User" ADD CONSTRAINT "User_sign_in_check" CHECK ((role = 'GUARDIAN' AND phone IS NOT NULL) OR (role <> 'GUARDIAN' AND email IS NOT NULL));

-- SQL-only check: the booking button needs an E.164 number.
ALTER TABLE "Branch" ADD CONSTRAINT "Branch_whatsapp_format_check" CHECK ("whatsappPhone" ~ '^\+[1-9][0-9]{7,14}$');

-- SQL-only check: no negative fees.
ALTER TABLE "Branch" ADD CONSTRAINT "Branch_government_fee_check" CHECK ("governmentVaccineFeePiastres" >= 0);

COMMIT;
