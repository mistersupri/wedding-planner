-- CreateEnum
CREATE TYPE "Side" AS ENUM ('PARTNER_ONE', 'PARTNER_TWO', 'BOTH', 'OTHER');

-- CreateEnum
CREATE TYPE "RsvpStatus" AS ENUM ('PENDING', 'CONFIRMED', 'DECLINED');

-- AlterTable
ALTER TABLE "FinancialTransaction" ADD COLUMN     "billedAmount" DECIMAL(15,2),
ADD COLUMN     "budgetAmount" DECIMAL(15,2),
ADD COLUMN     "dpAmount" DECIMAL(15,2);

-- CreateTable
CREATE TABLE "Guest" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "side" "Side" NOT NULL DEFAULT 'BOTH',
    "relation" TEXT,
    "phone" TEXT,
    "pax" INTEGER NOT NULL DEFAULT 1,
    "rsvp" "RsvpStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Guest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommitteeMember" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "workType" TEXT NOT NULL,
    "workDescription" TEXT,
    "fullName" TEXT NOT NULL,
    "side" "Side" NOT NULL DEFAULT 'BOTH',
    "relation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommitteeMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Guest_weddingId_side_idx" ON "Guest"("weddingId", "side");

-- CreateIndex
CREATE INDEX "Guest_weddingId_name_idx" ON "Guest"("weddingId", "name");

-- CreateIndex
CREATE INDEX "CommitteeMember_weddingId_workType_idx" ON "CommitteeMember"("weddingId", "workType");

-- AddForeignKey
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommitteeMember" ADD CONSTRAINT "CommitteeMember_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;
