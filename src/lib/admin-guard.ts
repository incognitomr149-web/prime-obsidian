import { redirect } from "next/navigation";
import { requireAdmin, type SessionUser } from "@/lib/session";

/**
 * Server-side guard for `/admin/*` pages. Calls `requireAdmin()` and
 * redirects unauthenticated / non-admin users to the login page.
 *
 * Usage:
 *   export default async function Page() {
 *     const user = await ensureAdmin();
 *     ...
 *   }
 */
export async function ensureAdmin(returnTo?: string): Promise<SessionUser> {
  try {
    return await requireAdmin();
  } catch {
    const target = returnTo ?? "/account/login";
    if (returnTo) {
      redirect(`${target}?next=${encodeURIComponent(returnTo)}`);
    }
    redirect(target);
  }
}
