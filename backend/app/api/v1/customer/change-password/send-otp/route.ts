import { NextRequest } from "next/server";
import {
  authenticateCustomerRequest,
  customerAuthErrorResponse,
} from "@/app/lib/v1/auth";
import { issueEmailOtp, revokeUnsentOtp } from "@/app/lib/v1/otp";
import { sendOtpEmail } from "@/app/lib/v1/email";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type { CustomerChangePasswordSendOtpRes } from "@/app/types/v1/api";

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

  try {
    const issued = await issueEmailOtp({
      customerId: auth.customer.id,
      email: auth.customer.email,
      purpose: "CHANGE_PASSWORD",
    });

    if (!issued.ok) {
      return jsonError(
        issued.reason === "COOLDOWN"
          ? `Please wait ${issued.retryAfterSeconds} seconds before requesting another verification code.`
          : "Too many verification code requests. Please try again later.",
        429,
        "Too Many Requests"
      );
    }

    try {
      await sendOtpEmail({
        to: auth.customer.email,
        purpose: "CHANGE_PASSWORD",
        code: issued.code,
        firstName: auth.customer.firstName,
        ttlMinutes: issued.ttlMinutes,
      });
    } catch (emailErr) {
      await revokeUnsentOtp(issued.otpId).catch(() => {});
      console.error("[Customer Change Password Send OTP Email Error]:", emailErr);
      return jsonError(
        "Unable to send verification code email right now. Please try again.",
        503,
        "Service Unavailable"
      );
    }

    const response: CustomerChangePasswordSendOtpRes = {
      statusMessage: "A 6-digit verification code has been sent to your email address.",
      expiresInSeconds: issued.expiresInSeconds,
      retryAfterSeconds: issued.retryAfterSeconds,
    };

    return jsonSuccess(response);
  } catch (err: unknown) {
    console.error("[Customer Change Password Send OTP Error]:", err);
    return jsonError(
      "Unable to send verification code. Please try again.",
      500,
      "Internal Server Error"
    );
  }
}
