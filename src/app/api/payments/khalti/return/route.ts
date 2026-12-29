import { NextRequest, NextResponse } from "next/server";
import { getKhaltiConfig } from "@/lib/payments/config";
import { settleVerifiedPayment } from "@/lib/payments/settlement";
import { prisma } from "@/lib/prisma";

type KhaltiLookup = {
  pidx?: unknown;
  total_amount?: unknown;
  status?: unknown;
  transaction_id?: unknown;
  refunded?: unknown;
};

function finish(request: NextRequest, payment: "success" | "failed" | "pending") {
  const url = new URL("/student/subscription", request.url);
  url.searchParams.set("payment", payment);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const pidx = request.nextUrl.searchParams.get("pidx");
  if (!pidx || pidx.length > 200) return finish(request, "failed");
  const payment = await prisma.paymentTransaction.findFirst({
    where: { gatewayCode: "KHALTI", providerReference: pidx },
    select: { id: true, amountPaisa: true },
  });
  const config = await getKhaltiConfig();
  if (!payment || !config) return finish(request, "failed");

  try {
    const response = await fetch(`${config.apiBase}/epayment/lookup/`, {
      method: "POST",
      headers: { Authorization: `Key ${config.secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ pidx }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const result = await response.json() as KhaltiLookup;
    if (result.pidx !== pidx) return finish(request, "pending");
    if (result.refunded === true || result.status === "Refunded") {
      await settleVerifiedPayment(payment.id, "REFUNDED", String(result.transaction_id ?? pidx));
      return finish(request, "failed");
    }
    if (result.status === "Completed") {
      if (Number(result.total_amount) !== payment.amountPaisa) {
        await settleVerifiedPayment(payment.id, "FAILED", String(result.transaction_id ?? pidx));
        return finish(request, "failed");
      }
      const settled = await settleVerifiedPayment(payment.id, "SUCCESS", String(result.transaction_id ?? pidx));
      return finish(request, settled ? "success" : "pending");
    }
    if (["Expired", "User canceled", "Failed"].includes(String(result.status))) {
      await settleVerifiedPayment(payment.id, "FAILED", String(result.transaction_id ?? pidx));
      return finish(request, "failed");
    }
    return finish(request, "pending");
  } catch {
    return finish(request, "pending");
  }
}
