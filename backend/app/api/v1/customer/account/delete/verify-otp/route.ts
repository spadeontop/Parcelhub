import { NextRequest } from "next/server";
import {
  authenticateCustomerRequest,
  customerAuthErrorResponse,
} from "@/app/lib/v1/auth";
import { verifyAndConsumeEmailOtp } from "@/app/lib/v1/otp";
import { signAccountDeletionToken } from "@/app/lib/v1/jwt";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type {
  CustomerDeleteAccountVerifyOtpReq,
  CustomerDeleteAccountVerifyOtpRes,
} from "@/app/types/v1/api";

export async function POST(request: NextRequest) {
  const auth = await authenticateCustomerRequest(request);
  if (!auth.session || !auth.customer) {
    return customerAuthErrorResponse(auth);
  }

  let body: CustomerDeleteAccountVerifyOtpReq;
  try {
    body = (await request.json()) as CustomerDeleteAccountVerifyOtpReq;
  } catch {
    return jsonError("Invalid request body", 400);
  }

  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    return jsonError("Please enter a valid 6-digit verification code", 400);
  }

  try {
    const verified = await verifyAndConsumeEmailOtp({
      email: auth.customer.email,
      purpose: "ACCOUNT_DELETION",
      code,
    });

    if (!verified.ok) {
      return jsonError("Invalid or expired verification code", 400, "InvalidOtp");
    }

    const deleteAccountToken = await signAccountDeletionToken({
      userId: auth.customer.id,
      email: auth.customer.email,
      tokenVersion: auth.customer.tokenVersion,
    });

    const response: CustomerDeleteAccountVerifyOtpRes = {
      statusMessage: "Email verified. Enter your password to permanently delete your account.",
      deleteAccountToken,
    };

    return jsonSuccess(response);
  } catch (err: unknown) {
    console.error("[Customer Delete Account Verify OTP Error]:", err);
    return jsonError(
      "Unable to verify code. Please try again.",
      500,
      "Internal Server Error"
    );
  }
}
