import { NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, orderAudits, orders, orderScreenshots } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import {
  computeRefundInfo,
  matchOrderByIdOrTicket,
  ORDER_NON_IMAGE_COLUMNS,
} from "@/app/lib/v1/orders";
import { jsonError, jsonSuccess } from "@/app/lib/response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { id } = await params;
    const lookupId = id?.trim();
    if (!lookupId) {
      return jsonError("Order ID is required", 400);
    }

    const order = await db.query.orders.findFirst({
      where: matchOrderByIdOrTicket(lookupId),
      columns: ORDER_NON_IMAGE_COLUMNS,
    });

    if (!order) {
      return jsonError("Order not found", 404, "Not Found");
    }

    const [customer, screenshotMeta, audits, proofRow] = await Promise.all([
      db.query.customers.findFirst({
        where: eq(customers.id, order.customerId),
        columns: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phoneNumber: true,
          blacklisted: true,
        },
      }),
      db.query.orderScreenshots.findFirst({
        where: eq(orderScreenshots.orderId, order.id),
        columns: {
          id: true,
          isVerified: true,
          checks: true,
          model: true,
          createdAt: true,
        },
      }),
      db
        .select()
        .from(orderAudits)
        .where(eq(orderAudits.orderId, order.id))
        .orderBy(desc(orderAudits.createdAt)),
      db
        .select({ hasProof: orders.proofImageUrl })
        .from(orders)
        .where(eq(orders.id, order.id))
        .limit(1),
    ]);

    const refundInfo = computeRefundInfo(order);

    return jsonSuccess({
      order: {
        ...order,
        timestamp: order.timestamp.toISOString(),
        activatedAt: order.activatedAt ? order.activatedAt.toISOString() : null,
        courierPaidAt: order.courierPaidAt ? order.courierPaidAt.toISOString() : null,
        cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
        refundedAt: order.refundedAt ? order.refundedAt.toISOString() : null,
        claimInitiatedAt: order.claimInitiatedAt ? order.claimInitiatedAt.toISOString() : null,
        claimExpiresAt: order.claimExpiresAt ? order.claimExpiresAt.toISOString() : null,
        refundInitiatedAt: order.refundInitiatedAt ? order.refundInitiatedAt.toISOString() : null,
        refundExpiresAt: order.refundExpiresAt ? order.refundExpiresAt.toISOString() : null,
        isRefundEligible: refundInfo.isRefundEligible,
        computedRefundAmount: refundInfo.refundAmount,
        hasReceiptPhoto: Boolean(screenshotMeta),
        hasProofPhoto: Boolean(proofRow[0]?.hasProof),
      },
      customer: customer ?? null,
      screenshotMeta: screenshotMeta
        ? {
            id: screenshotMeta.id,
            isVerified: screenshotMeta.isVerified,
            checks: screenshotMeta.checks,
            model: screenshotMeta.model,
            createdAt: screenshotMeta.createdAt.toISOString(),
          }
        : null,
      audits: audits.map((a: (typeof audits)[number]) => ({
        id: a.id,
        action: a.action,
        actorId: a.actorId,
        actorRole: a.actorRole,
        fromStatus: a.fromStatus,
        toStatus: a.toStatus,
        cashDelta: a.cashDelta,
        metadata: a.metadata,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (err: unknown) {
    console.error("[Admin Order Detail Error]:", err);
    return jsonError("Failed to fetch order details", 500, "Internal Server Error");
  }
}
