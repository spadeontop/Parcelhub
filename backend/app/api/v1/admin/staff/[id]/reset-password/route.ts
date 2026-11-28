import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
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
    const body = (await request.json()) as { newPassword?: string; password?: string };
    const newPassword = body.newPassword || body.password;

    if (!newPassword || newPassword.length < 6) {
      return jsonError("New password must be at least 6 characters", 400);
    }

    const existing = await db.query.staff.findFirst({ where: eq(staff.id, id) });
    if (!existing) {
      return jsonError("Staff account not found", 404, "Not Found");
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db
      .update(staff)
      .set({
        passwordHash,
        tokenVersion: sql`${staff.tokenVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(staff.id, id));

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "STAFF_PASSWORD_RESET",
      targetType: "STAFF",
      targetId: id,
      details: { username: existing.username },
    });

    return jsonSuccess({
      statusMessage: "Staff password reset and active sessions revoked",
    });
  } catch (err: unknown) {
    console.error("[Admin Staff Reset Password Error]:", err);
    return jsonError("Failed to reset staff password", 500, "Internal Server Error");
  }
}
