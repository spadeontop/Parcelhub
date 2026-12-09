try {
  process.loadEnvFile?.();
} catch {
  // Optional in CI where env vars are injected directly
}
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { customers, emailVerificationCodes } from "@/db/schema";
import { signAuthToken } from "@/app/lib/v1/jwt";
import {
  clearCapturedTestEmails,
  getCapturedTestEmails,
} from "@/app/lib/v1/email";
import { POST as sendProfileOtp } from "@/app/api/v1/customer/profile/send-otp/route";
import {
  GET as getProfile,
  PATCH as patchProfile,
} from "@/app/api/v1/customer/profile/route";

function makeAuthedReq(
  url: string,
  method: "POST" | "PATCH" | "GET",
  token: string,
  body?: unknown
): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function runTests() {
  console.log("🚀 Starting V1 Customer Profile Update Verification...\n");

  const origEmailEnabled = process.env.EMAIL_ENABLED;
  const origEmailTestSink = process.env.EMAIL_TEST_SINK;
  const origDevFixedOtp = process.env.DEV_FIXED_OTP;
  const origDevDisableRateLimit = process.env.DEV_DISABLE_OTP_RATE_LIMIT;

  process.env.EMAIL_ENABLED = "false";
  process.env.EMAIL_TEST_SINK = "true";
  process.env.DEV_FIXED_OTP = "123456";
  process.env.DEV_DISABLE_OTP_RATE_LIMIT = "true";
  clearCapturedTestEmails();

  const suffix = Date.now();
  const email = `profile-edit-${suffix}@parcelhub.test`;
  const phone = `0917${String(suffix).slice(-7)}`;
  const newPhone = `0918${String(suffix).slice(-7)}`;
  let customerId: string | null = null;

  try {
    const passwordHash = await bcrypt.hash("OldPassword1!", 10);
    const mpinHash = await bcrypt.hash("1234", 10);

    const [customer] = await db
      .insert(customers)
      .values({
        email,
        passwordHash,
        firstName: "Juan",
        lastName: "Dela Cruz",
        middleInitial: "A",
        phoneNumber: phone,
        mpin: mpinHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      })
      .returning();
    customerId = customer.id;

    const authToken = await signAuthToken({
      userId: customer.id,
      role: "CUSTOMER",
      email: customer.email,
      tokenVersion: customer.tokenVersion,
    });

    // 1. Send OTP
    const sendOtpRes = await sendProfileOtp(
      makeAuthedReq(
        "http://localhost/api/v1/customer/profile/send-otp",
        "POST",
        authToken
      )
    );
    assert.equal(sendOtpRes.status, 200, "send-otp should return 200");
    const sendOtpJson = await sendOtpRes.json();
    assert.ok(sendOtpJson.expiresInSeconds > 0);
    assert.ok(sendOtpJson.retryAfterSeconds > 0);
    console.log("✅ 1. send-otp succeeded and sent UPDATE_PROFILE email");

    // 2. Reject invalid phone number (must not consume OTP)
    const badPhoneRes = await patchProfile(
      makeAuthedReq(
        "http://localhost/api/v1/customer/profile",
        "PATCH",
        authToken,
        {
          firstName: "Pedro",
          lastName: "Santos",
          middleInitial: "B",
          phoneNumber: "invalid-phone",
          code: "123456",
        }
      )
    );
    assert.equal(badPhoneRes.status, 400, "invalid phone should return 400");
    console.log("✅ 2. Rejected invalid phoneNumber without consuming OTP");

    // 3. Reject no-op update (must not consume OTP)
    const noopRes = await patchProfile(
      makeAuthedReq(
        "http://localhost/api/v1/customer/profile",
        "PATCH",
        authToken,
        {
          firstName: "Juan",
          lastName: "Dela Cruz",
          middleInitial: "A",
          phoneNumber: phone,
          code: "123456",
        }
      )
    );
    assert.equal(noopRes.status, 400, "no-op update should return 400");
    console.log("✅ 3. Rejected no-op update without consuming OTP");

    // 4. Reject invalid OTP
    const badOtpRes = await patchProfile(
      makeAuthedReq(
        "http://localhost/api/v1/customer/profile",
        "PATCH",
        authToken,
        {
          firstName: "Pedro",
          lastName: "Santos",
          middleInitial: "B",
          phoneNumber: newPhone,
          code: "999999",
        }
      )
    );
    assert.equal(badOtpRes.status, 400, "invalid OTP should return 400");
    console.log("✅ 4. Rejected invalid OTP");

    // 5. Succeed with valid fields + valid OTP
    const successRes = await patchProfile(
      makeAuthedReq(
        "http://localhost/api/v1/customer/profile",
        "PATCH",
        authToken,
        {
          firstName: "Pedro",
          lastName: "Santos",
          middleInitial: "B",
          phoneNumber: newPhone,
          code: "123456",
        }
      )
    );
    assert.equal(successRes.status, 200, "valid profile update should return 200");
    const successJson = await successRes.json();
    assert.equal(successJson.customer.firstName, "Pedro");
    assert.equal(successJson.customer.lastName, "Santos");
    assert.equal(successJson.customer.middleInitial, "B");
    assert.equal(successJson.customer.phoneNumber, newPhone);
    assert.equal(successJson.customer.email, email);
    console.log("✅ 5. Profile updated successfully");

    // 6. Verify persisted via GET /profile
    const getRes = await getProfile(
      makeAuthedReq("http://localhost/api/v1/customer/profile", "GET", authToken)
    );
    assert.equal(getRes.status, 200);
    const getJson = await getRes.json();
    assert.equal(getJson.customer.firstName, "Pedro");
    assert.equal(getJson.customer.lastName, "Santos");
    assert.equal(getJson.customer.middleInitial, "B");
    assert.equal(getJson.customer.phoneNumber, newPhone);
    console.log("✅ 6. Persisted profile verified via GET /profile");

    // 7. Replay OTP fails
    const replayRes = await patchProfile(
      makeAuthedReq(
        "http://localhost/api/v1/customer/profile",
        "PATCH",
        authToken,
        {
          firstName: "Jose",
          lastName: "Rizal",
          middleInitial: null,
          phoneNumber: newPhone,
          code: "123456",
        }
      )
    );
    assert.equal(replayRes.status, 400, "replayed OTP should fail");
    console.log("✅ 7. Replayed OTP rejected");

    // 8. OTP email captured in test sink
    const emails = getCapturedTestEmails();
    assert.ok(
      emails.some((e) => e.subject.includes("contact details update code")),
      "OTP email should be captured"
    );
    console.log("✅ 8. OTP email verified in test sink");

    console.log("\n🎉 All V1 Customer Profile Update tests passed!");
  } finally {
    if (customerId) {
      await db
        .delete(emailVerificationCodes)
        .where(eq(emailVerificationCodes.customerId, customerId));
      await db.delete(customers).where(eq(customers.id, customerId));
    }
    if (origEmailEnabled === undefined) delete process.env.EMAIL_ENABLED;
    else process.env.EMAIL_ENABLED = origEmailEnabled;
    if (origEmailTestSink === undefined) delete process.env.EMAIL_TEST_SINK;
    else process.env.EMAIL_TEST_SINK = origEmailTestSink;
    if (origDevFixedOtp === undefined) delete process.env.DEV_FIXED_OTP;
    else process.env.DEV_FIXED_OTP = origDevFixedOtp;
    if (origDevDisableRateLimit === undefined) delete process.env.DEV_DISABLE_OTP_RATE_LIMIT;
    else process.env.DEV_DISABLE_OTP_RATE_LIMIT = origDevDisableRateLimit;
  }
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Test failed:", err);
    process.exit(1);
  });
