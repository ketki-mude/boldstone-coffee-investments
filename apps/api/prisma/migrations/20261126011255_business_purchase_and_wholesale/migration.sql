-- CreateEnum
CREATE TYPE "WholesaleBusinessType" AS ENUM ('cafe', 'hotel-restaurant', 'office', 'shop', 'other');

-- AlterEnum
ALTER TYPE "InquiryType" ADD VALUE 'wholesale';

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "businessType" "WholesaleBusinessType",
ADD COLUMN     "location" TEXT,
ADD COLUMN     "monthlyKg" INTEGER;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "businessName" TEXT,
ADD COLUMN     "businessTin" TEXT,
ADD COLUMN     "invoiceRequested" BOOLEAN NOT NULL DEFAULT false;
