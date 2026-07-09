import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, fail } from "@/lib/api-response";
import { productCreateSchema } from "@/lib/validation";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = productCreateSchema.parse(body);
    const slug = parsed.slug?.trim() || slugify(parsed.name);

    const existing = await db.product.findFirst({
      where: { OR: [{ slug }, { sku: parsed.sku }] },
      select: { slug: true, sku: true },
    });
    if (existing) {
      return fail(existing.slug === slug ? "SLUG_TAKEN" : "SKU_TAKEN", 409);
    }

    const product = await db.product.create({
      data: {
        name: parsed.name,
        slug,
        sku: parsed.sku,
        description: parsed.description,
        features: JSON.stringify(parsed.features ?? []),
        specs: JSON.stringify(parsed.specs ?? {}),
        price: parsed.price,
        compareAtPrice: parsed.compareAtPrice ?? null,
        stock: parsed.stock,
        lowStockThreshold: parsed.lowStockThreshold,
        categoryId: parsed.categoryId,
        isActive: parsed.isActive,
        isFeatured: parsed.isFeatured,
        isLimited: parsed.isLimited,
        images: {
          create: (parsed.images ?? []).map((img, i) => ({
            url: img.url,
            altText: img.altText ?? parsed.name,
            position: i,
          })),
        },
        variants: {
          create: (parsed.variants ?? []).map((v) => ({
            name: v.name,
            value: v.value,
            priceAdjustment: v.priceAdjustment ?? 0,
            stock: v.stock ?? 0,
          })),
        },
      },
      include: { images: true, variants: true },
    });

    return ok(product, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
