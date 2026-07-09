import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { clearAuthCookies, getRefreshToken, revokeAllUserRefreshTokens } from "@/lib/auth";
import { ok, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(_req: NextRequest) {
  try {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      const stored = await db.refreshToken.findUnique({ where: { token: refreshToken } });
      if (stored) {
        await revokeAllUserRefreshTokens(stored.userId);
      }
    }
    await clearAuthCookies();
    return ok({ ok: true });
  } catch (e) {
    console.error("[auth.logout] error", e);
    return handleApiError(e);
  }
}
