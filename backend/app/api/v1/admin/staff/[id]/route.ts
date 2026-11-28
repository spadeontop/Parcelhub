import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { staff } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { recordAdminAction } from "@/app/lib/v1/audit";
import { isUniqueViolation } from "@/app/lib/v1/db-errors";
import { jsonError, jsonSuccess } from "@/app/lib/response";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { id } = await params;
    const body = (await request.json()) as {
      username?: string;
      firstName?: string;
      lastName?: string;
      middleInitial?: string | null;
    };

    const existing = await db.query.staff.findFirst({
      where: eq(staff.id, id),
    });
    if (!existing) {
      return jsonError("Staff account not found", 404, "Not Found");
    }

    const updates: Partial<typeof staff.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (body.username?.trim()) updates.username = body.username.trim().toLowerCase();
    if (body.firstName?.trim()) updates.firstName = body.firstName.trim();
    if (body.lastName?.trim()) updates.lastName = body.lastName.trim();
    if (body.middleInitial !== undefined) {
      updates.middleInitial = body.middleInitial?.trim() || null;
    }

    const [updated] = await db
      .update(staff)
      .set(updates)
      .where(eq(staff.id, id))
      .returning({
        id: staff.id,
        username: staff.username,
        firstName: staff.firstName,
        lastName: staff.lastName,
        middleInitial: staff.middleInitial,
        isActive: staff.isActive,
        disabledAt: staff.disabledAt,
        disabledReason: staff.disabledReason,
        createdAt: staff.createdAt,
        updatedAt: staff.updatedAt,
      });

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "STAFF_UPDATED",
      targetType: "STAFF",
      targetId: updated.id,
      details: { username: updated.username },
    });

    return jsonSuccess({
      statusMessage: "Staff account updated",
      staff: {
        ...updated,
        disabledAt: updated.disabledAt ? updated.disabledAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err: unknown) {
    if (isUniqueViolation(err)) {
      return jsonError("Username is already taken", 409, "Conflict");
    }
    console.error("[Admin Staff Update Error]:", err);
    return jsonError("Failed to update staff account", 500, "Internal Server Error");
  }
}
