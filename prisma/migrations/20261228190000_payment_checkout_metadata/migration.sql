-- AlterTable
ALTER TABLE "PaymentTransaction" ADD COLUMN     "checkoutUrl" TEXT,
ADD COLUMN     "licenseKey" TEXT,
ADD COLUMN     "planId" TEXT;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SubscriptionPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
