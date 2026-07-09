import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  clearAuthCookies,
  getRefreshToken,
  rotateRefreshToken,
  setAuthCookies,
  signAccessToken,
  verifyRefreshToken,
} from "@/lib/auth";
import { ok, fail, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function POST(_req: NextRequest) {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      return fail("NO_REFRESH_TOKEN", 401, { form: "Session expired. Please sign in again." });
    }

    const rotated = await rotateRefreshToken(refreshToken);
    if (!rotated) {
      await clearAuthCookies();
      return fail("INVALID_REFRESH_TOKEN", 401, { form: "Session expired. Please sign in again." });
    }

    // The rotated refresh carries the user's sub. We re-fetch the user to
    // ensure they still exist and are active, and to read their current role.
    const payload = verifyRefreshToken(rotated.token);
    if (!payload) {
      await clearAuthCookies();
      return fail("INVALID_REFRESH_TOKEN", 401);
    }

    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) {
      await clearAuthCookies();
      return fail("ACCOUNT_DISABLED", 403);
    }

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    await setAuthCookies(accessToken, rotated.token);

    return ok({
      user: { id: user.id, email: user.email, role: user.role },
    });
  } catch (e) {
    console.error("[auth.refresh] error", e);
    return handleApiError(e);
  }
}
