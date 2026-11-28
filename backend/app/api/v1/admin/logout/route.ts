import { NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import {
  authenticateAdminRequest,
  clearAdminAuthCookies,
} from "@/app/lib/v1/admin-auth";
import { recordAdminAction } from "@/app/lib/v1/audit";
import { jsonSuccess } from "@/app/lib/response";

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateAdminRequest(request);
    if (auth.admin) {
      await db
        .update(admins)
        .set({
          tokenVersion: sql`${admins.tokenVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(admins.id, auth.admin.id));

      await recordAdminAction({
        adminId: auth.admin.id,
        action: "ADMIN_LOGOUT",
        targetType: "ADMIN",
        targetId: auth.admin.id,
      });
    }

    return clearAdminAuthCookies(
      jsonSuccess({ statusMessage: "Signed out successfully" })
    );
  } catch (err: unknown) {
    console.error("[Admin Logout Error]:", err);
    return clearAdminAuthCookies(
      jsonSuccess({ statusMessage: "Signed out" })
    );
  }
}
