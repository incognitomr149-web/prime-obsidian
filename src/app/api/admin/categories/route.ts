import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok, fail } from "@/lib/api-response";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url().optional().or(z.literal("")).optional(),
  parentId: z.string().optional().nullable(),
});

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
    const parsed = createSchema.parse(body);
    const slug = parsed.slug?.trim() || slugify(parsed.name);

    const clash = await db.category.findUnique({ where: { slug } });
    if (clash) return fail("SLUG_TAKEN", 409);

    const category = await db.category.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description ?? null,
        imageUrl: parsed.imageUrl || null,
        parentId: parsed.parentId || null,
      },
    });
    return ok(category, 201);
  } catch (e) {
    return handleApiError(e);
  }
}
