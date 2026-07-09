// ============================================================
// OBSIDIAN — Email Service (Resend)
// Luxury, minimal HTML emails with obs-* gradient header.
// Degrades gracefully: if Resend is not configured, logs and returns success.
// ============================================================

import { env, isResendConfigured } from "@/lib/env";

// ── Lazy Resend client ──────────────────────────────────────
let _resend: import("resend").Resend | null = null;
async function getResend(): Promise<import("resend").Resend> {
  if (!_resend) {
    const { Resend } = await import("resend");
    _resend = new Resend(env.RESEND_API_KEY);
  }
  return _resend;
}

// ── Types ───────────────────────────────────────────────────
export interface EmailResult {
  success: boolean;
  dev?: boolean;
  id?: string;
  message?: string;
}

interface VerificationEmailInput {
  to: string;
  name?: string | null;
  verifyUrl: string;
}

interface PasswordResetEmailInput {
  to: string;
  name?: string | null;
  resetUrl: string;
}

interface OrderItemSummary {
  name: string;
  variantName?: string | null;
  quantity: number;
  lineTotal: number;
}

interface OrderConfirmationEmailInput {
  to: string;
  name?: string | null;
  orderNumber: string;
  total: number;
  items: OrderItemSummary[];
  currency?: string;
}

interface WelcomeEmailInput {
  to: string;
  name?: string | null;
}

interface ConciergeEmailInput {
  to: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  message: string;
}

// ── Template helpers ────────────────────────────────────────
const OBS_DEEP = "#0b0717";
const OBS_NIGHT = "#140d2e";
const OBS_PLUM = "#1f1640";
const OBS_BLUE = "#4776e6";
const OBS_PURPLE = "#8e54e9";
const OBS_PINK = "#ff5370";
const OBS_GOLD = "#e8c87a";
const WHITE = "#ffffff";
const MUTED = "#8b85a3";

function formatPrice(amount: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

function brandHeader(): string {
  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, ${OBS_DEEP} 0%, ${OBS_NIGHT} 45%, ${OBS_PLUM} 100%); padding: 36px 28px; text-align: center;">
    <tr>
      <td>
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 13px; letter-spacing: 0.32em; text-transform: uppercase; color: ${OBS_GOLD}; margin-bottom: 12px; font-weight: 600;">Atelier · Obsidian</div>
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 30px; font-weight: 700; letter-spacing: 0.22em; color: ${WHITE};">OBSIDIAN</div>
        <div style="height: 2px; width: 80px; margin: 18px auto 0; background: linear-gradient(90deg, ${OBS_BLUE}, ${OBS_PURPLE}, ${OBS_PINK}); border-radius: 2px;"></div>
      </td>
    </tr>
  </table>`;
}

function emailShell(innerContent: string, eyebrow: string, headline: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OBSIDIAN</title>
</head>
<body style="margin: 0; padding: 0; background: ${OBS_DEEP}; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: ${OBS_DEEP}; min-width: 100%;">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width: 560px; width: 100%; background: ${WHITE}; border-radius: 18px; overflow: hidden; box-shadow: 0 30px 80px rgba(0,0,0,0.45);">
          ${brandHeader()}
          <tr>
            <td style="padding: 44px 40px 36px; background: ${WHITE};">
              <div style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; letter-spacing: 0.28em; text-transform: uppercase; color: ${OBS_PURPLE}; font-weight: 700; margin-bottom: 14px;">${eyebrow}</div>
              <h1 style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 24px; line-height: 1.3; color: ${OBS_DEEP}; margin: 0 0 18px; font-weight: 700; letter-spacing: -0.01em;">${headline}</h1>
              ${innerContent}
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 40px 32px; background: ${OBS_DEEP}; border-top: 1px solid rgba(255,255,255,0.06);">
              <p style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; line-height: 1.7; color: ${MUTED}; margin: 0; text-align: center; letter-spacing: 0.04em;">
                OBSIDIAN Atelier · Crafted. Curated. Coveted.<br />
                Concierge: <span style="color: ${OBS_GOLD};">${env.RESEND_REPLY_TO}</span>
              </p>
              <p style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10px; line-height: 1.6; color: ${MUTED}; margin: 14px 0 0; text-align: center; opacity: 0.7;">
                © ${new Date().getFullYear()} OBSIDIAN. All rights reserved. If you did not request this message, please disregard.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function primaryButton(label: string, url: string): string {
  return `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 28px auto 8px;">
    <tr>
      <td style="border-radius: 999px; background: linear-gradient(135deg, ${OBS_BLUE}, ${OBS_PURPLE} 60%, ${OBS_PINK});">
        <a href="${url}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 16px 38px; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 12px; font-weight: 700; letter-spacing: 0.22em; text-transform: uppercase; color: ${WHITE}; text-decoration: none; border-radius: 999px;">${label}</a>
      </td>
    </tr>
  </table>`;
}

function bodyText(text: string): string {
  return `<p style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 15px; line-height: 1.7; color: #2a2540; margin: 0 0 14px;">${text}</p>`;
}

