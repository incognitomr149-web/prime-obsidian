import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { handleApiError, ok } from "@/lib/api-response";

function periodToDays(period: string): number {
  if (period === "7d") return 7;
  if (period === "90d") return 90;
  return 30;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const period = req.nextUrl.searchParams.get("period") ?? "30d";
    const days = periodToDays(period);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const prevSince = new Date(Date.now() - 2 * days * 24 * 60 * 60 * 1000);

    const paidOrdersAll = await db.order.findMany({
      where: { paymentStatus: "PAID" },
      select: { total: true, createdAt: true },
    });
    const totalRevenue = paidOrdersAll.reduce((s, o) => s + o.total, 0);
    const totalOrders = await db.order.count();
    const totalUsers = await db.user.count();
    const totalProducts = await db.product.count();

    const paidInPeriod = paidOrdersAll.filter((o) => o.createdAt >= since);
    const revenuePeriod = paidInPeriod.reduce((s, o) => s + o.total, 0);
    const aov = paidInPeriod.length ? revenuePeriod / paidInPeriod.length : 0;

    const paidPrev = paidOrdersAll.filter((o) => o.createdAt >= prevSince && o.createdAt < since);
    const revenuePrev = paidPrev.reduce((s, o) => s + o.total, 0);
    const ordersPrev = await db.order.count({ where: { createdAt: { gte: prevSince, lt: since } } });

    const revenueDelta = revenuePrev > 0 ? ((revenuePeriod - revenuePrev) / revenuePrev) * 100 : null;
    const ordersDelta = ordersPrev > 0 ? ((paidInPeriod.length - ordersPrev) / ordersPrev) * 100 : null;

    const lowStockCount = await db.product.count({
      where: { isActive: true, stock: { lte: db.product.fields.lowStockThreshold } },
    });

    const lowStock = await db.product.findMany({
      where: { isActive: true, stock: { lte: db.product.fields.lowStockThreshold } },
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        stock: true,
        lowStockThreshold: true,
        images: { take: 1, orderBy: { position: "asc" } },
      },
      orderBy: { stock: "asc" },
      take: 10,
    });

    const revenueRaw = await db.order.findMany({
      where: { paymentStatus: "PAID", createdAt: { gte: since } },
      select: { total: true, createdAt: true },
    });
    const dayBuckets: { date: string; revenue: number; orders: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      dayBuckets.push({ date: key, revenue: 0, orders: 0 });
    }
    const bucketMap = new Map(dayBuckets.map((b) => [b.date, b]));
    for (const o of revenueRaw) {
      const key = o.createdAt.toISOString().slice(0, 10);
      const b = bucketMap.get(key);
      if (b) {
        b.revenue += o.total;
        b.orders += 1;
      }
    }

    const statusGroups = await db.order.groupBy({ by: ["status"], _count: true });
    const ordersByStatus = statusGroups.map((g) => ({ status: g.status, count: g._count }));

    const topItems = await db.orderItem.findMany({
      where: { order: { paymentStatus: "PAID", createdAt: { gte: since } } },
      select: { productId: true, productName: true, lineTotal: true, quantity: true },
      take: 2000,
    });
    const topMap = new Map<string, { name: string; revenue: number; units: number }>();
    for (const it of topItems) {
      const cur = topMap.get(it.productId) ?? { name: it.productName, revenue: 0, units: 0 };
      cur.revenue += it.lineTotal;
      cur.units += it.quantity;
      topMap.set(it.productId, cur);
    }
    const topProducts = [...topMap.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const recentOrders = await db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        user: { select: { name: true, email: true } },
        _count: { select: { items: true } },
      },
    });

    return ok({
      period,
      kpis: {
        totalRevenue,
        totalOrders,
        aov,
        totalUsers,
        totalProducts,
        lowStockCount,
        revenuePeriod,
        revenueDelta,
        ordersDelta,
      },
      revenueSeries: dayBuckets.map((b) => ({
        date: b.date,
        label: new Date(b.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        revenue: Math.round(b.revenue),
        orders: b.orders,
      })),
      ordersByStatus,
      topProducts: topProducts.map((p) => ({ ...p, revenue: Math.round(p.revenue) })),
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customer: o.user?.name || o.user?.email || "—",
        total: o.total,
        status: o.status,
        paymentStatus: o.paymentStatus,
        itemsCount: o._count.items,
        createdAt: o.createdAt.toISOString(),
      })),
      lowStock: lowStock.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        stock: p.stock,
        threshold: p.lowStockThreshold,
        image: p.images[0]?.url ?? null,
      })),
    });
  } catch (e) {
    return handleApiError(e);
  }
}
