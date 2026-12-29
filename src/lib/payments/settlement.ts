import "server-only";

import { Prisma, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function settleVerifiedPayment(
  paymentId: string,
  result: "SUCCESS" | "FAILED" | "REFUNDED",
  providerReference?: string,
) {
  try {
    const settled = await prisma.$transaction(async (tx) => {
      const payment = await tx.paymentTransaction.findUnique({ where: { id: paymentId } });
      if (!payment) return false;
      if (result === "FAILED") {
        await tx.paymentTransaction.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "FAILED", providerReference } });
        return true;
      }
      if (result === "REFUNDED") {
        await tx.paymentTransaction.updateMany({ where: { id: payment.id, status: { in: ["PENDING", "SUCCESS"] } }, data: { status: "REFUNDED", providerReference } });
        await tx.subscription.updateMany({ where: { paymentId: payment.id, status: "ACTIVE" }, data: { status: "CANCELED" } });
        return true;
      }
      if (payment.status === PaymentStatus.SUCCESS) return Boolean(await tx.subscription.findUnique({ where: { paymentId: payment.id }, select: { id: true } }));
      if (payment.status !== PaymentStatus.PENDING || !payment.planId || !payment.licenseKey) return false;
      const changed = await tx.paymentTransaction.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "SUCCESS", verifiedAt: new Date(), providerReference: providerReference ?? payment.providerReference },
      });
      if (changed.count !== 1) return false;
      const plan = await tx.subscriptionPlan.findUnique({ where: { id: payment.planId } });
      if (!plan) throw new Error("Payment plan is missing.");
      const startAt = new Date();
      await tx.subscription.create({
        data: {
          studentId: payment.studentId,
          planId: plan.id,
          paymentId: payment.id,
          licenseKey: payment.licenseKey,
          purchasedPricePaisa: payment.amountPaisa,
          purchasedDiscountPercent: payment.discountPercent,
          startAt,
          expiresAt: new Date(startAt.getTime() + plan.days * 86_400_000),
          status: "ACTIVE",
        },
      });
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return settled;
  } catch {
    const settled = await prisma.paymentTransaction.findUnique({ where: { id: paymentId }, select: { status: true, subscription: { select: { id: true } } } });
    if (settled?.status === "SUCCESS" && settled.subscription) return true;
    return false;
  }
}

export async function markPaymentFailed(reference: string) {
  await prisma.paymentTransaction.updateMany({ where: { reference, status: "PENDING" }, data: { status: "FAILED" } });
}
