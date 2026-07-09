import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, zodError, unauthorized, forbidden, notFound } from "@/lib/api-response";
import { requireAdmin } from "@/lib/session";
import { productCreateSchema } from "@/lib/validation";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// ── GET /api/products ─────────────────────────────────────────
// Filters: ?category=, ?filter=featured|limited, ?q=, ?sort=price-asc|price-desc|rating|newest
//         ?min=, ?max=, ?page=, ?limit=
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const sp = url.searchParams;

    const category = sp.get("category")?.trim() || undefined;
    const filter = sp.get("filter")?.trim() || undefined;
    const q = sp.get("q")?.trim() || undefined;
    const sort = sp.get("sort")?.trim() || "newest";
    const min = sp.get("min") ? Number(sp.get("min")) : undefined;
    const max = sp.get("max") ? Number(sp.get("max")) : undefined;
    const page = Math.max(1, Number(sp.get("page") || "1"));
    const limit = Math.min(48, Math.max(1, Number(sp.get("limit") || "24")));

    const where: Prisma.ProductWhereInput = { isActive: true };
    if (category) {
      where.category = { slug: category };
    }
    if (filter === "featured") where.isFeatured = true;
    if (filter === "limited") where.isLimited = true;
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { description: { contains: q } },
        { sku: { contains: q } },
      ];
    }
    if (typeof min === "number" && !Number.isNaN(min)) where.price = { ...(where.price as object), gte: min };
    if (typeof max === "number" && !Number.isNaN(max))
      where.price = { ...(where.price as object), lte: max };

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === "price-asc"
        ? { price: "asc" }
        : sort === "price-desc"
          ? { price: "desc" }
          : sort === "rating"
            ? { rating: "desc" }
            : { createdAt: "desc" }; // newest

    const [items, total] = await Promise.all([
      db.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          images: { take: 1, orderBy: { position: "asc" } },
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      db.product.count({ where }),
    ]);

    return ok({
      items: items.map((p) => ({
        ...p,
        features: safeParseArray(p.features),
        specs: safeParseObject(p.specs),
        image: p.images[0]?.url ?? null,
      })),
      total,
      page,
      limit,
    });
  } catch (e) {
    return handleApiError(e);
  }
}

// ── POST /api/products (admin only) ───────────────────────────
export async function POST(req: NextRequest) {
  try {
    let admin;
    try {
      admin = await requireAdmin();
    } catch (e) {
      if ((e as Error).message === "UNAUTHORIZED") return unauthorized();
      return forbidden();
    }

    const body = await req.json();
    const parsed = productCreateSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const d = parsed.data;

    const slug = d.slug || slugify(d.name);
    // Ensure unique slug
    const existing = await db.product.findUnique({ where: { slug } });
    if (existing) return zodError(fakeError("slug", "Slug already in use"));

    const product = await db.product.create({
      data: {
        name: d.name,
        slug,
        sku: d.sku,
        description: d.description,
        features: JSON.stringify(d.features),
        specs: JSON.stringify(d.specs),
        price: d.price,
        compareAtPrice: d.compareAtPrice ?? null,
        stock: d.stock,
        lowStockThreshold: d.lowStockThreshold,
        isActive: d.isActive,
        isFeatured: d.isFeatured,
        isLimited: d.isLimited,
        categoryId: d.categoryId,
        images: d.images?.length
          ? { create: d.images.map((img, i) => ({ url: img.url, altText: img.altText, position: i })) }
          : undefined,
        variants: d.variants?.length
          ? { create: d.variants.map((v) => ({ name: v.name, value: v.value, priceAdjustment: v.priceAdjustment, stock: v.stock })) }
          : undefined,
      },
      include: { images: true, variants: true, category: true },
    });

    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: "PRODUCT_CREATE",
        entity: "Product",
        entityId: product.id,
        metadata: JSON.stringify({ slug }),
      },
    });

    return ok(product, 201);
  } catch (e) {
    return handleApiError(e);
  }
}

// ── helpers ───────────────────────────────────────────────────
function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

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

function fakeError(path: string, message: string) {
  return {
    issues: [
      {
        code: "custom" as const,
        path: [path],
        message,
      },
    ],
  } as unknown as import("zod").ZodError;
}
