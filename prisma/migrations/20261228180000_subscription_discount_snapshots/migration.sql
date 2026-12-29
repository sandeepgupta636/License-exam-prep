-- AlterTable
ALTER TABLE "PaymentTransaction" ADD COLUMN     "discountPercent" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "purchasedDiscountPercent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "purchasedPricePaisa" INTEGER NOT NULL DEFAULT 0;

UPDATE "Subscription" AS subscription
SET "purchasedDiscountPercent" = plan."discountPercent",
    "purchasedPricePaisa" = COALESCE(
      (SELECT payment."amountPaisa" FROM "PaymentTransaction" AS payment WHERE payment."id" = subscription."paymentId"),
      (SELECT ROUND(pricing."basePricePaisa" * CASE plan."code" WHEN 'MONTHLY' THEN 1 WHEN 'THREE_MONTHS' THEN 3 WHEN 'YEARLY' THEN 12 END * (100 - plan."discountPercent") / 100.0)::INTEGER FROM "SubscriptionPricing" AS pricing WHERE pricing."id" = 'default'),
      0
    )
FROM "SubscriptionPlan" AS plan
WHERE subscription."planId" = plan."id";

UPDATE "PaymentTransaction" AS payment
SET "discountPercent" = subscription."purchasedDiscountPercent"
FROM "Subscription" AS subscription
WHERE subscription."paymentId" = payment."id";
