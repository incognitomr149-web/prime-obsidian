import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, zodError } from "@/lib/api-response";
import { rateLimitByIp } from "@/lib/rate-limit";
import { z } from "zod";
import { env } from "@/lib/env";
import { sendConciergeEmail } from "@/lib/services/email";

export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().min(2, "Name is required").max(120),
  email: z.string().email("A valid email is required").max(254),
  subject: z.string().max(200).optional(),
  message: z.string().min(10, "Message must be at least 10 characters").max(5000),
});

// ── POST /api/contact ─────────────────────────────────────────
// Persists the message in AuditLog as CONCIERGE_CONTACT and forwards it
// to the OBSIDIAN concierge inbox via the email service (Resend).
// When Resend is not configured, the email service logs to console
// (dev placeholder) and still returns success.
export async function POST(req: NextRequest) {
  try {
    const rl = rateLimitByIp(req, "contact-post", { max: 5, windowMs: 15 * 60_000 });
    if (!rl.success) return ok({ error: "RATE_LIMIT" }, 429);

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const d = parsed.data;
    const subject = d.subject || "(no subject)";

    await db.auditLog.create({
      data: {
        action: "CONCIERGE_CONTACT",
        entity: "Contact",
        ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown",
        metadata: JSON.stringify({
          name: d.name,
          email: d.email,
          subject,
          message: d.message,
          url: env.APP_URL,
        }),
      },
    });

    // Forward to the concierge inbox via the email service.
    // sendConciergeEmail is resilient — it logs and returns {dev:true}
    // when Resend is unconfigured, so this never throws.
    await sendConciergeEmail({
      to: env.RESEND_REPLY_TO,
      fromName: d.name,
      fromEmail: d.email,
      subject,
      message: d.message,
    }).catch((err) => {
      // Defensive: never fail the API response because of an email issue.
      console.error("[contact] sendConciergeEmail failed:", err);
    });

    return ok({ received: true }, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
