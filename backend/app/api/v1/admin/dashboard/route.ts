import { NextRequest } from "next/server";
import { desc, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  adminActionLogs,
  admins,
  customers,
  orderAudits,
  orders,
  staff,
} from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type { OrderStatus } from "@/app/types/v1/api";

const ALL_STATUSES: OrderStatus[] = [
  "PENDING_INITIALIZATION",
  "PAYMENT_REQUIRED",
  "AWAITING_PARCEL",
  "READY_TO_CLAIM",
  "CLAIMED",
  "CANCELLED",
  "REFUNDED",
];

function formatDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(todayStart);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const dayKeys: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(sevenDaysAgo.getDate() + i);
      dayKeys.push(formatDayKey(d));
    }

    const [
      statusRows,
      recentOrders,
      recentAudits,
      recentAdminLogs,
      staffRows,
      customerRows,
      adminRows,
    ] = await Promise.all([
      db
        .select({
          status: orders.status,
          count: sql<number>`count(*)::int`,
        })
        .from(orders)
        .groupBy(orders.status),
      db
        .select({
          id: orders.id,
          status: orders.status,
          price: orders.price,
          timestamp: orders.timestamp,
          activatedAt: orders.activatedAt,
        })
        .from(orders)
        .where(gte(orders.timestamp, sevenDaysAgo)),
      db
        .select({
          id: orderAudits.id,
          orderId: orderAudits.orderId,
          action: orderAudits.action,
          actorId: orderAudits.actorId,
          actorRole: orderAudits.actorRole,
          fromStatus: orderAudits.fromStatus,
          toStatus: orderAudits.toStatus,
          cashDelta: orderAudits.cashDelta,
          createdAt: orderAudits.createdAt,
        })
        .from(orderAudits)
        .where(gte(orderAudits.createdAt, sevenDaysAgo))
        .orderBy(desc(orderAudits.createdAt)),
      db
        .select({
          id: adminActionLogs.id,
          adminId: adminActionLogs.adminId,
          action: adminActionLogs.action,
          targetType: adminActionLogs.targetType,
          targetId: adminActionLogs.targetId,
          details: adminActionLogs.details,
          createdAt: adminActionLogs.createdAt,
        })
        .from(adminActionLogs)
        .orderBy(desc(adminActionLogs.createdAt))
        .limit(10),
      db
        .select({
          id: staff.id,
          firstName: staff.firstName,
          lastName: staff.lastName,
          isActive: staff.isActive,
        })
        .from(staff),
      db
        .select({
          id: customers.id,
          blacklisted: customers.blacklisted,
        })
        .from(customers),
      db
        .select({
          id: admins.id,
          firstName: admins.firstName,
          lastName: admins.lastName,
        })
        .from(admins),
    ]);

    const statusCounts: Record<OrderStatus, number> = {
      PENDING_INITIALIZATION: 0,
      PAYMENT_REQUIRED: 0,
      AWAITING_PARCEL: 0,
      READY_TO_CLAIM: 0,
      CLAIMED: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };
    for (const row of statusRows) {
      if (ALL_STATUSES.includes(row.status as OrderStatus)) {
        statusCounts[row.status as OrderStatus] = Number(row.count) || 0;
      }
    }

    // Build 7-day daily series
    const netCashByDay = new Map<string, number>(dayKeys.map((k) => [k, 0]));
    const grossVolumeByDay = new Map<string, number>(dayKeys.map((k) => [k, 0]));
    const inHubByDay = new Map<string, number>(dayKeys.map((k) => [k, 0]));
    const claimedByDay = new Map<string, number>(dayKeys.map((k) => [k, 0]));

    for (const a of recentAudits) {
      const k = formatDayKey(new Date(a.createdAt));
      if (netCashByDay.has(k)) {
        netCashByDay.set(k, (netCashByDay.get(k) ?? 0) + (a.cashDelta ?? 0));
      }
      if (a.action === "CLAIMED" && claimedByDay.has(k)) {
        claimedByDay.set(k, (claimedByDay.get(k) ?? 0) + 1);
      }
    }

    for (const o of recentOrders) {
      const k = formatDayKey(new Date(o.timestamp));
      if (grossVolumeByDay.has(k) && o.status !== "PENDING_INITIALIZATION" && o.status !== "CANCELLED") {
        grossVolumeByDay.set(k, (grossVolumeByDay.get(k) ?? 0) + (o.price ?? 0));
      }
      if (inHubByDay.has(k) && (o.status === "AWAITING_PARCEL" || o.status === "READY_TO_CLAIM")) {
        inHubByDay.set(k, (inHubByDay.get(k) ?? 0) + 1);
      }
    }

    const todayKey = dayKeys[dayKeys.length - 1];
    const parcelsInHubTotal = statusCounts.AWAITING_PARCEL + statusCounts.READY_TO_CLAIM;
    const claimedTotal = statusCounts.CLAIMED;

    const staffNameMap = new Map<string, string>(
      staffRows.map((s: (typeof staffRows)[number]) => [s.id, `${s.firstName} ${s.lastName}`.trim()])
    );
    const adminNameMap = new Map<string, string>(
      adminRows.map((a: (typeof adminRows)[number]) => [a.id, `${a.firstName} ${a.lastName}`.trim()])
    );

    const recentActivity = [
      ...recentAudits.slice(0, 12).map((a: (typeof recentAudits)[number]) => ({
        id: a.id,
        kind: "ORDER_AUDIT" as const,
        action: a.action,
        actorName:
          a.actorRole === "STAFF"
            ? staffNameMap.get(a.actorId) || "Staff"
            : a.actorRole === "ADMIN"
              ? adminNameMap.get(a.actorId) || "Admin"
              : a.actorRole === "SYSTEM"
                ? "System"
                : "Customer",
        actorRole: a.actorRole,
        orderId: a.orderId,
        cashDelta: a.cashDelta,
        createdAt: a.createdAt.toISOString(),
      })),
      ...recentAdminLogs.map((l: (typeof recentAdminLogs)[number]) => ({
        id: l.id,
        kind: "ADMIN_ACTION" as const,
        action: l.action,
        actorName: (l.adminId && adminNameMap.get(l.adminId)) || "Admin",
        actorRole: "ADMIN" as const,
        targetType: l.targetType,
        targetId: l.targetId,
        createdAt: l.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 12);

    return jsonSuccess({
      kpis: {
        todayNetCash: {
          value: netCashByDay.get(todayKey) ?? 0,
          series: dayKeys.map((k) => netCashByDay.get(k) ?? 0),
        },
        grossOrderVolume: {
          value: grossVolumeByDay.get(todayKey) ?? 0,
          series: dayKeys.map((k) => grossVolumeByDay.get(k) ?? 0),
        },
        parcelsInHub: {
          value: parcelsInHubTotal,
          series: dayKeys.map((k, idx) =>
            idx === dayKeys.length - 1 ? parcelsInHubTotal : inHubByDay.get(k) ?? 0
          ),
        },
        parcelsClaimed: {
          value: claimedTotal,
          series: dayKeys.map((k) => claimedByDay.get(k) ?? 0),
        },
        labels: dayKeys,
      },
      statusCounts,
      totalOrders: Object.values(statusCounts).reduce((a, b) => a + b, 0),
      directorySummary: {
        totalStaff: staffRows.length,
        activeStaff: staffRows.filter((s: (typeof staffRows)[number]) => s.isActive).length,
        totalCustomers: customerRows.length,
        restrictedCustomers: customerRows.filter((c: (typeof customerRows)[number]) => c.blacklisted).length,
      },
      recentActivity,
    });
  } catch (err: unknown) {
    console.error("[Admin Dashboard Error]:", err);
    return jsonError("Failed to load dashboard metrics", 500, "Internal Server Error");
  }
}
