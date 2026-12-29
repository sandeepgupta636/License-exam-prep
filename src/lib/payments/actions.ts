"use server";

import { createHmac, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/authorization";
import { calculatePlanPrice } from "@/lib/admin/billing";
import { getApplicationOrigin, getEsewaConfig, getKhaltiConfig } from "@/lib/payments/config";
import { prisma } from "@/lib/prisma";

export type CheckoutState = {
  kind: "idle" | "error" | "checkout";
  message?: string;
  target?: { kind: "form" | "redirect"; url: string; fields?: Record<string, string> };
};

const idleState: CheckoutState = { kind: "idle" };
const licenseSchema = z.string().trim().min(2).max(80).regex(/^[\p{L}\p{N} _-]+$/u);

export async function startSubscriptionCheckout(
  _previous: CheckoutState = idleState,
  form: FormData,
): Promise<CheckoutState> {
  void _previous;
  const student = await requireRole("STUDENT");
  const planCode = z.enum(["MONTHLY", "THREE_MONTHS", "YEARLY"]).safeParse(form.get("planCode"));
  const license = licenseSchema.safeParse(form.get("licenseKey"));
  const gatewayCode = z.enum(["ESEWA", "KHALTI"]).safeParse(form.get("gatewayCode"));
  if (!planCode.success || !license.success || !gatewayCode.success) {
    return { kind: "error", message: "Choose a plan, license, and payment gateway." };
  }

  const [plan, gateway, pricing] = await Promise.all([
    prisma.subscriptionPlan.findUnique({ where: { code: planCode.data } }),
    prisma.paymentGateway.findUnique({ where: { code: gatewayCode.data } }),
    prisma.subscriptionPricing.findUnique({ where: { id: "default" }, select: { basePricePaisa: true } }),
  ]);
  if (!plan?.enabled) return { kind: "error", message: "This subscription plan is not available." };
  if (!gateway?.enabled) return { kind: "error", message: "This payment gateway is not available." };
  const envBase = Number(process.env.SUBSCRIPTION_BASE_PRICE_NPR);
  const basePricePaisa = pricing?.basePricePaisa ?? (Number.isSafeInteger(envBase) && envBase > 0 ? envBase * 100 : null);
  const amountPaisa = calculatePlanPrice(basePricePaisa, plan.code, plan.discountPercent);
  if (amountPaisa === null || amountPaisa <= 0) {
    return { kind: "error", message: "The subscription price is not configured. Please contact the administrator." };
  }
  if (gatewayCode.data === "KHALTI" && amountPaisa < 1000) {
    return { kind: "error", message: "Khalti requires a minimum payment of NPR 10." };
  }
  const active = await prisma.subscription.findFirst({
    where: { studentId: student.id, licenseKey: license.data, status: "ACTIVE", expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  if (active) return { kind: "error", message: "You already have an active subscription for this license." };

  let origin: string;
  try {
    origin = getApplicationOrigin();
  } catch {
    return { kind: "error", message: "Payment callback URL is not configured safely." };
  }
  const [esewaConfig, khaltiConfig] = await Promise.all([
    gatewayCode.data === "ESEWA" ? getEsewaConfig() : Promise.resolve(null),
    gatewayCode.data === "KHALTI" ? getKhaltiConfig() : Promise.resolve(null),
  ]);
  if ((gatewayCode.data === "ESEWA" && !esewaConfig) || (gatewayCode.data === "KHALTI" && !khaltiConfig)) {
    return { kind: "error", message: "This payment gateway is not configured for the current environment." };
  }

  const reference = randomUUID();
  const payment = await prisma.paymentTransaction.create({
    data: {
      reference,
      idempotencyKey: randomUUID(),
      studentId: student.id,
      gatewayCode: gatewayCode.data,
      planId: plan.id,
      licenseKey: license.data,
      amountPaisa,
      discountPercent: plan.discountPercent,
    },
  });
  revalidatePath("/admin/payments");

  if (gatewayCode.data === "ESEWA") {
    const config = esewaConfig!;
    const totalAmount = (amountPaisa / 100).toFixed(2);
    const fields: Record<string, string> = {
      amount: totalAmount,
      tax_amount: "0",
      total_amount: totalAmount,
      transaction_uuid: reference,
      product_code: config.productCode,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: `${origin}/api/payments/esewa/success`,
      failure_url: `${origin}/api/payments/esewa/failure?reference=${encodeURIComponent(reference)}`,
      signed_field_names: "total_amount,transaction_uuid,product_code",
    };
    fields.signature = createHmac("sha256", config.secretKey)
      .update(`total_amount=${fields.total_amount},transaction_uuid=${reference},product_code=${config.productCode}`)
      .digest("base64");
    return { kind: "checkout", target: { kind: "form", url: config.formUrl, fields } };
  }

  const config = khaltiConfig!;
  try {
    const response = await fetch(`${config.apiBase}/epayment/initiate/`, {
      method: "POST",
      headers: { Authorization: `Key ${config.secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        return_url: `${origin}/api/payments/khalti/return`,
        website_url: origin,
        amount: amountPaisa,
        purchase_order_id: reference,
        purchase_order_name: `${plan.name} NEC Prep subscription`,
        customer_info: { name: student.name ?? "NEC Prep student", ...(student.email ? { email: student.email } : {}) },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const payload: unknown = await response.json();
    if (!response.ok || !payload || typeof payload !== "object" || !("pidx" in payload) || typeof payload.pidx !== "string" || !("payment_url" in payload) || typeof payload.payment_url !== "string") {
      await prisma.paymentTransaction.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      return { kind: "error", message: "Khalti could not start checkout. Please try again." };
    }
    const pidx = payload.pidx;
    const paymentUrl = new URL(payload.payment_url);
    if (paymentUrl.protocol !== "https:" || !["pay.khalti.com", "test-pay.khalti.com"].includes(paymentUrl.hostname)) {
      await prisma.paymentTransaction.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      return { kind: "error", message: "Khalti returned an invalid checkout URL." };
    }
    await prisma.paymentTransaction.update({ where: { id: payment.id }, data: { providerReference: pidx, checkoutUrl: paymentUrl.toString() } });
    revalidatePath("/admin/payments");
    return { kind: "checkout", target: { kind: "redirect", url: paymentUrl.toString() } };
  } catch {
    await prisma.paymentTransaction.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return { kind: "error", message: "Khalti checkout is temporarily unavailable. Please try again." };
  }
}
