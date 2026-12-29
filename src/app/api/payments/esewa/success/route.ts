import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getEsewaConfig } from "@/lib/payments/config";
import { settleVerifiedPayment } from "@/lib/payments/settlement";
import { prisma } from "@/lib/prisma";

type EsewaResult = Record<string, unknown> & {
  transaction_uuid?: unknown;
  total_amount?: unknown;
  product_code?: unknown;
  signed_field_names?: unknown;
  signature?: unknown;
  status?: unknown;
  transaction_code?: unknown;
};

function finish(request: NextRequest, payment: "success" | "failed" | "pending") {
  const url = new URL("/student/subscription", request.url);
  url.searchParams.set("payment", payment);
  return NextResponse.redirect(url);
}

function verifySignature(data: EsewaResult, secretKey: string) {
  if (typeof data.signed_field_names !== "string" || typeof data.signature !== "string") return false;
  const fields = data.signed_field_names.split(",");
  const required = ["total_amount", "transaction_uuid", "product_code"];
  if (new Set(fields).size !== fields.length || required.some((field) => !fields.includes(field))) return false;
  if (fields.some((field) => !/^[a-z_]+$/.test(field) || typeof data[field] !== "string")) return false;
  const message = fields.map((field) => `${field}=${String(data[field])}`).join(",");
  const expected = createHmac("sha256", secretKey).update(message).digest();
  let received: Buffer;
  try {
    received = Buffer.from(data.signature, "base64");
  } catch {
    return false;
  }
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function rupeesToPaisa(value: unknown) {
  if (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const amount = Number(value);
  return Number.isSafeInteger(Math.round(amount * 100)) ? Math.round(amount * 100) : null;
}

export async function GET(request: NextRequest) {
  const encoded = request.nextUrl.searchParams.get("data");
  const config = await getEsewaConfig();
  if (!encoded || encoded.length > 12_000 || !config) return finish(request, "failed");

  let result: EsewaResult;
  try {
    const decoded = Buffer.from(encoded.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return finish(request, "failed");
    result = parsed as EsewaResult;
  } catch {
    return finish(request, "failed");
  }

  if (!verifySignature(result, config.secretKey)) return finish(request, "failed");
  const reference = String(result.transaction_uuid ?? "");
  const amountPaisa = rupeesToPaisa(result.total_amount);
  const payment = await prisma.paymentTransaction.findUnique({ where: { reference }, select: { id: true, gatewayCode: true, amountPaisa: true } });
  if (!payment || payment.gatewayCode !== "ESEWA" || payment.amountPaisa !== amountPaisa || result.product_code !== config.productCode) {
    return finish(request, "failed");
  }

  try {
    const statusUrl = new URL(config.statusUrl);
    statusUrl.searchParams.set("product_code", config.productCode);
    statusUrl.searchParams.set("total_amount", String(result.total_amount));
    statusUrl.searchParams.set("transaction_uuid", reference);
    const response = await fetch(statusUrl, { cache: "no-store", signal: AbortSignal.timeout(12_000) });
    const status = await response.json() as Record<string, unknown>;
    if (status.transaction_uuid !== reference || status.product_code !== config.productCode || rupeesToPaisa(String(status.total_amount)) !== payment.amountPaisa) {
      return finish(request, "pending");
    }
    const providerReference = String(status.ref_id ?? result.transaction_code ?? reference);
    if (status.status === "COMPLETE") {
      const settled = await settleVerifiedPayment(payment.id, "SUCCESS", providerReference);
      return finish(request, settled ? "success" : "pending");
    }
    if (["FULL_REFUND", "PARTIAL_REFUND"].includes(String(status.status))) {
      await settleVerifiedPayment(payment.id, "REFUNDED", providerReference);
      return finish(request, "failed");
    }
    if (["CANCELED", "NOT_FOUND"].includes(String(status.status))) {
      await settleVerifiedPayment(payment.id, "FAILED", providerReference);
      return finish(request, "failed");
    }
    return finish(request, "pending");
  } catch {
    return finish(request, "pending");
  }
}
