import { ensureAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { CategoriesManager } from "@/components/admin/categories-manager";

export const dynamic = "force-dynamic";

export type AdminCategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  productsCount: number;
  createdAt: string;
};

export default async function AdminCategoriesPage() {
  await ensureAdmin();

  const categories = await db.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  const rows: AdminCategoryRow[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageUrl: c.imageUrl,
    parentId: c.parentId,
    productsCount: c._count.products,
    createdAt: c.createdAt.toISOString(),
  }));

  return (
    <AdminShell>
      <CategoriesManager rows={rows} />
    </AdminShell>
  );
}
