import { SignJWT, jwtVerify, JWTPayload } from "jose";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins, type AdminRow } from "@/db/schema";
import { jsonError } from "@/app/lib/response";
import { extractBearerToken } from "./jwt";

export const ADMIN_AUTH_COOKIE = "parcelhub_admin_auth";
export const ADMIN_REFRESH_COOKIE = "parcelhub_admin_refresh";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("FATAL: JWT_SECRET environment variable is strictly required but not defined.");
  }
  return new TextEncoder().encode(secret);
}

export interface V1AdminTokenPayload extends JWTPayload {
  userId: string;
  role: "ADMIN";
  username: string;
  email: string;
  type: "AUTH" | "REFRESH";
  tv: number;
}

export type SafeAdminRow = Omit<AdminRow, "passwordHash">;

export interface AdminProfileDto {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  middleInitial?: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeAdminProfile(admin: SafeAdminRow): AdminProfileDto {
  return {
    id: admin.id,
    username: admin.username,
    email: admin.email,
    firstName: admin.firstName,
    lastName: admin.lastName,
    middleInitial: admin.middleInitial ?? undefined,
    isActive: admin.isActive,
    lastLoginAt: admin.lastLoginAt ? admin.lastLoginAt.toISOString() : null,
    createdAt: admin.createdAt.toISOString(),
    updatedAt: admin.updatedAt.toISOString(),
  };
}

export async function signAdminAuthToken(payload: {
  userId: string;
  username: string;
  email: string;
  tokenVersion: number;
}): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    role: "ADMIN",
    username: payload.username,
    email: payload.email,
    type: "AUTH",
    tv: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getJwtSecret());
}

export async function signAdminRefreshToken(payload: {
  userId: string;
  username: string;
  email: string;
  tokenVersion: number;
}): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    role: "ADMIN",
    username: payload.username,
    email: payload.email,
    type: "REFRESH",
    tv: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(
  token: string,
  expectedType: "AUTH" | "REFRESH" = "AUTH"
): Promise<{ payload: V1AdminTokenPayload | null; error?: string }> {
  if (!token) {
    return { payload: null, error: "Missing token" };
  }
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });
    const adminPayload = payload as unknown as V1AdminTokenPayload;
    if (adminPayload.role !== "ADMIN") {
      return { payload: null, error: "Forbidden: admin role required" };
    }
    if (adminPayload.type !== expectedType) {
      return { payload: null, error: `Invalid token type: expected ${expectedType}` };
    }
    return { payload: adminPayload };
  } catch (err: unknown) {
    return {
      payload: null,
      error: err instanceof Error ? err.message : "Invalid or expired admin token",
    };
  }
}

export function extractCookieValue(request: Request, cookieName: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === cookieName) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function setAdminAuthCookies(
  response: NextResponse,
  authToken: string,
  refreshToken: string
): NextResponse {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(ADMIN_AUTH_COOKIE, authToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 2, // 2 hours
  });
  response.cookies.set(ADMIN_REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return response;
}

export function clearAdminAuthCookies(response: NextResponse): NextResponse {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(ADMIN_AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(ADMIN_REFRESH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 0,
  });
  return response;
}

export interface AuthenticatedAdminResult {
  session: V1AdminTokenPayload | null;
  admin?: SafeAdminRow;
  error?: string;
  status: number;
}

/**
 * Dual-transport admin authentication:
 * Accepts either Authorization: Bearer <token> or HttpOnly cookie `parcelhub_admin_auth`.
 */
export async function authenticateAdminRequest(
  request: Request
): Promise<AuthenticatedAdminResult> {
  const bearer = extractBearerToken(request);
  const token = bearer.token ?? extractCookieValue(request, ADMIN_AUTH_COOKIE);

  if (!token) {
    return { session: null, error: "Authentication required", status: 401 };
  }

  const { payload, error } = await verifyAdminToken(token, "AUTH");
  if (!payload || error) {
    return { session: null, error: error || "Invalid or expired session", status: 401 };
  }

  try {
    const adminRow = await db.query.admins.findFirst({
      where: eq(admins.id, payload.userId),
      columns: { passwordHash: false },
    });

    if (!adminRow) {
      return { session: null, error: "Admin account not found", status: 401 };
    }

    if (!adminRow.isActive) {
      return { session: null, error: "Admin account is disabled", status: 403 };
    }

    if ((payload.tv ?? 0) !== adminRow.tokenVersion) {
      return { session: null, error: "Session revoked. Please sign in again.", status: 401 };
    }

    return { session: payload, admin: adminRow, status: 200 };
  } catch (err: unknown) {
    return {
      session: null,
      error: err instanceof Error ? err.message : "Database error verifying admin session",
      status: 500,
    };
  }
}

export function adminAuthErrorResponse(auth: AuthenticatedAdminResult) {
  if (auth.status === 403) {
    return jsonError(auth.error || "Forbidden", 403, "Forbidden");
  }
  if (auth.status >= 500) {
    return jsonError("Service temporarily unavailable", 500, "Internal Server Error");
  }
  return jsonError(auth.error || "Unauthorized", 401, "Unauthorized");
}
