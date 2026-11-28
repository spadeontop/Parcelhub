import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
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
    const existing = await db.query.staff.findFirst({ where: eq(staff.id, id) });
    if (!existing) {
      return jsonError("Staff account not found", 404, "Not Found");
    }

    const now = new Date();
    await db
      .update(staff)
      .set({
        isActive: true,
        disabledAt: null,
        disabledReason: null,
        updatedAt: now,
      })
      .where(eq(staff.id, id));

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "STAFF_REACTIVATED",
      targetType: "STAFF",
      targetId: id,
      details: { username: existing.username },
    });

    return jsonSuccess({
      statusMessage: "Staff account reactivated",
    });
  } catch (err: unknown) {
    console.error("[Admin Staff Reactivate Error]:", err);
    return jsonError("Failed to reactivate staff account", 500, "Internal Server Error");
  }
}
