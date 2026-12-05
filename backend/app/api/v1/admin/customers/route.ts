import { NextRequest } from "next/server";
import { and, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { jsonError, jsonSuccess } from "@/app/lib/response";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status")?.trim().toLowerCase() || "all";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10) || 25));
    const offset = (page - 1) * limit;

    const conditions: Array<SQL | undefined> = [isNull(customers.deletedAt)];
    if (status === "restricted" || status === "blacklisted") {
      conditions.push(eq(customers.blacklisted, true));
    } else if (status === "active") {
      conditions.push(eq(customers.blacklisted, false));
    }

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(customers.firstName, pattern),
          ilike(customers.lastName, pattern),
          ilike(customers.email, pattern),
          ilike(customers.phoneNumber, pattern)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRows, orderCounts] = await Promise.all([
      db
        .select({
          id: customers.id,
          email: customers.email,
          firstName: customers.firstName,
          lastName: customers.lastName,
          middleInitial: customers.middleInitial,
          phoneNumber: customers.phoneNumber,
          emailVerified: customers.emailVerified,
          blacklisted: customers.blacklisted,
          blacklistReason: customers.blacklistReason,
          createdAt: customers.createdAt,
        })
        .from(customers)
        .where(whereClause)
        .orderBy(desc(customers.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(customers)
        .where(whereClause),
      db
        .select({
          customerId: orders.customerId,
          totalOrders: sql<number>`count(*)::int`,
        })
        .from(orders)
        .groupBy(orders.customerId),
    ]);

    const orderCountMap = new Map<string, number>(
      orderCounts.map((o: (typeof orderCounts)[number]) => [o.customerId, Number(o.totalOrders) || 0])
    );
    const total = Number(countRows[0]?.count ?? 0);

    return jsonSuccess({
      customers: rows.map((c: (typeof rows)[number]) => ({
        ...c,
        totalOrders: orderCountMap.get(c.id) ?? 0,
        createdAt: c.createdAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err: unknown) {
    console.error("[Admin Customers List Error]:", err);
    return jsonError("Failed to fetch customers", 500, "Internal Server Error");
  }
}
