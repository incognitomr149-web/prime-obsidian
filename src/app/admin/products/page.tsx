import { ensureAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";
import { ProductsManager } from "@/components/admin/products-manager";

export const dynamic = "force-dynamic";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured: boolean;
  isLimited: boolean;
  rating: number;
  reviewCount: number;
  category: { id: string; name: string };
  images: { url: string; altText: string | null }[];
};

export type AdminCategoryOption = { id: string; name: string; slug: string };

export default async function AdminProductsPage() {
  await ensureAdmin();

  const [products, categories] = await Promise.all([
    db.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { position: "asc" }, take: 1 },
      },
    }),
    db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } }),
  ]);

  const rows: AdminProductRow[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    stock: p.stock,
    lowStockThreshold: p.lowStockThreshold,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    isLimited: p.isLimited,
    rating: p.rating,
    reviewCount: p.reviewCount,
    category: p.category,
    images: p.images.map((i) => ({ url: i.url, altText: i.altText })),
  }));

  return (
    <AdminShell>
      <ProductsManager rows={rows} categories={categories} />
    </AdminShell>
  );
}
