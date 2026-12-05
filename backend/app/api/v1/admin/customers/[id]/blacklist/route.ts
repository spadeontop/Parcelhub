import { NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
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

    const existing = await db.query.customers.findFirst({ where: eq(customers.id, id) });
    if (!existing) {
      return jsonError("Customer not found", 404, "Not Found");
    }
    if (existing.deletedAt) {
      return jsonError("Cannot restrict a deleted customer account", 409, "Conflict");
    }

    await db
      .update(customers)
      .set({
        blacklisted: true,
        blacklistReason: reason || "Restricted by administrator",
        tokenVersion: sql`${customers.tokenVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id));

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "CUSTOMER_BLACKLISTED",
      targetType: "CUSTOMER",
      targetId: id,
      details: { email: existing.email, reason },
    });

    return jsonSuccess({
      statusMessage: "Customer account restricted",
    });
  } catch (err: unknown) {
    console.error("[Admin Customer Blacklist Error]:", err);
    return jsonError("Failed to restrict customer", 500, "Internal Server Error");
  }
}
