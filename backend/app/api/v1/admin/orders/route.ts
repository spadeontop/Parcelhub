import { NextRequest } from "next/server";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { computeRefundInfo } from "@/app/lib/v1/orders";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type { OrderStatus } from "@/app/types/v1/api";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const statusParam = searchParams.get("status")?.trim() || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10) || 25));
    const offset = (page - 1) * limit;

    const conditions = [];

    if (statusParam && statusParam !== "ALL") {
      const statuses = statusParam.split(",").map((s) => s.trim()).filter(Boolean) as OrderStatus[];
      if (statuses.length === 1) {
        conditions.push(eq(orders.status, statuses[0]));
      } else if (statuses.length > 1) {
        conditions.push(inArray(orders.status, statuses));
      }
    }

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(orders.ticketCode, pattern),
          ilike(orders.trackingId, pattern),
          ilike(orders.productName, pattern),
          ilike(orders.recipientName, pattern),
          ilike(customers.firstName, pattern),
          ilike(customers.lastName, pattern),
          ilike(customers.email, pattern)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: orders.id,
          ticketCode: orders.ticketCode,
          trackingId: orders.trackingId,
          productName: orders.productName,
          recipientName: orders.recipientName,
          price: orders.price,
          amountReceived: orders.amountReceived,
          change: orders.change,
          status: orders.status,
          courierPaid: orders.courierPaid,
          isRefunded: orders.isRefunded,
          refundAmount: orders.refundAmount,
          activatedAt: orders.activatedAt,
          timestamp: orders.timestamp,
          customerId: orders.customerId,
          customerFirstName: customers.firstName,
          customerLastName: customers.lastName,
          customerEmail: customers.email,
        })
        .from(orders)
        .leftJoin(customers, eq(orders.customerId, customers.id))
        .where(whereClause)
        .orderBy(desc(orders.timestamp))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
        .leftJoin(customers, eq(orders.customerId, customers.id))
        .where(whereClause),
    ]);

    const total = Number(countRows[0]?.count ?? 0);

    return jsonSuccess({
      orders: rows.map((r: (typeof rows)[number]) => {
        const refundInfo = computeRefundInfo(r);
        return {
          id: r.id,
          ticketCode: r.ticketCode,
          trackingId: r.trackingId,
          productName: r.productName,
          recipientName: r.recipientName,
          price: r.price,
          amountReceived: r.amountReceived,
          change: r.change,
          status: r.status,
          courierPaid: r.courierPaid,
          isRefunded: r.isRefunded,
          refundAmount: r.refundAmount ?? refundInfo.refundAmount,
          isRefundEligible: refundInfo.isRefundEligible,
          timestamp: r.timestamp.toISOString(),
          customer: {
            id: r.customerId,
            name: `${r.customerFirstName ?? ""} ${r.customerLastName ?? ""}`.trim() || "Customer",
            email: r.customerEmail ?? "",
          },
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err: unknown) {
    console.error("[Admin Orders List Error]:", err);
    return jsonError("Failed to fetch orders", 500, "Internal Server Error");
  }
}
