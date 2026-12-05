import { NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import type { OrderStatus } from "@/app/types/v1/api";

export const ACTIVE_BLOCKING_STATUSES: OrderStatus[] = [
  "AWAITING_PARCEL",
  "READY_TO_CLAIM",
];

export const AUTO_CANCEL_DRAFT_STATUSES: OrderStatus[] = [
  "PENDING_INITIALIZATION",
  "PAYMENT_REQUIRED",
];

export interface BlockingOrderCounts {
  activeOrders: number;
  pendingRefunds: number;
}

export async function getCustomerBlockingOrderCounts(
  customerId: string,
  executor: typeof db = db
): Promise<BlockingOrderCounts> {
  const [activeRows, pendingRefundRows] = await Promise.all([
    executor
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.customerId, customerId),
          inArray(orders.status, ACTIVE_BLOCKING_STATUSES)
        )
      ),
    executor
      .select({ count: sql<number>`count(*)::int` })
      .from(orders)
      .where(
        and(
          eq(orders.customerId, customerId),
          eq(orders.status, "CANCELLED"),
          eq(orders.isRefunded, false),
          sql`${orders.activatedAt} IS NOT NULL`,
          sql`${orders.amountReceived} > 0`,
          eq(orders.courierPaid, false)
        )
      ),
  ]);

  return {
    activeOrders: Number(activeRows[0]?.count ?? 0),
    pendingRefunds: Number(pendingRefundRows[0]?.count ?? 0),
  };
}

export function activeOrdersBlockedResponse(counts: BlockingOrderCounts) {
  return NextResponse.json(
    {
      error: "ActiveOrdersExist",
      message:
        "You cannot delete your account while you have active parcels or pending cash refunds.",
      blockingCounts: {
        activeOrders: counts.activeOrders,
        pendingRefunds: counts.pendingRefunds,
      },
    },
    { status: 409 }
  );
}
