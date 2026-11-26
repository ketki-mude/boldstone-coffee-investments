-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('UGX', 'USD');

-- CreateEnum
CREATE TYPE "Species" AS ENUM ('arabica', 'robusta');

-- CreateEnum
CREATE TYPE "Process" AS ENUM ('washed', 'natural', 'honey');

-- CreateEnum
CREATE TYPE "RoastLevel" AS ENUM ('light', 'medium', 'medium-dark', 'dark');

-- CreateEnum
CREATE TYPE "Grind" AS ENUM ('whole-bean', 'espresso', 'moka-pot', 'filter', 'french-press');

-- CreateEnum
CREATE TYPE "BrewMethod" AS ENUM ('espresso', 'moka-pot', 'filter', 'french-press', 'milk-drinks');

-- CreateEnum
CREATE TYPE "FarmType" AS ENUM ('estate', 'smallholder-network', 'cooperative');

-- CreateEnum
CREATE TYPE "LotStatus" AS ENUM ('available', 'pre-shipment', 'reserved', 'contracted', 'sold-out');

-- CreateEnum
CREATE TYPE "PriceType" AS ENUM ('on-request', 'indicative');

-- CreateEnum
CREATE TYPE "DeforestationCheck" AS ENUM ('passed', 'pending');

-- CreateEnum
CREATE TYPE "TraceStage" AS ENUM ('harvest', 'processing', 'drying', 'milling', 'roasting', 'packing');

-- CreateEnum
CREATE TYPE "PurchaseType" AS ENUM ('one-time', 'subscription');

-- CreateEnum
CREATE TYPE "SubscriptionFrequency" AS ENUM ('every-2-weeks', 'monthly', 'every-2-months');

-- CreateEnum
CREATE TYPE "DeliveryZoneId" AS ENUM ('fort-portal', 'kampala', 'upcountry', 'pickup');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('mtn-momo', 'airtel-money', 'card', 'cash-on-delivery');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('awaiting-payment', 'paid', 'roasting', 'packed', 'out-for-delivery', 'delivered', 'cancelled');

-- CreateEnum
CREATE TYPE "InquiryType" AS ENUM ('sample', 'quote', 'general');

-- CreateEnum
CREATE TYPE "RoasterType" AS ENUM ('specialty-roaster', 'commercial-roaster', 'importer', 'other');

