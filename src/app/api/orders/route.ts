import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ok, handleApiError } from "@/lib/api-response";

/**
 * GET /api/orders — list current user's orders with items (snapshot).
 */
export async function GET() {
  try {
    const user = await requireUser();
    const orders = await db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          select: {
            id: true,
            productName: true,
            productImage: true,
            variantName: true,
            unitPrice: true,
            quantity: true,
            lineTotal: true,
          },
        },
      },
    });
    return ok(orders);
  } catch (e) {
    return handleApiError(e);
  }
}
