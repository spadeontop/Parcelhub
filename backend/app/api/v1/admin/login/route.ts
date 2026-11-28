import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import {
  serializeAdminProfile,
  setAdminAuthCookies,
  signAdminAuthToken,
  signAdminRefreshToken,
} from "@/app/lib/v1/admin-auth";
import { recordAdminAction } from "@/app/lib/v1/audit";
import { jsonError, jsonSuccess } from "@/app/lib/response";

const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8h7l1y1y1y1y1y1y1y1y1y1y1y1y1y";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      username?: string;
      email?: string;
      password?: string;
    };

    const identifier = (body.identifier || body.username || body.email || "")
      .trim()
      .toLowerCase();
    const password = body.password;

    if (!identifier || !password) {
      return jsonError("Username or email and password are required", 400);
    }

    const adminRow = await db.query.admins.findFirst({
      where: or(eq(admins.username, identifier), eq(admins.email, identifier)),
    });

    const hashToCompare = adminRow?.passwordHash || DUMMY_BCRYPT_HASH;
    let isPasswordValid = false;
    try {
      isPasswordValid = await bcrypt.compare(password, hashToCompare);
    } catch {
      isPasswordValid = false;
    }

    if (!adminRow || !isPasswordValid) {
      return jsonError("Invalid credentials", 401, "Unauthorized");
    }

    if (!adminRow.isActive) {
      return jsonError("This admin account is disabled", 403, "Forbidden");
    }

    const now = new Date();
    await db
      .update(admins)
      .set({ lastLoginAt: now, updatedAt: now })
      .where(eq(admins.id, adminRow.id));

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

    await recordAdminAction({
      adminId: adminRow.id,
      action: "ADMIN_LOGIN",
      targetType: "ADMIN",
      targetId: adminRow.id,
      details: { username: adminRow.username },
    });

    const response = jsonSuccess({
      statusMessage: "Admin login successful",
      authToken,
      refreshToken,
      admin: serializeAdminProfile({ ...adminRow, lastLoginAt: now, updatedAt: now }),
    });

    return setAdminAuthCookies(response, authToken, refreshToken);
  } catch (err: unknown) {
    console.error("[Admin Login Error]:", err);
    if (err instanceof SyntaxError) {
      return jsonError("Invalid JSON request body", 400);
    }
    return jsonError("Internal server error during admin login", 500, "Internal Server Error");
  }
}
