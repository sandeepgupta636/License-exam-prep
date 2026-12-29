import "server-only";

import { PaymentStatus, Prisma, SubscriptionPlanCode, SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { gatewayConfigured, getSafeMerchantData, hasCredentialEncryptionKey, paymentMode } from "@/lib/payments/config";

export async function gatewayIsConfigured(code: string) {
  return gatewayConfigured(code);
}

export function planTermMultiplier(code: SubscriptionPlanCode) {
  return code === "MONTHLY" ? 1 : code === "THREE_MONTHS" ? 3 : 12;
}

export function calculatePlanPrice(basePricePaisa: number | null, code: SubscriptionPlanCode, discountPercent: number) {
  if (basePricePaisa === null) return null;
  return Math.round(basePricePaisa * planTermMultiplier(code) * (100 - discountPercent) / 100);
}

export async function hasActiveSubscription(studentId: string, licenseKey: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { studentId, licenseKey, status: "ACTIVE", expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  return Boolean(subscription);
}

export async function getBillingAdminData() {
  const [gateways, plans, payments, subscriptions, auditLogs, pricing] = await Promise.all([
    prisma.paymentGateway.findMany({ orderBy: { name: "asc" } }),
    prisma.subscriptionPlan.findMany({ orderBy: { days: "asc" } }),
    prisma.paymentTransaction.findMany({ take: 100, orderBy: { createdAt: "desc" }, include: { student: { select: { name: true, email: true } } } }),
    prisma.subscription.findMany({ take: 100, orderBy: { updatedAt: "desc" }, include: { student: { select: { name: true, email: true } }, plan: true, payment: { select: { status: true } } } }),
    prisma.adminAuditLog.findMany({ take: 50, orderBy: { createdAt: "desc" }, include: { admin: { select: { email: true } } } }),
    prisma.subscriptionPricing.findUnique({ where: { id: "default" } }),
  ]);
  const basePricePaisa = pricing?.basePricePaisa ?? (() => {
    const value = Number(process.env.SUBSCRIPTION_BASE_PRICE_NPR);
    return Number.isSafeInteger(value) && value > 0 ? value * 100 : null;
  })();
  const now = Date.now();
  return {
    gateways: await Promise.all(gateways.map(async (gateway) => ({
      ...gateway,
      configured: await gatewayIsConfigured(gateway.code),
      merchantData: await getSafeMerchantData(gateway.code),
    }))),
    credentialEncryptionReady: hasCredentialEncryptionKey(),
    paymentMode: paymentMode(),
    basePricePaisa,
    plans: plans.map((plan) => ({ ...plan, pricePaisa: calculatePlanPrice(basePricePaisa, plan.code, plan.discountPercent) })),
    payments,
    subscriptions: subscriptions.map((subscription) => ({ ...subscription, status: subscription.status === "ACTIVE" && subscription.expiresAt.getTime() <= now ? "EXPIRED" : subscription.status })),
    auditLogs,
  };
}

export async function getAvailableSubscriptionPlans() {
  const [plans, pricing, gateways] = await Promise.all([
    prisma.subscriptionPlan.findMany({ where: { enabled: true }, orderBy: { days: "asc" } }),
    prisma.subscriptionPricing.findUnique({ where: { id: "default" }, select: { basePricePaisa: true } }),
    prisma.paymentGateway.findMany({ where: { enabled: true }, select: { code: true, name: true } }),
  ]);
  const envBase = Number(process.env.SUBSCRIPTION_BASE_PRICE_NPR);
  const basePricePaisa = pricing?.basePricePaisa ?? (Number.isSafeInteger(envBase) && envBase > 0 ? envBase * 100 : null);
  return {
    gateways: (await Promise.all(gateways.map(async (gateway) => ({ gateway, configured: await gatewayConfigured(gateway.code) }))))
      .filter(({ configured }) => configured)
      .map(({ gateway }) => gateway),
    plans: plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      code: plan.code,
      days: plan.days,
      discountPercent: plan.discountPercent,
      pricePaisa: calculatePlanPrice(basePricePaisa, plan.code, plan.discountPercent),
    })),
  };
}

export async function recordAdminAction(
  tx: Prisma.TransactionClient,
  adminId: string,
  action: string,
  entityType: string,
  entityId: string,
  details: Prisma.InputJsonValue,
  subscriptionId?: string,
) {
  await tx.adminAuditLog.create({ data: { adminId, action, entityType, entityId, details, subscriptionId } });
}

export { PaymentStatus, SubscriptionPlanCode, SubscriptionStatus };
