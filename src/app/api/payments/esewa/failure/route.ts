import { NextRequest, NextResponse } from "next/server";
import { markPaymentFailed } from "@/lib/payments/settlement";

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference");
  if (reference && reference.length <= 64) await markPaymentFailed(reference);
  const url = new URL("/student/subscription?payment=failed", request.url);
  return NextResponse.redirect(url);
}
