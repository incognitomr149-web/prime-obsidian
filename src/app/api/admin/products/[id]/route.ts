import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, notFound, fail } from "@/lib/api-response";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).max(140).optional(),
  slug: z.string().min(2).max(160).optional(),
  sku: z.string().min(2).max(80).optional(),
  description: z.string().min(10).optional(),
  features: z.array(z.string()).optional(),
  specs: z.record(z.string()).optional(),
  price: z.number().positive().optional(),
  compareAtPrice: z.number().positive().nullable().optional(),
  stock: z.number().int().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  categoryId: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isLimited: z.boolean().optional(),
  images: z
    .array(z.object({ url: z.string().url(), altText: z.string().optional() }))
    .optional(),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string(),
        value: z.string(),
        priceAdjustment: z.number().default(0),
        stock: z.number().int().min(0).default(0),
      }),
    )
    .optional(),
});

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const product = await db.product.findUnique({
      where: { id },
      include: { images: { orderBy: { position: "asc" } }, variants: true, category: true },
    });
    if (!product) return notFound("Product not found");
    return ok({
      ...product,
      features: product.features ? JSON.parse(product.features) : [],
      specs: product.specs ? JSON.parse(product.specs) : {},
    });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const body = await req.json();
    const parsed = updateSchema.parse(body);

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) return notFound("Product not found");

    if (parsed.slug && parsed.slug !== existing.slug) {
      const clash = await db.product.findUnique({ where: { slug: parsed.slug } });
      if (clash) return fail("SLUG_TAKEN", 409);
    }
    if (parsed.sku && parsed.sku !== existing.sku) {
      const clash = await db.product.findUnique({ where: { sku: parsed.sku } });
      if (clash) return fail("SKU_TAKEN", 409);
    }

    const { images, variants, ...rest } = parsed;
    const data: any = { ...rest };
    if (rest.features) data.features = JSON.stringify(rest.features);
    if (rest.specs) data.specs = JSON.stringify(rest.specs);

    const updated = await db.product.update({
      where: { id },
      data,
    });

    if (images) {
      await db.productImage.deleteMany({ where: { productId: id } });
      if (images.length > 0) {
        await db.productImage.createMany({
          data: images.map((img, i) => ({
            productId: id,
            url: img.url,
            altText: img.altText ?? updated.name,
            position: i,
          })),
        });
      }
    }

    if (variants) {
      const incomingIds = new Set(variants.map((v) => v.id).filter(Boolean) as string[]);
      await db.productVariant.deleteMany({
        where: { productId: id, id: { notIn: [...incomingIds] } },
      });
      for (const v of variants) {
        if (v.id) {
          await db.productVariant.update({
            where: { id: v.id },
            data: { name: v.name, value: v.value, priceAdjustment: v.priceAdjustment, stock: v.stock },
          });
        } else {
          await db.productVariant.create({
            data: {
              productId: id,
              name: v.name,
              value: v.value,
              priceAdjustment: v.priceAdjustment,
              stock: v.stock,
            },
          });
        }
      }
    }

    return ok({ id: updated.id });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await ctx.params;
    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) return notFound("Product not found");
    await db.product.delete({ where: { id } });
    return ok({ id });
  } catch (e) {
    return handleApiError(e);
  }
}
