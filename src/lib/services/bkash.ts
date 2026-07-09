// ============================================================
// OBSIDIAN — bKash Tokenized Checkout Service
// Docs: https://developer.bka.sh/reference
// Flow: grantToken (cached) → createPayment → user redirect →
//       callback → executePayment → queryPayment (verify).
// Throws PaymentNotConfiguredError when env not set, so Subagent C
// can degrade to a placeholder flow.
// ============================================================

export { env, isBkashConfigured } from "@/lib/env";
import { PaymentNotConfiguredError } from "./stripe";

// ── Types ───────────────────────────────────────────────────
export interface BkashToken {
  token: string;
  expiresAt: number; // epoch ms
}

export interface BkashCreatePaymentInput {
  amount: string | number;
  orderId: string;
  payerReference?: string;
  merchantAssociationId?: string;
  callbackUrl?: string;
  mode?: "0011"; // 0011 = combined checkout
  currency?: string; // BDT
}

export interface BkashCreatePaymentResult {
  paymentID: string;
  bkashURL: string;
  createTime: string;
  orgLogo: string;
  transactionStatus: string;
}

export interface BkashExecuteResult {
  paymentID: string;
  trxID: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  payerType: string;
  invoiceNumber: string;
  merchantInvoiceNumber: string;
  customerMsisdn: string;
}

export interface BkashQueryResult {
  paymentID: string;
  trxID: string;
  transactionStatus: string;
  amount: string;
  currency: string;
  invoiceNumber: string;
  merchantInvoiceNumber: string;
}

// ── Token cache ─────────────────────────────────────────────
let _token: BkashToken | null = null;

function isTokenValid(t: BkashToken | null): t is BkashToken {
  if (!t) return false;
  // Refresh 60s before expiry to be safe
  return t.expiresAt - Date.now() > 60_000;
}

function requireConfig(): void {
  if (!isBkashConfigured()) {
    throw new PaymentNotConfiguredError("bKash");
  }
}

function baseUrl(): string {
  return env.BKASH_BASE_URL.replace(/\/$/, "");
}

// ── Token grant ─────────────────────────────────────────────
/**
 * Grant an access token from bKash. Uses basic auth (username:password)
 * plus app_key/app_secret form body. Result is cached until near expiry.
 */
export async function grantToken(): Promise<BkashToken> {
  requireConfig();
  if (isTokenValid(_token)) return _token;

  const url = `${baseUrl()}/tokenized/checkout/token/grant`;
  const credentials = Buffer.from(`${env.BKASH_USERNAME}:${env.BKASH_PASSWORD}`).toString("base64");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Basic ${credentials}`,
      username: env.BKASH_USERNAME,
      password: env.BKASH_PASSWORD,
    },
    body: JSON.stringify({
      app_key: env.BKASH_APP_KEY,
      app_secret: env.BKASH_APP_SECRET,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`bKash token grant failed (${res.status}): ${text}`);
  }

  const json = (await res.json()) as {
    id_token?: string;
    token_type?: string;
    expires_in?: string | number;
    status?: string;
    msg?: string;
  };

  if (!json.id_token) {
    throw new Error(`bKash token grant error: ${json.msg ?? "no id_token"}`);
  }

  const expiresInSec =
    typeof json.expires_in === "number"
      ? json.expires_in
      : parseInt(json.expires_in ?? "3600", 10) || 3600;

  _token = {
    token: json.id_token,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  return _token;
}

// Internal helper to refresh-on-401
async function authedFetch(path: string, body: Record<string, unknown>): Promise<Response> {
  requireConfig();
  const token = await grantToken();
  const res = await fetch(`${baseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token.token}`,
      "x-app-key": env.BKASH_APP_KEY,
    },
    body: JSON.stringify(body),
  });
  // If token expired between grant and request, retry once
  if (res.status === 401) {
    _token = null;
    const fresh = await grantToken();
    return fetch(`${baseUrl()}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${fresh.token}`,
        "x-app-key": env.BKASH_APP_KEY,
      },
      body: JSON.stringify(body),
    });
  }
  return res;
}

// ── Create payment ──────────────────────────────────────────
export async function createPayment(
  input: BkashCreatePaymentInput,
): Promise<BkashCreatePaymentResult> {
  requireConfig();
  const callbackUrl = input.callbackUrl ?? env.BKASH_CALLBACK_URL;
  if (!callbackUrl) {
    throw new Error("bKash callback URL is not configured (BKASH_CALLBACK_URL).");
  }

  const res = await authedFetch("/tokenized/checkout/create", {
    mode: input.mode ?? "0011",
    payerReference: input.payerReference ?? " ",
    callbackURL: callbackUrl,
    amount: String(input.amount),
    currency: input.currency ?? "BDT",
    intent: "sale",
    merchantInvoiceNumber: input.orderId,
  });

  const json = (await res.json()) as {
    paymentID?: string;
    bkashURL?: string;
    createTime?: string;
    orgLogo?: string;
    transactionStatus?: string;
    statusMessage?: string;
    statusCode?: string;
  };

  if (!json.paymentID || !json.bkashURL) {
    throw new Error(`bKash createPayment failed: ${json.statusMessage ?? JSON.stringify(json)}`);
  }

  return {
    paymentID: json.paymentID,
    bkashURL: json.bkashURL,
    createTime: json.createTime ?? "",
    orgLogo: json.orgLogo ?? "",
    transactionStatus: json.transactionStatus ?? "Initiated",
  };
}

// ── Execute payment (called after user returns from bKash) ──
export async function executePayment(paymentID: string): Promise<BkashExecuteResult> {
  requireConfig();
  const res = await authedFetch("/tokenized/checkout/execute", { paymentID });
  const json = (await res.json()) as Record<string, string> & {
    statusCode?: string;
    statusMessage?: string;
  };

  if (!json.trxID || json.transactionStatus === "Failed" || json.statusCode === "4254") {
    throw new Error(`bKash executePayment failed: ${json.statusMessage ?? JSON.stringify(json)}`);
  }

  return {
    paymentID: json.paymentID ?? paymentID,
    trxID: json.trxID,
    transactionStatus: json.transactionStatus,
    amount: json.amount,
    currency: json.currency,
    payerType: json.payerType,
    invoiceNumber: json.invoiceNumber,
    merchantInvoiceNumber: json.merchantInvoiceNumber,
    customerMsisdn: json.customerMsisdn,
  };
}

// ── Query payment status ────────────────────────────────────
export async function queryPayment(paymentID: string): Promise<BkashQueryResult> {
  requireConfig();
  const res = await authedFetch("/tokenized/checkout/payment/status", { paymentID });
  const json = (await res.json()) as Record<string, string> & {
    statusCode?: string;
    statusMessage?: string;
  };

  if (json.statusCode && json.statusCode !== "0000") {
    throw new Error(`bKash queryPayment failed: ${json.statusMessage ?? JSON.stringify(json)}`);
  }

  return {
    paymentID: json.paymentID ?? paymentID,
    trxID: json.trxID,
    transactionStatus: json.transactionStatus,
    amount: json.amount,
    currency: json.currency,
    invoiceNumber: json.invoiceNumber,
    merchantInvoiceNumber: json.merchantInvoiceNumber,
  };
}

/**
 * Non-throwing readiness check. Useful for callers that want to branch
 * into a placeholder flow.
 */
export function isBkashReady(): boolean {
  return isBkashConfigured();
}
