import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import {
  ADMIN_REFRESH_COOKIE,
  clearAdminAuthCookies,
  extractCookieValue,
  serializeAdminProfile,
  setAdminAuthCookies,
  signAdminAuthToken,
  signAdminRefreshToken,
  verifyAdminToken,
} from "@/app/lib/v1/admin-auth";
import { jsonError, jsonSuccess } from "@/app/lib/response";

export async function POST(request: NextRequest) {
  try {
    let bodyToken: string | undefined;
    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed = JSON.parse(text) as { refreshToken?: string };
        bodyToken = parsed.refreshToken?.trim();
      }
    } catch {
      // Ignore empty or non-JSON body when cookie is used
    }

    const token = bodyToken || extractCookieValue(request, ADMIN_REFRESH_COOKIE);
    if (!token) {
      return jsonError("Refresh token is required", 401, "Unauthorized");
    }

    const { payload, error } = await verifyAdminToken(token, "REFRESH");
    if (!payload || error) {
      return clearAdminAuthCookies(jsonError(error || "Invalid refresh token", 401, "Unauthorized"));
    }

    const adminRow = await db.query.admins.findFirst({
      where: eq(admins.id, payload.userId),
      columns: { passwordHash: false },
    });

    if (!adminRow || !adminRow.isActive || (payload.tv ?? 0) !== adminRow.tokenVersion) {
      return clearAdminAuthCookies(jsonError("Session revoked or invalid", 401, "Unauthorized"));
    }

    const [authToken, refreshToken] = await Promise.all([
      signAdminAuthToken({
        userId: adminRow.id,
        username: adminRow.username,
        email: adminRow.email,
        tokenVersion: adminRow.tokenVersion,
      }),
      signAdminRefreshToken({
        userId: adminRow.id,
        username: adminRow.username,
        email: adminRow.email,
        tokenVersion: adminRow.tokenVersion,
      }),
    ]);

    const response = jsonSuccess({
      statusMessage: "Session refreshed",
      authToken,
      refreshToken,
      admin: serializeAdminProfile(adminRow),
    });

    return setAdminAuthCookies(response, authToken, refreshToken);
  } catch (err: unknown) {
    console.error("[Admin Refresh Error]:", err);
    return jsonError("Internal server error refreshing session", 500, "Internal Server Error");
  }
}
