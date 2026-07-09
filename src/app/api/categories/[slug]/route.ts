import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, notFound } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// ── GET /api/categories/[slug] ────────────────────────────────
// Returns the category with its active products (paginated 24).
export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await ctx.params;
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
    const limit = Math.min(48, Math.max(1, Number(url.searchParams.get("limit") || "24")));

    const category = await db.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            images: { take: 1, orderBy: { position: "asc" } },
          },
        },
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });
    if (!category) return notFound("Category not found");

    return ok({
      ...category,
      products: category.products.map((p) => ({
        ...p,
        features: safeParseArray(p.features),
        specs: safeParseObject(p.specs),
        image: p.images[0]?.url ?? null,
      })),
      total: category._count.products,
      page,
      limit,
    });
  } catch (e) {
    return handleApiError(e);
  }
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
