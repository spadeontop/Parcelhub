import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, orderScreenshots } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { matchOrderByIdOrTicket } from "@/app/lib/v1/orders";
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
      columns: {
        id: true,
        proofImageUrl: true,
      },
    });

    if (!order) {
      return jsonError("Order not found", 404, "Not Found");
    }

    const screenshot = await db.query.orderScreenshots.findFirst({
      where: eq(orderScreenshots.orderId, order.id),
      columns: {
        imageUrl: true,
      },
    });

    return jsonSuccess({
      orderId: order.id,
      receiptImageUrl: screenshot?.imageUrl ?? null,
      proofImageUrl: order.proofImageUrl ?? null,
    });
  } catch (err: unknown) {
    console.error("[Admin Order Photos Error]:", err);
    return jsonError("Failed to fetch order photos", 500, "Internal Server Error");
  }
}
