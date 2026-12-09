import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { blacklistedIdentifiers, customers } from "@/db/schema";
import {
  authenticateCustomerRequest,
  customerAuthErrorResponse,
  serializeCustomerProfile,
} from "@/app/lib/v1/auth";
import { verifyAndConsumeEmailOtp } from "@/app/lib/v1/otp";
import { isEmailEnabled, sendSecurityAlertEmail } from "@/app/lib/v1/email";
import { hashBlacklistedPhone } from "@/app/lib/v1/blacklist-hash";
import { parseJsonBody } from "@/app/lib/v1/request";
import {
  validateAlphaName,
  validateMiddleInitial,
  validatePhoneNumber,
} from "@/app/lib/v1/validation";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type {
  CustomerProfileRes,
  CustomerProfileUpdateReq,
  CustomerProfileUpdateRes,
} from "@/app/types/v1/api";

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateCustomerRequest(request);
    if (!auth.session || !auth.customer) {
      return customerAuthErrorResponse(auth);
    }

    const customer = auth.customer;

    if (customer.blacklisted) {
      return jsonError(
        `Account suspended: ${customer.blacklistReason || "Please contact support"}`,
        403,
        "Forbidden"
      );
    }

    const response: CustomerProfileRes = {
      statusMessage: "Profile retrieved successfully",
      customer: serializeCustomerProfile(customer),
    };

    return jsonSuccess(response);
  } catch {
    return jsonError("Unable to retrieve profile. Please try again.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await authenticateCustomerRequest(request);
  if (!auth.session || !auth.customer) {
    return customerAuthErrorResponse(auth);
  }

  const customer = auth.customer;

  if (customer.blacklisted) {
    return jsonError(
      `Account suspended: ${customer.blacklistReason || "Please contact support"}`,
      403,
      "Forbidden"
    );
  }

  const parsedBody = await parseJsonBody<CustomerProfileUpdateReq>(request);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  try {
    const firstNameResult = validateAlphaName(parsedBody.data?.firstName, "firstName");
    if (!firstNameResult.ok) {
      return jsonError(firstNameResult.error, 400);
    }
    const firstName = firstNameResult.value;

    const lastNameResult = validateAlphaName(parsedBody.data?.lastName, "lastName");
    if (!lastNameResult.ok) {
      return jsonError(lastNameResult.error, 400);
    }
    const lastName = lastNameResult.value;

    const middleInitialResult = validateMiddleInitial(parsedBody.data?.middleInitial);
    if (!middleInitialResult.ok) {
      return jsonError(middleInitialResult.error, 400);
    }
    const middleInitial = middleInitialResult.value;

    const phoneResult = validatePhoneNumber(parsedBody.data?.phoneNumber);
    if (!phoneResult.ok) {
      return jsonError(phoneResult.error, 400);
    }
    const phoneNumber = phoneResult.value;

    const code = parsedBody.data?.code?.trim();
    if (typeof code !== "string" || !code) {
      return jsonError("Verification code is required", 400);
    }

    const currentMiddleInitial = customer.middleInitial ?? null;
    const hasChanges =
      firstName !== customer.firstName ||
      lastName !== customer.lastName ||
      middleInitial !== currentMiddleInitial ||
      phoneNumber !== customer.phoneNumber;

    if (!hasChanges) {
      return jsonError("No changes detected to update", 400);
    }

    if (phoneNumber !== customer.phoneNumber) {
      const phoneHash = hashBlacklistedPhone(phoneNumber);
      const blacklistedMatch = await db.query.blacklistedIdentifiers.findFirst({
        where: eq(blacklistedIdentifiers.identifierHash, phoneHash),
        columns: { id: true },
      });

      if (blacklistedMatch) {
        return jsonError(
          "This phone number is not eligible for use. Please contact support.",
          403,
          "AccountBlacklisted"
        );
      }
    }

    const verifiedOtp = await verifyAndConsumeEmailOtp({
      email: customer.email,
      purpose: "UPDATE_PROFILE",
      code,
    });
    if (!verifiedOtp.ok) {
      return jsonError(
        "Invalid or expired verification code. Please request a new code.",
        400
      );
    }

    const now = new Date();
    const [updatedCustomer] = await db
      .update(customers)
      .set({
        firstName,
        lastName,
        middleInitial,
        phoneNumber,
        updatedAt: now,
      })
      .where(
        and(
          eq(customers.id, customer.id),
          eq(customers.blacklisted, false)
        )
      )
      .returning();

    if (!updatedCustomer) {
      return jsonError("Account unavailable", 403, "Forbidden");
    }

    if (isEmailEnabled()) {
      void sendSecurityAlertEmail({
        to: updatedCustomer.email,
        firstName: updatedCustomer.firstName,
        credentialChanged: "contact details",
      }).catch((err) => {
        console.error("[Profile Update Security Alert Email Error]:", err);
      });
    }

    const response: CustomerProfileUpdateRes = {
      statusMessage: "Contact details updated successfully",
      customer: serializeCustomerProfile(updatedCustomer),
    };

    return jsonSuccess(response);
  } catch (err: unknown) {
    console.error("[Customer Profile PATCH Error]:", err);
    return jsonError(
      "Unable to update contact details. Please try again.",
      500,
      "Internal Server Error"
    );
  }
}
