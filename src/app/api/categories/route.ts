import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleApiError, zodError, unauthorized, forbidden } from "@/lib/api-response";
import { requireAdmin } from "@/lib/session";
import { z } from "zod";

export const dynamic = "force-dynamic";

// ── GET /api/categories ───────────────────────────────────────
export async function GET() {
  try {
    const categories = await db.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });
    return ok(categories);
  } catch (e) {
    return handleApiError(e);
  }
}

const createSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80).optional(),
  description: z.string().max(400).optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  parentId: z.string().optional(),
});

// ── POST /api/categories (admin) ──────────────────────────────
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
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return zodError(parsed.error);
    const d = parsed.data;

    const slug = d.slug || slugify(d.name);
    const existing = await db.category.findUnique({ where: { slug } });
    if (existing) return zodError(fakeError("slug", "Slug already in use"));

    const cat = await db.category.create({
      data: {
        name: d.name,
        slug,
        description: d.description,
        imageUrl: d.imageUrl || null,
        parentId: d.parentId || null,
      },
    });

    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: "CATEGORY_CREATE",
        entity: "Category",
        entityId: cat.id,
        metadata: JSON.stringify({ slug }),
      },
    });

    return ok(cat, 201);
  } catch (e) {
    return handleApiError(e);
  }
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function fakeError(path: string, message: string) {
  return {
    issues: [{ code: "custom" as const, path: [path], message }],
  } as unknown as import("zod").ZodError;
}
