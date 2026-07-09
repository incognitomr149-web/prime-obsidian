import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyEmailSchema } from "@/lib/validation";
import { ok, fail, zodError, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid JSON body", 400);

    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const { token } = parsed.data;

    const user = await db.user.findUnique({ where: { emailVerifyToken: token } });
    if (!user) {
      return fail("INVALID_OR_EXPIRED_TOKEN", 400, {
        form: "This verification link is invalid or has already been used.",
      });
    }

    await db.user.update({
      where: { id: user.id },
      data: { emailVerified: new Date(), emailVerifyToken: null },
    });

    return ok({ ok: true, email: user.email });
  } catch (e) {
    console.error("[auth.verify-email] error", e);
    return handleApiError(e);
  }
}
