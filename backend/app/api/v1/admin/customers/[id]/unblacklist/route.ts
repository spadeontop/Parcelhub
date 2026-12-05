import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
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
    const existing = await db.query.customers.findFirst({ where: eq(customers.id, id) });
    if (!existing) {
      return jsonError("Customer not found", 404, "Not Found");
    }
    if (existing.deletedAt) {
      return jsonError("Cannot restore a deleted customer account", 409, "Conflict");
    }

    await db
      .update(customers)
      .set({
        blacklisted: false,
        blacklistReason: null,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id));

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "CUSTOMER_RESTORED",
      targetType: "CUSTOMER",
      targetId: id,
      details: { email: existing.email },
    });

    return jsonSuccess({
      statusMessage: "Customer account restored",
    });
  } catch (err: unknown) {
    console.error("[Admin Customer Unblacklist Error]:", err);
    return jsonError("Failed to restore customer", 500, "Internal Server Error");
  }
}