function mutedNote(text: string): string {
  return `<p style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 12px; line-height: 1.7; color: #6b6580; margin: 24px 0 0; padding: 14px 18px; background: #f6f4fb; border-radius: 10px; border-left: 3px solid ${OBS_PURPLE};">${text}</p>`;
}

// ── Templates ───────────────────────────────────────────────
function verificationEmailHtml(name: string | null | undefined, verifyUrl: string): string {
  const greeting = name ? `Welcome, ${name}.` : "Welcome.";
  const inner = `
    ${bodyText(`${greeting} Your OBSIDIAN atelier account is one step away.`)}
    ${bodyText("Confirm your email address to unlock your collection, wishlist and concierge service. This link is private — it expires shortly for your security.")}
    ${primaryButton("Verify Email", verifyUrl)}
    ${mutedNote(`If the button above does not work, copy and paste this link into your browser:<br /><span style="word-break: break-all; color: ${OBS_PURPLE};">${verifyUrl}</span>`)}
  `;
  return emailShell(inner, "Email Verification", "Verify your OBSIDIAN account");
}

function passwordResetEmailHtml(name: string | null | undefined, resetUrl: string): string {
  const greeting = name ? `${name},` : "Hello,";
  const inner = `
    ${bodyText(`${greeting} we received a request to reset the password on your OBSIDIAN account.`)}
    ${bodyText("Choose a new password by following the secure link below. The link expires in 30 minutes. If you did not make this request, you can safely ignore this email — your account remains secure.")}
    ${primaryButton("Reset Password", resetUrl)}
    ${mutedNote(`Reset link (copy into your browser if the button fails):<br /><span style="word-break: break-all; color: ${OBS_PURPLE};">${resetUrl}</span>`)}
  `;
  return emailShell(inner, "Password Reset", "Reset your password");
}

function orderConfirmationHtml(
  name: string | null | undefined,
  orderNumber: string,
  total: number,
  items: OrderItemSummary[],
  currency: string,
): string {
  const greeting = name ? `${name},` : "Hello,";
  const rows = items
    .map(
      (it) => `
      <tr>
        <td style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 14px; color: ${OBS_DEEP}; padding: 12px 0; border-bottom: 1px solid #eeeef3;">
          ${escapeHtml(it.name)}${it.variantName ? `<br /><span style="font-size: 12px; color: #6b6580;">${escapeHtml(it.variantName)}</span>` : ""}
        </td>
        <td align="center" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 14px; color: #6b6580; padding: 12px 0; border-bottom: 1px solid #eeeef3;">×${it.quantity}</td>
        <td align="right" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 14px; color: ${OBS_DEEP}; font-weight: 600; padding: 12px 0; border-bottom: 1px solid #eeeef3;">${formatPrice(it.lineTotal, currency)}</td>
      </tr>`,
    )
    .join("");
  const inner = `
    ${bodyText(`${greeting} your order has been received and is now in the hands of our atelier.`)}
    ${bodyText(`<strong>Order:</strong> <span style="letter-spacing: 0.18em; color: ${OBS_PURPLE}; font-weight: 700;">${escapeHtml(orderNumber)}</span>`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 22px 0 8px;">
      <thead>
        <tr>
          <th align="left" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: #8b85a3; font-weight: 700; padding: 0 0 10px; border-bottom: 1px solid #eeeef3;">Item</th>
          <th align="center" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: #8b85a3; font-weight: 700; padding: 0 0 10px; border-bottom: 1px solid #eeeef3;">Qty</th>
          <th align="right" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: #8b85a3; font-weight: 700; padding: 0 0 10px; border-bottom: 1px solid #eeeef3;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr>
          <td colspan="2" align="right" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 12px; letter-spacing: 0.22em; text-transform: uppercase; color: #8b85a3; font-weight: 700; padding: 18px 0 4px;">Total Paid</td>
          <td align="right" style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 18px; color: ${OBS_DEEP}; font-weight: 700; padding: 14px 0 4px;">${formatPrice(total, currency)}</td>
        </tr>
      </tbody>
    </table>
    ${bodyText("We will send shipment tracking as soon as your pieces leave the atelier. For any enquiries, our concierge is at your service.")}
    ${primaryButton("View Order", env.APP_URL + "/account/orders")}
  `;
  return emailShell(inner, "Order Confirmed", "Your OBSIDIAN order is confirmed");
}

