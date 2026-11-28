import { NextRequest } from "next/server";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderAudits, orders, staff } from "@/db/schema";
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
    const fromParam = searchParams.get("from")?.trim();
    const toParam = searchParams.get("to")?.trim();
    const staffIdParam = searchParams.get("staffId")?.trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "30", 10) || 30));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (fromParam) {
      const d = new Date(fromParam);
      if (!isNaN(d.getTime())) conditions.push(gte(orderAudits.createdAt, d));
    }
    if (toParam) {
      const d = new Date(toParam);
      if (!isNaN(d.getTime())) conditions.push(lte(orderAudits.createdAt, d));
    }
    if (staffIdParam && staffIdParam !== "ALL") {
      conditions.push(eq(orderAudits.actorId, staffIdParam));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [allFilteredAudits, pagedRows, countRows, staffRows] = await Promise.all([
      db
        .select({
          action: orderAudits.action,
          actorId: orderAudits.actorId,
          actorRole: orderAudits.actorRole,
          cashDelta: orderAudits.cashDelta,
        })
        .from(orderAudits)
        .where(whereClause),
      db
        .select({
          id: orderAudits.id,
          orderId: orderAudits.orderId,
          ticketCode: orders.ticketCode,
          trackingId: orders.trackingId,
          action: orderAudits.action,
          actorId: orderAudits.actorId,
          actorRole: orderAudits.actorRole,
          fromStatus: orderAudits.fromStatus,
          toStatus: orderAudits.toStatus,
          cashDelta: orderAudits.cashDelta,
          metadata: orderAudits.metadata,
          createdAt: orderAudits.createdAt,
        })
        .from(orderAudits)
        .leftJoin(orders, eq(orderAudits.orderId, orders.id))
        .where(whereClause)
        .orderBy(desc(orderAudits.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(orderAudits)
        .where(whereClause),
      db
        .select({
          id: staff.id,
          username: staff.username,
          firstName: staff.firstName,
          lastName: staff.lastName,
        })
        .from(staff),
    ]);

    const staffMap = new Map<string, { name: string; username: string }>(
      staffRows.map((s: (typeof staffRows)[number]) => [
        s.id,
        { name: `${s.firstName} ${s.lastName}`.trim(), username: s.username },
      ])
    );

    let totalCollected = 0;
    let totalCourierPaid = 0;
    let totalRefunded = 0;
    const perStaff = new Map<
      string,
      { staffId: string; name: string; username: string; collected: number; courierPaid: number; refunded: number; net: number; events: number }
    >();

    for (const row of allFilteredAudits) {
      const delta = Number(row.cashDelta) || 0;
      if (row.action === "ACTIVATED") totalCollected += Math.max(0, delta);
      if (row.action === "COURIER_PAID") totalCourierPaid += Math.abs(delta);
      if (row.action === "REFUNDED") totalRefunded += Math.abs(delta);

      if (row.actorRole === "STAFF") {
        const info = staffMap.get(row.actorId) || { name: "Staff", username: row.actorId };
        const bucket = perStaff.get(row.actorId) ?? {
          staffId: row.actorId,
          name: info.name,
          username: info.username,
          collected: 0,
          courierPaid: 0,
          refunded: 0,
          net: 0,
          events: 0,
        };
        if (row.action === "ACTIVATED") bucket.collected += Math.max(0, delta);
        if (row.action === "COURIER_PAID") bucket.courierPaid += Math.abs(delta);
        if (row.action === "REFUNDED") bucket.refunded += Math.abs(delta);
        bucket.net += delta;
        bucket.events += 1;
        perStaff.set(row.actorId, bucket);
      }
    }

    const total = Number(countRows[0]?.count ?? 0);

    return jsonSuccess({
      summary: {
        totalCollected,
        totalCourierPaid,
        totalRefunded,
        netDrawer: totalCollected - totalCourierPaid - totalRefunded,
      },
      staffBreakdown: Array.from(perStaff.values()).sort((a, b) => b.net - a.net),
      ledger: pagedRows.map((r: (typeof pagedRows)[number]) => ({
        id: r.id,
        orderId: r.orderId,
        ticketCode: r.ticketCode,
        trackingId: r.trackingId,
        action: r.action,
        actorId: r.actorId,
        actorRole: r.actorRole,
        actorName:
          r.actorRole === "STAFF"
            ? staffMap.get(r.actorId)?.name || "Staff"
            : r.actorRole === "SYSTEM"
              ? "System"
              : r.actorRole === "ADMIN"
                ? "Admin"
                : "Customer",
        fromStatus: r.fromStatus,
        toStatus: r.toStatus,
        cashDelta: r.cashDelta,
        createdAt: r.createdAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err: unknown) {
    console.error("[Admin Reconciliation Error]:", err);
    return jsonError("Failed to fetch reconciliation ledger", 500, "Internal Server Error");
  }
}
