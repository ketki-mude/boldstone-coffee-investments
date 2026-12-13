-- AlterEnum
ALTER TYPE "Currency" ADD VALUE 'AUD';

-- AlterEnum
ALTER TYPE "DeliveryZoneId" ADD VALUE 'australia';

-- AlterEnum
ALTER TYPE "Grind" ADD VALUE 'ground';

-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "stripeCustomerId" TEXT;

-- AlterTable
ALTER TABLE "Farm" ALTER COLUMN "acres" DROP NOT NULL,
ALTER COLUMN "altitudeMin" DROP NOT NULL,
ALTER COLUMN "altitudeMax" DROP NOT NULL,
ALTER COLUMN "producers" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "deliveryLine1" TEXT,
ADD COLUMN     "deliveryPostcode" TEXT,
ADD COLUMN     "deliveryState" TEXT,
ADD COLUMN     "deliverySuburb" TEXT,
ALTER COLUMN "deliveryDistrict" DROP NOT NULL,
ALTER COLUMN "deliveryArea" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Product" ALTER COLUMN "altitudeMin" DROP NOT NULL,
ALTER COLUMN "altitudeMax" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "deliveryLine1" TEXT,
ADD COLUMN     "deliveryPostcode" TEXT,
ADD COLUMN     "deliveryState" TEXT,
ADD COLUMN     "deliverySuburb" TEXT,
ADD COLUMN     "savedPaymentMethodId" TEXT,
ALTER COLUMN "deliveryDistrict" DROP NOT NULL,
ALTER COLUMN "deliveryArea" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Customer_stripeCustomerId_key" ON "Customer"("stripeCustomerId");
