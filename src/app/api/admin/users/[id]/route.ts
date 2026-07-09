import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, notFound, fail } from "@/lib/api-response";
import { z } from "zod";

const updateSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN"]),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);

    if (id === admin.id) {
      return fail("Cannot change your own role", 400);
    }

    const target = await db.user.findUnique({ where: { id } });
    if (!target) return notFound("User not found");

    const updated = await db.user.update({
      where: { id },
      data: { role: parsed.role },
      select: { id: true, name: true, email: true, role: true },
    });

    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}
