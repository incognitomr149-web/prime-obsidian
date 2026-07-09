// ============================================================
// OBSIDIAN — Stripe Payment Service
// Wraps Stripe SDK with lazy init; throws a typed error when
// Stripe is not configured so callers (Subagent C) can degrade
// gracefully (placeholder payment path).
// ============================================================

import Stripe from "stripe";
import { env, isStripeConfigured } from "@/lib/env";

// ── Typed error ─────────────────────────────────────────────
export class PaymentNotConfiguredError extends Error {
  constructor(provider = "Stripe") {
    super(`PAYMENT_NOT_CONFIGURED: ${provider} is not configured. Set the required environment variables.`);
    this.name = "PaymentNotConfiguredError";
  }
}

// ── Lazy Stripe client ──────────────────────────────────────
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!isStripeConfigured()) {
    throw new PaymentNotConfiguredError("Stripe");
  }
  if (!_stripe) {
    _stripe = new Stripe(env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil" as Stripe.LatestApiVersion,
      typescript: true,
    });
  }
  return _stripe;
}

// ── Types ───────────────────────────────────────────────────
export interface CreatePaymentIntentInput {
  amount: number; // already in major units (e.g. dollars) — converted to cents
  currency?: string; // default env.STRIPE_CURRENCY
  metadata?: Record<string, string>;
  description?: string;
  receiptEmail?: string;
  customerId?: string;
}

export interface PaymentIntentResult {
  id: string;
  clientSecret: string;
  amount: number; // minor units
  currency: string;
  status: string;
}

// ── Public API ──────────────────────────────────────────────

/**
 * Create a Stripe PaymentIntent.
 * `amount` is in major units (e.g. dollars); converted to minor units (cents).
 * Throws PaymentNotConfiguredError if Stripe is not configured.
 */
export async function createPaymentIntent(
  input: CreatePaymentIntentInput,
): Promise<PaymentIntentResult> {
  const stripe = getStripe();
  const currency = (input.currency ?? env.STRIPE_CURRENCY).toLowerCase();
  const amountMinor = Math.round(input.amount * 100);

  const intent = await stripe.paymentIntents.create({
    amount: amountMinor,
    currency,
    metadata: input.metadata,
    description: input.description,
    receipt_email: input.receiptEmail,
    customer: input.customerId,
    automatic_payment_methods: { enabled: true },
  });

  return {
    id: intent.id,
    clientSecret: intent.client_secret as string,
    amount: intent.amount,
    currency: intent.currency,
    status: intent.status,
  };
}

/**
 * Verify a Stripe webhook signature and return the constructed event.
 * Throws PaymentNotConfiguredError if Stripe webhook secret is missing.
 * Throws Stripe.errors.StripeSignatureVerificationError on bad signature.
 */
export function constructEvent(payload: string | Buffer, signature: string): Stripe.Event {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new PaymentNotConfiguredError("Stripe webhook");
  }
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
}

/**
 * Retrieve a PaymentIntent by id.
 */
export async function retrievePaymentIntent(id: string): Promise<Stripe.PaymentIntent> {
  const stripe = getStripe();
  return stripe.paymentIntents.retrieve(id);
}

/**
 * Check whether Stripe is ready (no throw). Useful for callers that
 * want to branch into a placeholder flow.
 */
export function isStripeReady(): boolean {
  return isStripeConfigured();
}
