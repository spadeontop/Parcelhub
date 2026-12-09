import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
import {
  authenticateCustomerRequest,
  customerAuthErrorResponse,
  serializeCustomerProfile,
} from "@/app/lib/v1/auth";
import { verifyAndConsumeEmailOtp } from "@/app/lib/v1/otp";
import { isEmailEnabled, sendSecurityAlertEmail } from "@/app/lib/v1/email";
import { signAuthToken, signRefreshToken } from "@/app/lib/v1/jwt";
import { parseJsonBody } from "@/app/lib/v1/request";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type {
  CustomerChangePasswordReq,
  CustomerChangePasswordRes,
} from "@/app/types/v1/api";

function validateStrongPassword(password: string): string | null {
  if (password.length < 8) {
    return "New password must be at least 8 characters";
  }
  if (Buffer.byteLength(password, "utf-8") > 72) {
    return "New password must not exceed 72 bytes";
  }
  if (!/[A-Z]/.test(password)) {
    return "New password must contain at least one uppercase letter";
  }
  if (!/[a-z]/.test(password)) {
    return "New password must contain at least one lowercase letter";
  }
  if (!/\d/.test(password)) {
    return "New password must contain at least one number";
  }
  if (!/[!@#$%^&*(),.?":{}|<>_\-]/.test(password)) {
    return "New password must contain at least one symbol";
  }
  return null;
}

export async function POST(request: NextRequest) {
  const auth = await authenticateCustomerRequest(request);
  if (!auth.session || !auth.customer) {
    return customerAuthErrorResponse(auth);
  }

  if (auth.customer.blacklisted) {
    return jsonError(
      `Account suspended: ${auth.customer.blacklistReason || "Please contact support"}`,
      403,
      "Forbidden"
    );
  }

  const parsedBody = await parseJsonBody<CustomerChangePasswordReq>(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const currentPassword = parsedBody.data?.currentPassword;
    const newPassword = parsedBody.data?.newPassword;
    const code = parsedBody.data?.code?.trim();

    if (
      typeof currentPassword !== "string" ||
      !currentPassword ||
      typeof newPassword !== "string" ||
      !newPassword ||
      typeof code !== "string" ||
      !code
    ) {
      return jsonError(
        "Current password, new password, and verification code are required",
        400
      );
    }

    const policyError = validateStrongPassword(newPassword);
    if (policyError) {
      return jsonError(policyError, 400);
    }

    if (newPassword === currentPassword) {
      return jsonError(
        "New password must be different from your current password",
        400
      );
    }

    const customerRow = await db.query.customers.findFirst({
      where: eq(customers.id, auth.customer.id),
      columns: {
        id: true,
        passwordHash: true,
        tokenVersion: true,
        blacklisted: true,
      },
    });

    if (!customerRow || customerRow.blacklisted) {
      return jsonError("Account unavailable", 403, "Forbidden");
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      customerRow.passwordHash
    );
    if (!isCurrentPasswordValid) {
      return jsonError("Current password is incorrect", 401, "InvalidCredentials");
    }

    const verifiedOtp = await verifyAndConsumeEmailOtp({
      email: auth.customer.email,
      purpose: "CHANGE_PASSWORD",
      code,
    });
    if (!verifiedOtp.ok) {
      return jsonError(
        "Invalid or expired verification code. Please request a new code.",
        400
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const now = new Date();

    const [updatedCustomer] = await db
      .update(customers)
      .set({
        passwordHash,
        tokenVersion: sql`${customers.tokenVersion} + 1`,
        updatedAt: now,
      })
      .where(
        and(
          eq(customers.id, auth.customer.id),
          eq(customers.tokenVersion, customerRow.tokenVersion),
          eq(customers.blacklisted, false)
        )
      )
      .returning();

    if (!updatedCustomer) {
      return jsonError(
        "Unable to update password due to a concurrent session change. Please try again.",
        409,
        "Conflict"
      );
    }

    if (isEmailEnabled()) {
      void sendSecurityAlertEmail({
        to: updatedCustomer.email,
        firstName: updatedCustomer.firstName,
        credentialChanged: "password",
      }).catch((err) => {
        console.error("[Change Password Security Alert Email Error]:", err);
      });
    }

    const authToken = await signAuthToken({
      userId: updatedCustomer.id,
      role: "CUSTOMER",
      email: updatedCustomer.email,
      tokenVersion: updatedCustomer.tokenVersion,
    });

    const refreshToken = await signRefreshToken({
      userId: updatedCustomer.id,
      role: "CUSTOMER",
      email: updatedCustomer.email,
      tokenVersion: updatedCustomer.tokenVersion,
    });

    const response: CustomerChangePasswordRes = {
      statusMessage: "Password changed successfully",
      authToken,
      refreshToken,
      customer: serializeCustomerProfile(updatedCustomer),
    };

    return jsonSuccess(response);
  } catch (err: unknown) {
    console.error("[Customer Change Password Error]:", err);
    return jsonError(
      "Unable to change password. Please try again.",
      500,
      "Internal Server Error"
    );
  }
}