-- CreateEnum
CREATE TYPE "MovementReason" AS ENUM ('RECEIVED', 'RESERVED', 'RELEASED', 'SOLD', 'ADJUSTED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "CycleStatus" AS ENUM ('SCHEDULED', 'REMINDED', 'CHARGED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "InquiryStage" AS ENUM ('NEW', 'SAMPLE_SENT', 'NEGOTIATING', 'CONTRACTED', 'LOST');

-- CreateEnum
CREATE TYPE "OrderSource" AS ENUM ('CHECKOUT', 'SUBSCRIPTION_RENEWAL', 'ADMIN', 'AGENT');

-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('HUMAN', 'AGENT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'OPERATIONS', 'SALES', 'VIEWER');

-- CreateTable
CREATE TABLE "Region" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lon" DOUBLE PRECISION NOT NULL,
    "altitudeMin" INTEGER NOT NULL,
    "altitudeMax" INTEGER NOT NULL,
    "species" "Species"[],
    "summary" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Region_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Farm" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FarmType" NOT NULL,
    "regionId" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lon" DOUBLE PRECISION NOT NULL,
    "acres" DOUBLE PRECISION NOT NULL,
    "altitudeMin" INTEGER NOT NULL,
    "altitudeMax" INTEGER NOT NULL,
    "producers" INTEGER NOT NULL,
    "species" "Species"[],
    "shadeTrees" TEXT[],
    "practices" TEXT[],
    "summary" TEXT NOT NULL,
    "story" TEXT NOT NULL,
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Farm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GreenLot" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "species" "Species" NOT NULL,
    "process" "Process" NOT NULL,
    "varieties" TEXT[],
    "grade" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "farmId" TEXT,
    "producerType" "FarmType" NOT NULL,
    "altitudeMin" INTEGER NOT NULL,
    "altitudeMax" INTEGER NOT NULL,
    "harvestSeason" TEXT NOT NULL,
    "harvestMonths" TEXT NOT NULL,
    "cupScore" DOUBLE PRECISION NOT NULL,
    "cupping" JSONB NOT NULL,
    "cupNotes" TEXT[],
    "moisturePct" DOUBLE PRECISION NOT NULL,
    "waterActivity" DOUBLE PRECISION NOT NULL,
    "screen" TEXT NOT NULL,
    "defects" TEXT NOT NULL,
    "density" INTEGER NOT NULL,
    "bagKg" INTEGER NOT NULL,
    "bagType" TEXT NOT NULL,
    "bagsTotal" INTEGER NOT NULL,
    "bagsAvailable" INTEGER NOT NULL,
    "minBags" INTEGER NOT NULL,
    "warehouse" TEXT NOT NULL,
    "incoterms" TEXT[],
    "shipmentWindow" TEXT NOT NULL,
    "priceType" "PriceType" NOT NULL DEFAULT 'on-request',
    "priceAmount" INTEGER,
    "priceCurrency" "Currency",
    "priceBasis" TEXT,
    "certifications" TEXT[],
    "eudrPlotsMapped" INTEGER NOT NULL,
    "eudrPlotsTotal" INTEGER NOT NULL,
    "eudrCheck" "DeforestationCheck" NOT NULL DEFAULT 'pending',
    "summary" TEXT NOT NULL,
    "status" "LotStatus" NOT NULL DEFAULT 'available',
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GreenLot_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "RoastBatch" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "lotCode" TEXT,
    "roastedOn" DATE NOT NULL,
    "roastLevel" "RoastLevel" NOT NULL,
    "greenKg" DOUBLE PRECISION NOT NULL,
    "roastedKg" DOUBLE PRECISION,
    "durationSec" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoastBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "species" "Species"[],
    "composition" JSONB,
    "process" "Process" NOT NULL,
    "roastLevel" "RoastLevel" NOT NULL,
    "regionId" TEXT NOT NULL,
    "farmId" TEXT,
    "lotCode" TEXT,
    "varieties" TEXT[],
    "altitudeMin" INTEGER NOT NULL,
    "altitudeMax" INTEGER NOT NULL,
    "tastingNotes" TEXT[],
    "profile" JSONB NOT NULL,
    "bestFor" "BrewMethod"[],
    "grinds" "Grind"[],
    "subscriptionDiscountPct" INTEGER NOT NULL DEFAULT 10,
    "label" JSONB NOT NULL,
    "sampleTraceCode" TEXT,
    "badges" TEXT[],
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "weightGrams" INTEGER NOT NULL,
    "priceAmount" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'UGX',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryMovement" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" "MovementReason" NOT NULL,
    "orderId" TEXT,
    "note" TEXT,
    "actor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'awaiting-payment',
    "source" "OrderSource" NOT NULL DEFAULT 'CHECKOUT',
    "currency" "Currency" NOT NULL DEFAULT 'UGX',
    "subtotalAmount" INTEGER NOT NULL,
    "discountAmount" INTEGER NOT NULL,
    "deliveryFeeAmount" INTEGER NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "deliveryZone" "DeliveryZoneId" NOT NULL,
    "deliveryDistrict" TEXT NOT NULL,
    "deliveryArea" TEXT NOT NULL,
    "deliveryDirections" TEXT,
    "giftMessage" TEXT,
    "subscriptionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderLine" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "weightGrams" INTEGER NOT NULL,
    "grind" "Grind" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPriceAmount" INTEGER NOT NULL,
    "discountAmount" INTEGER NOT NULL,
    "lineTotalAmount" INTEGER NOT NULL,
    "purchase" "PurchaseType" NOT NULL,
    "frequency" "SubscriptionFrequency",

    CONSTRAINT "OrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "reference" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL,
    "instructions" TEXT,
    "raw" JSONB,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "grind" "Grind" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "frequency" "SubscriptionFrequency" NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "nextChargeOn" DATE NOT NULL,
    "discountPct" INTEGER NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "deliveryZone" "DeliveryZoneId" NOT NULL,
    "deliveryDistrict" TEXT NOT NULL,
    "deliveryArea" TEXT NOT NULL,
    "deliveryDirections" TEXT,
    "originOrderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionCycle" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "chargeOn" DATE NOT NULL,
    "status" "CycleStatus" NOT NULL DEFAULT 'SCHEDULED',
    "remindedAt" TIMESTAMP(3),
    "orderId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubscriptionCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "type" "InquiryType" NOT NULL,
    "lotCodes" TEXT[],
    "company" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "country" TEXT NOT NULL,
    "roasterType" "RoasterType",
    "volumeBags" INTEGER,
    "message" TEXT,
    "stage" "InquiryStage" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TraceRecord" (
    "code" TEXT NOT NULL,
    "productSlug" TEXT NOT NULL,
    "lotCode" TEXT NOT NULL,
    "farmId" TEXT NOT NULL,
    "roastBatchCode" TEXT NOT NULL,
    "roastedOn" DATE NOT NULL,
    "bestBefore" DATE NOT NULL,
    "weightGrams" INTEGER NOT NULL,
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TraceRecord_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "TraceEvent" (
    "id" TEXT NOT NULL,
    "traceCode" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "stage" "TraceStage" NOT NULL,
    "title" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TraceEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorType" "ActorType" NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'VIEWER',
    "passwordHash" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Counter" (
    "key" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Counter_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "Farm_regionId_idx" ON "Farm"("regionId");

-- CreateIndex
CREATE INDEX "GreenLot_status_idx" ON "GreenLot"("status");

-- CreateIndex
CREATE INDEX "GreenLot_species_process_idx" ON "GreenLot"("species", "process");

-- CreateIndex
CREATE UNIQUE INDEX "RoastBatch_code_key" ON "RoastBatch"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "ProductVariant_sku_key" ON "ProductVariant"("sku");

-- CreateIndex
CREATE INDEX "ProductVariant_productId_idx" ON "ProductVariant"("productId");

-- CreateIndex
CREATE INDEX "InventoryMovement_variantId_idx" ON "InventoryMovement"("variantId");

-- CreateIndex
CREATE INDEX "InventoryMovement_orderId_idx" ON "InventoryMovement"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_email_key" ON "Customer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Order_number_key" ON "Order"("number");

-- CreateIndex
CREATE INDEX "Order_customerId_idx" ON "Order"("customerId");

-- CreateIndex
CREATE INDEX "Order_status_idx" ON "Order"("status");

-- CreateIndex
CREATE INDEX "OrderLine_orderId_idx" ON "OrderLine"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_reference_key" ON "Payment"("reference");

-- CreateIndex
CREATE INDEX "Payment_orderId_idx" ON "Payment"("orderId");

-- CreateIndex
CREATE INDEX "Subscription_status_nextChargeOn_idx" ON "Subscription"("status", "nextChargeOn");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionCycle_orderId_key" ON "SubscriptionCycle"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionCycle_subscriptionId_chargeOn_key" ON "SubscriptionCycle"("subscriptionId", "chargeOn");

-- CreateIndex
CREATE UNIQUE INDEX "Inquiry_reference_key" ON "Inquiry"("reference");

-- CreateIndex
CREATE INDEX "Inquiry_stage_idx" ON "Inquiry"("stage");

-- CreateIndex
CREATE INDEX "TraceEvent_traceCode_idx" ON "TraceEvent"("traceCode");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StaffUser_email_key" ON "StaffUser"("email");

-- AddForeignKey
ALTER TABLE "Farm" ADD CONSTRAINT "Farm_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GreenLot" ADD CONSTRAINT "GreenLot_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GreenLot" ADD CONSTRAINT "GreenLot_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoastBatch" ADD CONSTRAINT "RoastBatch_lotCode_fkey" FOREIGN KEY ("lotCode") REFERENCES "GreenLot"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_lotCode_fkey" FOREIGN KEY ("lotCode") REFERENCES "GreenLot"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderLine" ADD CONSTRAINT "OrderLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderLine" ADD CONSTRAINT "OrderLine_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionCycle" ADD CONSTRAINT "SubscriptionCycle_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionCycle" ADD CONSTRAINT "SubscriptionCycle_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraceRecord" ADD CONSTRAINT "TraceRecord_productSlug_fkey" FOREIGN KEY ("productSlug") REFERENCES "Product"("slug") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraceRecord" ADD CONSTRAINT "TraceRecord_lotCode_fkey" FOREIGN KEY ("lotCode") REFERENCES "GreenLot"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraceRecord" ADD CONSTRAINT "TraceRecord_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraceRecord" ADD CONSTRAINT "TraceRecord_roastBatchCode_fkey" FOREIGN KEY ("roastBatchCode") REFERENCES "RoastBatch"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraceEvent" ADD CONSTRAINT "TraceEvent_traceCode_fkey" FOREIGN KEY ("traceCode") REFERENCES "TraceRecord"("code") ON DELETE CASCADE ON UPDATE CASCADE;
