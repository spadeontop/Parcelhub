import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { staff } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { recordAdminAction } from "@/app/lib/v1/audit";
import { isUniqueViolation } from "@/app/lib/v1/db-errors";
import { jsonError, jsonSuccess } from "@/app/lib/response";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status")?.trim().toLowerCase() || "all";

    const conditions = [];
    if (status === "active") {
      conditions.push(eq(staff.isActive, true));
    } else if (status === "disabled") {
      conditions.push(eq(staff.isActive, false));
    }

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(staff.username, pattern),
          ilike(staff.firstName, pattern),
          ilike(staff.lastName, pattern)
        )
      );
    }

    const rows = await db
      .select({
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
      })
      .from(staff)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(staff.createdAt));

    return jsonSuccess({
      staff: rows.map((s: (typeof rows)[number]) => ({
        ...s,
        disabledAt: s.disabledAt ? s.disabledAt.toISOString() : null,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      })),
    });
  } catch (err: unknown) {
    console.error("[Admin Staff List Error]:", err);
    return jsonError("Failed to fetch staff list", 500, "Internal Server Error");
  }
}

export async function POST(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
      firstName?: string;
      lastName?: string;
      middleInitial?: string;
    };

    const username = body.username?.trim().toLowerCase();
    const password = body.password;
    const firstName = body.firstName?.trim();
    const lastName = body.lastName?.trim();
    const middleInitial = body.middleInitial?.trim() || null;

    if (!username || !password || !firstName || !lastName) {
      return jsonError("Username, password, first name, and last name are required", 400);
    }

    if (password.length < 6) {
      return jsonError("Password must be at least 6 characters", 400);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [created] = await db
      .insert(staff)
      .values({
        username,
        passwordHash,
        firstName,
        lastName,
        middleInitial,
        isActive: true,
        tokenVersion: 0,
      })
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
      action: "STAFF_CREATED",
      targetType: "STAFF",
      targetId: created.id,
      details: { username: created.username, firstName, lastName },
    });

    return jsonSuccess(
      {
        statusMessage: "Staff account created",
        staff: {
          ...created,
          disabledAt: null,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      201
    );
  } catch (err: unknown) {
    if (isUniqueViolation(err)) {
      return jsonError("Username is already taken", 409, "Conflict");
    }
    console.error("[Admin Staff Create Error]:", err);
    return jsonError("Failed to create staff account", 500, "Internal Server Error");
  }
}
