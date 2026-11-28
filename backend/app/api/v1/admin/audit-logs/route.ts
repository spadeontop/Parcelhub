import { NextRequest } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { adminActionLogs, admins } from "@/db/schema";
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
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "30", 10) || 30));
    const offset = (page - 1) * limit;

    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: adminActionLogs.id,
          adminId: adminActionLogs.adminId,
          adminFirstName: admins.firstName,
          adminLastName: admins.lastName,
          adminUsername: admins.username,
          action: adminActionLogs.action,
          targetType: adminActionLogs.targetType,
          targetId: adminActionLogs.targetId,
          details: adminActionLogs.details,
          createdAt: adminActionLogs.createdAt,
        })
        .from(adminActionLogs)
        .leftJoin(admins, eq(adminActionLogs.adminId, admins.id))
        .orderBy(desc(adminActionLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(adminActionLogs),
    ]);

    const total = Number(countRows[0]?.count ?? 0);

    return jsonSuccess({
      logs: rows.map((r: (typeof rows)[number]) => ({
        id: r.id,
        adminId: r.adminId,
        adminName: `${r.adminFirstName ?? ""} ${r.adminLastName ?? ""}`.trim() || r.adminUsername || "Admin",
        action: r.action,
        targetType: r.targetType,
        targetId: r.targetId,
        details: r.details,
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
    console.error("[Admin Audit Logs Error]:", err);
    return jsonError("Failed to fetch admin audit logs", 500, "Internal Server Error");
  }
}
