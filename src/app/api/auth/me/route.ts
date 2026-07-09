import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { ok, unauthorized, handleApiError } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized("Not authenticated");
    return ok({ user });
  } catch (e) {
    console.error("[auth.me] error", e);
    return handleApiError(e);
  }
}
