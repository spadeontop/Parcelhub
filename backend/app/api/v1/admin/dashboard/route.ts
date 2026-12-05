import { NextRequest } from "next/server";
import { desc, gte, isNull, sql } from "drizzle-orm";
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

type DashboardRange = "24h" | "7d" | "8w" | "6m";

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function parseRange(raw: string | null): DashboardRange {
  if (raw === "24h" || raw === "7d" || raw === "8w" || raw === "6m") {
    return raw;
  }
  return "7d";
}

function buildBuckets(range: DashboardRange, now: Date) {
  const keys: string[] = [];
  const labels: string[] = [];
  let startDate: Date;
  let keyForDate: (d: Date) => string;

  if (range === "24h") {
    const endHour = new Date(now);
    endHour.setMinutes(0, 0, 0);
    startDate = new Date(endHour);
    startDate.setHours(startDate.getHours() - 23);

    keyForDate = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}`;

    for (let i = 0; i < 24; i++) {
      const d = new Date(startDate);
      d.setHours(startDate.getHours() + i);
      keys.push(keyForDate(d));
      const h = d.getHours();
      const suffix = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 || 12;
      labels.push(`${h12} ${suffix}`);
    }
  } else if (range === "8w") {
    // 8 weekly buckets ending on the current week (Monday-based)
    const curWeekStart = new Date(now);
    curWeekStart.setHours(0, 0, 0, 0);
    const dayOfWeek = (curWeekStart.getDay() + 6) % 7; // Mon=0..Sun=6
    curWeekStart.setDate(curWeekStart.getDate() - dayOfWeek);

    startDate = new Date(curWeekStart);
    startDate.setDate(startDate.getDate() - 7 * 7);

    keyForDate = (d: Date) => {
      const copy = new Date(d);
      copy.setHours(0, 0, 0, 0);
      const dow = (copy.getDay() + 6) % 7;
      copy.setDate(copy.getDate() - dow);
      return `${copy.getFullYear()}-${String(copy.getMonth() + 1).padStart(2, "0")}-${String(copy.getDate()).padStart(2, "0")}`;
    };

    for (let i = 0; i < 8; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i * 7);
      keys.push(keyForDate(d));
      labels.push(`${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`);
    }
  } else if (range === "6m") {
    startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

    keyForDate = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

    for (let i = 0; i < 6; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
      keys.push(keyForDate(d));
      labels.push(MONTH_SHORT[d.getMonth()]);
    }
  } else {
    // 7d default
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    startDate = new Date(todayStart);
    startDate.setDate(startDate.getDate() - 6);

    keyForDate = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      keys.push(keyForDate(d));
      labels.push(`${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`);
    }
  }

  return { keys, labels, startDate, keyForDate };
}

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const range = parseRange(request.nextUrl.searchParams.get("range"));
    const now = new Date();
    const { keys: bucketKeys, labels, startDate, keyForDate } = buildBuckets(range, now);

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
        .where(gte(orders.timestamp, startDate)),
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
        .where(gte(orderAudits.createdAt, startDate))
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
        .from(customers)
        .where(isNull(customers.deletedAt)),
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

    // Build bucketed series for selected range
    const netCashByBucket = new Map<string, number>(bucketKeys.map((k) => [k, 0]));
    const grossVolumeByBucket = new Map<string, number>(bucketKeys.map((k) => [k, 0]));
    const inHubByBucket = new Map<string, number>(bucketKeys.map((k) => [k, 0]));
    const claimedByBucket = new Map<string, number>(bucketKeys.map((k) => [k, 0]));

    for (const a of recentAudits) {
      const k = keyForDate(new Date(a.createdAt));
      if (netCashByBucket.has(k)) {
        netCashByBucket.set(k, (netCashByBucket.get(k) ?? 0) + (a.cashDelta ?? 0));
      }
      if (a.action === "CLAIMED" && claimedByBucket.has(k)) {
        claimedByBucket.set(k, (claimedByBucket.get(k) ?? 0) + 1);
      }
    }

    for (const o of recentOrders) {
      const k = keyForDate(new Date(o.timestamp));
      if (grossVolumeByBucket.has(k) && o.status !== "PENDING_INITIALIZATION" && o.status !== "CANCELLED") {
        grossVolumeByBucket.set(k, (grossVolumeByBucket.get(k) ?? 0) + (o.price ?? 0));
      }
      if (inHubByBucket.has(k) && (o.status === "AWAITING_PARCEL" || o.status === "READY_TO_CLAIM")) {
        inHubByBucket.set(k, (inHubByBucket.get(k) ?? 0) + 1);
      }
    }

    const netCashSeries = bucketKeys.map((k) => netCashByBucket.get(k) ?? 0);
    const grossVolumeSeries = bucketKeys.map((k) => grossVolumeByBucket.get(k) ?? 0);
    const claimedSeries = bucketKeys.map((k) => claimedByBucket.get(k) ?? 0);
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
        range,
        todayNetCash: {
          value: netCashSeries.reduce((a, b) => a + b, 0),
          series: netCashSeries,
        },
        grossOrderVolume: {
          value: grossVolumeSeries.reduce((a, b) => a + b, 0),
          series: grossVolumeSeries,
        },
        parcelsInHub: {
          value: parcelsInHubTotal,
          series: bucketKeys.map((k, idx) =>
            idx === bucketKeys.length - 1 ? parcelsInHubTotal : inHubByBucket.get(k) ?? 0
          ),
        },
        parcelsClaimed: {
          value: claimedTotal,
          series: claimedSeries,
        },
        labels,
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
