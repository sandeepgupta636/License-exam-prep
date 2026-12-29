import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type PaymentMode = "test" | "live";
export type MerchantCredentialSet = { merchantId?: string; secretKey: string };
type StoredMerchantData = Partial<Record<PaymentMode, MerchantCredentialSet>>;

export function paymentMode(): PaymentMode {
  const mode = process.env.PAYMENT_MODE ?? "test";
  if (mode !== "test" && mode !== "live") throw new Error("PAYMENT_MODE must be test or live.");
  return mode;
}

function encryptionKey() {
  const encoded = process.env.PAYMENT_CREDENTIALS_ENCRYPTION_KEY;
  if (!encoded) throw new Error("Payment credential encryption is not configured.");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("Payment credential encryption key must be 32 bytes, base64 encoded.");
  return key;
}

export function encryptMerchantData(data: StoredMerchantData) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(".");
}

function decryptMerchantData(value: string | null): StoredMerchantData {
  if (!value) return {};
  const [version, encodedIv, encodedTag, encodedData] = value.split(".");
  if (version !== "v1" || !encodedIv || !encodedTag || !encodedData) throw new Error("Stored payment credentials are invalid.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(encodedIv, "base64"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64"));
  const plain = Buffer.concat([decipher.update(Buffer.from(encodedData, "base64")), decipher.final()]).toString("utf8");
  const parsed: unknown = JSON.parse(plain);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Stored payment credentials are invalid.");
  return parsed as StoredMerchantData;
}

export async function readMerchantCredentials(code: string) {
  const gateway = await prisma.paymentGateway.findUnique({ where: { code }, select: { encryptedMerchantData: true } });
  return decryptMerchantData(gateway?.encryptedMerchantData ?? null);
}

export async function writeMerchantCredentials(code: string, mode: PaymentMode, credentials: MerchantCredentialSet | null) {
  const gateway = await prisma.paymentGateway.findUnique({ where: { code }, select: { id: true, encryptedMerchantData: true } });
  if (!gateway) throw new Error("Payment gateway not found.");
  const current = decryptMerchantData(gateway.encryptedMerchantData);
  if (credentials) current[mode] = credentials;
  else delete current[mode];
  const next = Object.keys(current).length ? encryptMerchantData(current) : null;
  await prisma.paymentGateway.update({ where: { id: gateway.id }, data: { encryptedMerchantData: next } });
}

export function getApplicationOrigin() {
  const configured = process.env.APP_URL ?? process.env.AUTH_URL;
  const origin = configured ?? "http://localhost:3000";
  const parsed = new URL(origin);
  if (parsed.protocol !== "https:" && paymentMode() === "live") {
    throw new Error("APP_URL must use HTTPS when live payments are enabled.");
  }
  return parsed.origin;
}

export async function getEsewaConfig() {
  const mode = paymentMode();
  const saved = (await readMerchantCredentials("ESEWA"))[mode];
  if (saved?.merchantId && saved.secretKey) {
    return {
      productCode: saved.merchantId,
      secretKey: saved.secretKey,
      formUrl: mode === "test" ? "https://rc-epay.esewa.com.np/api/epay/main/v2/form" : "https://epay.esewa.com.np/api/epay/main/v2/form",
      statusUrl: mode === "test" ? "https://rc.esewa.com.np/api/epay/transaction/status/" : "https://esewa.com.np/api/epay/transaction/status/",
    };
  }
  if (mode === "test") {
    return {
      productCode: process.env.ESEWA_TEST_PRODUCT_CODE ?? process.env.ESEWA_PRODUCT_CODE ?? "EPAYTEST",
      secretKey: process.env.ESEWA_TEST_SECRET_KEY ?? process.env.ESEWA_SECRET_KEY ?? "8gBm/:&EnhH.1/q",
      formUrl: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
      statusUrl: "https://rc.esewa.com.np/api/epay/transaction/status/",
    };
  }
  const productCode = process.env.ESEWA_LIVE_PRODUCT_CODE;
  const secretKey = process.env.ESEWA_LIVE_SECRET_KEY;
  if (!productCode || !secretKey) return null;
  return { productCode, secretKey, formUrl: "https://epay.esewa.com.np/api/epay/main/v2/form", statusUrl: "https://esewa.com.np/api/epay/transaction/status/" };
}

export async function getKhaltiConfig() {
  const mode = paymentMode();
  const saved = (await readMerchantCredentials("KHALTI"))[mode];
  const secretKey = saved?.secretKey ?? (mode === "test"
    ? process.env.KHALTI_TEST_SECRET_KEY ?? process.env.KHALTI_SECRET_KEY
    : process.env.KHALTI_LIVE_SECRET_KEY);
  if (!secretKey) return null;
  return { secretKey, apiBase: mode === "test" ? "https://dev.khalti.com/api/v2" : "https://khalti.com/api/v2" };
}

export async function gatewayConfigured(code: string) {
  try {
    if (code === "ESEWA") return Boolean(await getEsewaConfig());
    if (code === "KHALTI") return Boolean(await getKhaltiConfig());
  } catch {
    return false;
  }
  return false;
}

export async function getSafeMerchantData(code: string) {
  const mode = paymentMode();
  try {
    const saved = (await readMerchantCredentials(code))[mode];
    if (code === "ESEWA") {
      const config = await getEsewaConfig();
      return { mode, clientId: saved?.merchantId ?? config?.productCode ?? "Not configured", secretKey: config ? "Configured" : "Not configured" };
    }
    const config = code === "KHALTI" ? await getKhaltiConfig() : null;
    return { mode, clientId: saved?.merchantId ?? "", secretKey: config ? "Configured" : "Not configured" };
  } catch {
    return { mode, clientId: "Not configured", secretKey: "Not configured" };
  }
}

export function hasCredentialEncryptionKey() {
  try {
    encryptionKey();
    return true;
  } catch {
    return false;
  }
}
