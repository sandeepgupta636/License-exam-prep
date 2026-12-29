"use server";

import { Prisma, SubscriptionPlanCode, SubscriptionStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/authorization";
import { calculatePlanPrice, gatewayIsConfigured, recordAdminAction } from "@/lib/admin/billing";
import { getEsewaConfig, getKhaltiConfig, paymentMode, readMerchantCredentials, writeMerchantCredentials, type PaymentMode } from "@/lib/payments/config";
import { prisma } from "@/lib/prisma";
import type { AdminFormState } from "@/lib/admin/types";

const idSchema = z.string().trim().min(1).max(64);
const licenseSchema = z.string().trim().min(2).max(80).regex(/^[\p{L}\p{N} _-]+$/u);
const actionSchema = z.enum(["ACTIVATE", "EXTEND", "SUSPEND", "CANCEL"]);

class BillingRuleError extends Error {}

function result(kind: "success" | "error", message: string): AdminFormState {
  return { kind, message };
}

export async function toggleGateway(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const code = z.string().regex(/^[A-Z0-9_]{2,32}$/).safeParse(form.get("code"));
  const enabled = z.enum(["true", "false"]).safeParse(form.get("enabled"));
  if (!code.success || !enabled.success) return result("error", "Invalid gateway settings.");
  const gateway = await prisma.paymentGateway.findUnique({ where: { code: code.data } });
  if (!gateway) return result("error", "Gateway not found.");
  const nextEnabled = enabled.data === "true";
  if (nextEnabled && !(await gatewayIsConfigured(gateway.code))) return result("error", "Configure this gateway for the current payment environment before enabling it.");
  await prisma.$transaction(async (tx) => {
    await tx.paymentGateway.update({ where: { id: gateway.id }, data: { enabled: nextEnabled } });
    await recordAdminAction(tx, admin.id, nextEnabled ? "GATEWAY_ENABLED" : "GATEWAY_DISABLED", "PaymentGateway", gateway.id, { code: gateway.code, enabled: nextEnabled });
  });
  revalidatePath("/admin/payments");
  return result("success", `${gateway.name} ${nextEnabled ? "enabled" : "disabled"}.`);
}

export async function saveMerchantData(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const code = z.enum(["ESEWA", "KHALTI"]).safeParse(form.get("code"));
  const mode = z.enum(["test", "live"]).safeParse(form.get("mode"));
  const merchantId = z.string().trim().max(120).safeParse(form.get("merchantId"));
  const submittedSecret = z.string().trim().max(1000).safeParse(form.get("secretKey"));
  if (!code.success || !mode.success || !merchantId.success || !submittedSecret.success) return result("error", "Check the merchant data fields.");
  if (code.data === "ESEWA" && !merchantId.data) return result("error", "Enter the eSewa product code / merchant ID.");
  try {
    const previous = (await readMerchantCredentials(code.data))[mode.data as PaymentMode];
    const fallback = mode.data === paymentMode()
      ? code.data === "ESEWA" ? await getEsewaConfig() : await getKhaltiConfig()
      : null;
    const secretKey = submittedSecret.data || previous?.secretKey || fallback?.secretKey;
    if (!secretKey) return result("error", "Enter the provider secret key. It is encrypted before being saved.");
    const normalizedMerchantId = merchantId.data || undefined;
    await writeMerchantCredentials(code.data, mode.data as PaymentMode, { merchantId: normalizedMerchantId, secretKey });
    const gateway = await prisma.paymentGateway.findUnique({ where: { code: code.data }, select: { id: true } });
    if (gateway) {
      await prisma.adminAuditLog.create({ data: {
        adminId: admin.id,
        action: "GATEWAY_CREDENTIALS_UPDATED",
        entityType: "PaymentGateway",
        entityId: gateway.id,
        details: { mode: mode.data, merchantId: normalizedMerchantId ?? null, secretUpdated: Boolean(submittedSecret.data) },
      } });
    }
  } catch {
    return result("error", "Could not securely save merchant data. Check the server encryption key and try again.");
  }
  revalidatePath("/admin/payments");
  revalidatePath("/student/subscription");
  return result("success", "Merchant data saved securely. Secret values are not shown again.");
}

export async function removeMerchantData(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const code = z.enum(["ESEWA", "KHALTI"]).safeParse(form.get("code"));
  const mode = z.enum(["test", "live"]).safeParse(form.get("mode"));
  if (!code.success || !mode.success) return result("error", "Invalid provider configuration.");
  try {
    await writeMerchantCredentials(code.data, mode.data as PaymentMode, null);
    const gateway = await prisma.paymentGateway.findUnique({ where: { code: code.data }, select: { id: true } });
    if (gateway) {
      await prisma.adminAuditLog.create({ data: { adminId: admin.id, action: "GATEWAY_CREDENTIALS_REMOVED", entityType: "PaymentGateway", entityId: gateway.id, details: { mode: mode.data } } });
    }
  } catch {
    return result("error", "Could not remove the saved merchant data.");
  }
  revalidatePath("/admin/payments");
  revalidatePath("/student/subscription");
  return result("success", "Saved merchant data removed.");
}

export async function togglePlan(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const code = z.nativeEnum(SubscriptionPlanCode).safeParse(form.get("code"));
  const enabled = z.enum(["true", "false"]).safeParse(form.get("enabled"));
  if (!code.success || !enabled.success) return result("error", "Invalid plan settings.");
  const plan = await prisma.subscriptionPlan.findUnique({ where: { code: code.data } });
  if (!plan) return result("error", "Plan not found.");
  const nextEnabled = enabled.data === "true";
  await prisma.$transaction(async (tx) => {
    await tx.subscriptionPlan.update({ where: { id: plan.id }, data: { enabled: nextEnabled } });
    await recordAdminAction(tx, admin.id, nextEnabled ? "PLAN_ENABLED" : "PLAN_DISABLED", "SubscriptionPlan", plan.id, { code: plan.code, enabled: nextEnabled });
  });
  revalidatePath("/admin/subscriptions");
  return result("success", `${plan.name} plan ${nextEnabled ? "enabled" : "disabled"}.`);
}

export async function updatePlanDiscount(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const code = z.nativeEnum(SubscriptionPlanCode).safeParse(form.get("code"));
  const discount = z.string().regex(/^(?:100|[1-9]?\d)$/).transform(Number).safeParse(form.get("discountPercent"));
  if (!code.success || !discount.success) return result("error", "Discount must be a whole percentage from 0 to 100.");
  try {
    await prisma.$transaction(async (tx) => {
      const plan = await tx.subscriptionPlan.findUnique({ where: { code: code.data } });
      if (!plan) throw new BillingRuleError("Plan not found.");
      if (plan.discountPercent === discount.data) return;
      await tx.subscriptionPlan.update({ where: { id: plan.id }, data: { discountPercent: discount.data } });
      await recordAdminAction(tx, admin.id, "PLAN_DISCOUNT_UPDATED", "SubscriptionPlan", plan.id, {
        previousValue: plan.discountPercent,
        newValue: discount.data,
      });
    });
  } catch (error) {
    if (error instanceof BillingRuleError) return result("error", error.message);
    return result("error", "Discount update failed. Try again.");
  }
  revalidatePath("/admin/subscriptions");
  return result("success", "Discount updated. The displayed price is recalculated immediately.");
}

export async function updateBasePrice(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const parsed = z.coerce.number().finite().positive().max(1_000_000).safeParse(form.get("basePriceNpr"));
  if (!parsed.success || !Number.isSafeInteger(parsed.data * 100)) return result("error", "Enter a valid base price in NPR.");
  const basePricePaisa = Math.round(parsed.data * 100);
  await prisma.$transaction(async (tx) => {
    await tx.subscriptionPricing.upsert({ where: { id: "default" }, create: { id: "default", basePricePaisa }, update: { basePricePaisa } });
    await recordAdminAction(tx, admin.id, "BASE_PRICE_UPDATED", "SubscriptionPricing", "default", { basePricePaisa });
  });
  revalidatePath("/admin/subscriptions");
  return result("success", "Shared base price updated.");
}

export async function manageSubscription(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const admin = await requireRole("ADMIN");
  const action = actionSchema.safeParse(form.get("action"));
  const studentEmail = z.string().trim().email().max(254).safeParse(form.get("email"));
  const licenseKey = licenseSchema.safeParse(form.get("licenseKey"));
  const planCode = z.nativeEnum(SubscriptionPlanCode).safeParse(form.get("planCode"));
  const subscriptionId = idSchema.safeParse(form.get("subscriptionId"));
  if (!action.success || !studentEmail.success || !licenseKey.success || !planCode.success || (action.data !== "ACTIVATE" && !subscriptionId.success)) {
    return result("error", "Check the student, license, plan, and requested action.");
  }
  const email = studentEmail.data.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (!user || user.role !== "STUDENT") return result("error", "Student account not found.");
  const plan = await prisma.subscriptionPlan.findUnique({ where: { code: planCode.data } });
  if (!plan) return result("error", "Plan not found.");
  const now = new Date();
  try {
    await prisma.$transaction(async (tx) => {
      if (action.data === "ACTIVATE" && !subscriptionId.success) {
        if (!plan.enabled) throw new BillingRuleError("This plan is disabled for new activations.");
        const duplicate = await tx.subscription.findFirst({ where: { studentId: user.id, licenseKey: licenseKey.data, status: "ACTIVE", expiresAt: { gt: now } } });
        if (duplicate) throw new BillingRuleError("An active subscription already exists for this student and license.");
        const pricing = await tx.subscriptionPricing.findUnique({ where: { id: "default" } });
        const envBase = Number(process.env.SUBSCRIPTION_BASE_PRICE_NPR);
        const basePricePaisa = pricing?.basePricePaisa ?? (Number.isSafeInteger(envBase) && envBase > 0 ? envBase * 100 : null);
        const purchasedPricePaisa = calculatePlanPrice(basePricePaisa, plan.code, plan.discountPercent) ?? 0;
        const subscription = await tx.subscription.create({ data: { studentId: user.id, planId: plan.id, licenseKey: licenseKey.data, startAt: now, expiresAt: new Date(now.getTime() + plan.days * 86_400_000), purchasedPricePaisa, purchasedDiscountPercent: plan.discountPercent, status: "ACTIVE" } });
        await recordAdminAction(tx, admin.id, action.data, "Subscription", subscription.id, { email, licenseKey: licenseKey.data, plan: plan.code, purchasedPricePaisa, purchasedDiscountPercent: plan.discountPercent }, subscription.id);
        return;
      }
      const subscription = await tx.subscription.findUnique({ where: { id: subscriptionId.data }, include: { plan: true } });
      if (!subscription || subscription.studentId !== user.id || subscription.licenseKey !== licenseKey.data) throw new BillingRuleError("Subscription does not match this student and license.");
      let status: SubscriptionStatus = subscription.status;
      let expiresAt = subscription.expiresAt;
      if (action.data === "EXTEND") expiresAt = new Date(Math.max(now.getTime(), expiresAt.getTime()) + plan.days * 86_400_000);
      if (action.data === "SUSPEND") status = "SUSPENDED";
      if (action.data === "CANCEL") status = "CANCELED";
      if (action.data === "ACTIVATE") {
        status = "ACTIVE";
        expiresAt = new Date(now.getTime() + plan.days * 86_400_000);
      }
      const pricing = action.data === "ACTIVATE" ? await tx.subscriptionPricing.findUnique({ where: { id: "default" } }) : null;
      const envBase = Number(process.env.SUBSCRIPTION_BASE_PRICE_NPR);
      const basePricePaisa = pricing?.basePricePaisa ?? (Number.isSafeInteger(envBase) && envBase > 0 ? envBase * 100 : null);
      const purchasedPricePaisa = action.data === "ACTIVATE" ? calculatePlanPrice(basePricePaisa, plan.code, plan.discountPercent) ?? 0 : subscription.purchasedPricePaisa;
      await tx.subscription.update({ where: { id: subscription.id }, data: { status, expiresAt, ...(action.data === "ACTIVATE" ? { startAt: now, planId: plan.id, purchasedPricePaisa, purchasedDiscountPercent: plan.discountPercent } : {}) } });
      await recordAdminAction(tx, admin.id, action.data, "Subscription", subscription.id, { status, expiresAt: expiresAt.toISOString(), licenseKey: subscription.licenseKey, ...(action.data === "ACTIVATE" ? { purchasedPricePaisa, purchasedDiscountPercent: plan.discountPercent } : {}) }, subscription.id);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof BillingRuleError) return result("error", error.message);
    return result("error", "Subscription update failed. Try again.");
  }
  revalidatePath("/admin/subscriptions");
  return result("success", "Subscription updated and audit history recorded.");
}
