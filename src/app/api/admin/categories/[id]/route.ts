import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, notFound, fail } from "@/lib/api-response";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  imageUrl: z.string().url().optional().or(z.literal("")).nullable().optional(),
  parentId: z.string().optional().nullable(),
});

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) return notFound("Category not found");

    if (parsed.slug && parsed.slug !== existing.slug) {
      const clash = await db.category.findUnique({ where: { slug: parsed.slug } });
      if (clash) return fail("SLUG_TAKEN", 409);
    }
    if (parsed.parentId && parsed.parentId === id) {
      return fail("A category cannot be its own parent", 400);
    }

    const updated = await db.category.update({
      where: { id },
      data: {
        ...(parsed.name ? { name: parsed.name } : {}),
        ...(parsed.slug ? { slug: parsed.slug } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.imageUrl !== undefined ? { imageUrl: parsed.imageUrl || null } : {}),
        ...(parsed.parentId !== undefined ? { parentId: parsed.parentId || null } : {}),
      },
    });
    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) return notFound("Category not found");

    const productCount = await db.product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return fail(`Cannot delete: ${productCount} product(s) still assigned. Reassign first.`, 409);
    }
    await db.category.delete({ where: { id } });
    return ok({ id });
  } catch (e) {
    return handleApiError(e);
  }
}