function welcomeEmailHtml(name: string | null | undefined): string {
  const greeting = name ? `Welcome, ${name}.` : "Welcome.";
  const inner = `
    ${bodyText(`${greeting} You are now part of the OBSIDIAN circle.`)}
    ${bodyText("Reference-grade technology accessories, crafted in titanium, carbon and leather — considered to the last detail. Your account unlocks your collection, wishlist and atelier concierge.")}
    ${primaryButton("Explore the Collection", env.APP_URL + "/products")}
    ${mutedNote("Members enjoy priority dispatch, atelier concierge and early access to limited editions.")}
  `;
  return emailShell(inner, "Welcome", "Welcome to OBSIDIAN");
}

function conciergeEmailHtml(input: ConciergeEmailInput): string {
  const inner = `
    ${bodyText(`<strong>From:</strong> ${escapeHtml(input.fromName)} &lt;${escapeHtml(input.fromEmail)}&gt;`)}
    ${bodyText(`<strong>Subject:</strong> ${escapeHtml(input.subject)}`)}
    <div style="font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 14px; line-height: 1.7; color: #2a2540; margin: 18px 0 0; padding: 18px 20px; background: #f6f4fb; border-radius: 10px; border-left: 3px solid ${OBS_PURPLE}; white-space: pre-wrap;">${escapeHtml(input.message)}</div>
  `;
  return emailShell(inner, "Concierge Message", "New concierge enquiry");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ── Sender ──────────────────────────────────────────────────
async function sendHtml(
  to: string,
  subject: string,
  html: string,
  replyTo?: string,
): Promise<EmailResult> {
  if (!isResendConfigured()) {
    console.log("[email:dev] would send:", { to, subject, replyTo: replyTo ?? env.RESEND_REPLY_TO });
    return { success: true, dev: true, message: "Resend not configured (dev mode)" };
  }
  try {
    const resend = await getResend();
    const { data, error } = await resend.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to,
      subject,
      html,
      replyTo: replyTo ?? env.RESEND_REPLY_TO,
    });
    if (error) {
      console.error("[email] Resend error:", error);
      return { success: false, message: error.message };
    }
    return { success: true, id: data?.id };
  } catch (err) {
    console.error("[email] send failed:", err);
    return { success: false, message: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ── Public API ──────────────────────────────────────────────
export async function sendVerificationEmail(input: VerificationEmailInput): Promise<EmailResult> {
  const html = verificationEmailHtml(input.name, input.verifyUrl);
  return sendHtml(input.to, "Verify your OBSIDIAN email", html);
}

export async function sendPasswordResetEmail(input: PasswordResetEmailInput): Promise<EmailResult> {
  const html = passwordResetEmailHtml(input.name, input.resetUrl);
  return sendHtml(input.to, "Reset your OBSIDIAN password", html);
}

export async function sendOrderConfirmation(
  input: OrderConfirmationEmailInput,
): Promise<EmailResult> {
  const currency = input.currency ?? "USD";
  const html = orderConfirmationHtml(input.name, input.orderNumber, input.total, input.items, currency);
  return sendHtml(input.to, `Order confirmed · ${input.orderNumber}`, html);
}

export async function sendWelcomeEmail(input: WelcomeEmailInput): Promise<EmailResult> {
  const html = welcomeEmailHtml(input.name);
  return sendHtml(input.to, "Welcome to OBSIDIAN", html);
}

export async function sendConciergeEmail(input: ConciergeEmailInput): Promise<EmailResult> {
  const html = conciergeEmailHtml(input);
  return sendHtml(input.to, `Concierge: ${input.subject}`, html, input.fromEmail);
}
