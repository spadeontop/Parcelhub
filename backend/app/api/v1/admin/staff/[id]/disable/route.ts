import { NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { staff } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { recordAdminAction } from "@/app/lib/v1/audit";
import { jsonError, jsonSuccess } from "@/app/lib/response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { id } = await params;
    let reason: string | null = null;
    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed = JSON.parse(text) as { reason?: string };
        reason = parsed.reason?.trim() || null;
      }
    } catch {
      // Optional body
    }

    const existing = await db.query.staff.findFirst({ where: eq(staff.id, id) });
    if (!existing) {
      return jsonError("Staff account not found", 404, "Not Found");
    }

    const now = new Date();
    await db
      .update(staff)
      .set({
        isActive: false,
        disabledAt: now,
        disabledReason: reason,
        tokenVersion: sql`${staff.tokenVersion} + 1`,
        updatedAt: now,
      })
      .where(eq(staff.id, id));

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "STAFF_DISABLED",
      targetType: "STAFF",
      targetId: id,
      details: { username: existing.username, reason },
    });

    return jsonSuccess({
      statusMessage: "Staff account disabled and active POS sessions revoked",
    });
  } catch (err: unknown) {
    console.error("[Admin Staff Disable Error]:", err);
    return jsonError("Failed to disable staff account", 500, "Internal Server Error");
  }
}
