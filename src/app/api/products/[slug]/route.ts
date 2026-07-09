import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, unauthorized, forbidden, notFound } from "@/lib/api-response";
import { requireAdmin } from "@/lib/session";
import { z } from "zod";

export const dynamic = "force-dynamic";

// ── GET /api/products/[slug] ──────────────────────────────────
export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const product = await db.product.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { position: "asc" } },
        variants: { orderBy: { id: "asc" } },
        category: { select: { id: true, name: true, slug: true, description: true } },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true, avatarUrl: true } } },
        },
      },
    });
    if (!product || !product.isActive) return notFound("Product not found");
    return ok({
      ...product,
      features: safeParseArray(product.features),
      specs: safeParseObject(product.specs),
    });
  } catch (e) {
    return handleApiError(e);
  }
}

const updateSchema = z.object({
  name: z.string().min(2).max(140).optional(),
  sku: z.string().min(2).max(80).optional(),
  description: z.string().min(10).optional(),
  features: z.array(z.string()).optional(),
  specs: z.record(z.string()).optional(),
  price: z.number().positive().optional(),
  compareAtPrice: z.number().positive().nullable().optional(),
  stock: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isLimited: z.boolean().optional(),
  categoryId: z.string().min(1).optional(),
});

// ── PUT /api/products/[slug] (admin) ──────────────────────────
export async function PUT(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  try {
    let admin;
    try {
      admin = await requireAdmin();
    } catch (e) {
      if ((e as Error).message === "UNAUTHORIZED") return unauthorized();
      return forbidden();
    }
    const { slug } = await ctx.params;
    const existing = await db.product.findUnique({ where: { slug } });
    if (!existing) return notFound("Product not found");

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return handleApiError(parsed.error);
    const d = parsed.data;

    const updated = await db.product.update({
      where: { id: existing.id },
      data: {
        ...(d.name !== undefined && { name: d.name }),
        ...(d.sku !== undefined && { sku: d.sku }),
        ...(d.description !== undefined && { description: d.description }),
        ...(d.features !== undefined && { features: JSON.stringify(d.features) }),
        ...(d.specs !== undefined && { specs: JSON.stringify(d.specs) }),
        ...(d.price !== undefined && { price: d.price }),
        ...(d.compareAtPrice !== undefined && { compareAtPrice: d.compareAtPrice }),
        ...(d.stock !== undefined && { stock: d.stock }),
        ...(d.lowStockThreshold !== undefined && { lowStockThreshold: d.lowStockThreshold }),
        ...(d.isActive !== undefined && { isActive: d.isActive }),
        ...(d.isFeatured !== undefined && { isFeatured: d.isFeatured }),
        ...(d.isLimited !== undefined && { isLimited: d.isLimited }),
        ...(d.categoryId !== undefined && { categoryId: d.categoryId }),
      },
    });

    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: "PRODUCT_UPDATE",
        entity: "Product",
        entityId: updated.id,
        metadata: JSON.stringify({ slug }),
      },
    });

    return ok(updated);
  } catch (e) {
    return handleApiError(e);
  }
}

// ── DELETE /api/products/[slug] (admin, soft delete) ──────────
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  try {
    let admin;
    try {
      admin = await requireAdmin();
    } catch (e) {
      if ((e as Error).message === "UNAUTHORIZED") return unauthorized();
      return forbidden();
    }
    const { slug } = await ctx.params;
    const existing = await db.product.findUnique({ where: { slug } });
    if (!existing) return notFound("Product not found");

    const updated = await db.product.update({
      where: { id: existing.id },
      data: { isActive: false },
    });

    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: "PRODUCT_DELETE",
        entity: "Product",
        entityId: updated.id,
        metadata: JSON.stringify({ slug }),
      },
    });

    return ok({ id: updated.id, isActive: false });
  } catch (e) {
    return handleApiError(e);
  }
}

// ── helpers ───────────────────────────────────────────────────
function safeParseArray(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function safeParseObject(s: string): Record<string, string> {
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
