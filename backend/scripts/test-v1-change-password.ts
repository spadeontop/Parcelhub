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
import { POST as sendChangePasswordOtp } from "@/app/api/v1/customer/change-password/send-otp/route";
import { POST as changePassword } from "@/app/api/v1/customer/change-password/route";
import { GET as getProfile } from "@/app/api/v1/customer/profile/route";
import { POST as loginCustomer } from "@/app/api/v1/customer/login/route";

function makeAuthedPost(url: string, token: string, body?: unknown): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function runTests() {
  console.log("🚀 Starting V1 Customer Change Password Verification...\n");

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
  const email = `change-pw-${suffix}@parcelhub.test`;
  const phone = `0918${String(suffix).slice(-7)}`;
  const initialPassword = "OldPassword1!";
  const newPassword = "NewPassword2@";
  let customerId: string | null = null;

  try {
    const passwordHash = await bcrypt.hash(initialPassword, 10);
    const mpinHash = await bcrypt.hash("1234", 10);

    const [customer] = await db
      .insert(customers)
      .values({
        email,
        passwordHash,
        firstName: "Maria",
        lastName: "Tester",
        phoneNumber: phone,
        mpin: mpinHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      })
      .returning();
    customerId = customer.id;

    const oldAuthToken = await signAuthToken({
      userId: customer.id,
      role: "CUSTOMER",
      email: customer.email,
      tokenVersion: customer.tokenVersion,
    });

    // 1. Send OTP
    const sendOtpRes = await sendChangePasswordOtp(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password/send-otp",
        oldAuthToken
      )
    );
    assert.equal(sendOtpRes.status, 200, "send-otp should return 200");
    const sendOtpJson = await sendOtpRes.json();
    assert.ok(sendOtpJson.expiresInSeconds > 0);
    assert.ok(sendOtpJson.retryAfterSeconds > 0);
    console.log("✅ 1. send-otp succeeded and sent CHANGE_PASSWORD email");

    // 2. Reject weak new password (must not consume OTP)
    const weakRes = await changePassword(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password",
        oldAuthToken,
        {
          currentPassword: initialPassword,
          newPassword: "weak",
          code: "123456",
        }
      )
    );
    assert.equal(weakRes.status, 400, "weak password should return 400");
    console.log("✅ 2. Rejected weak newPassword without consuming OTP");

    // 3. Reject same password (must not consume OTP)
    const sameRes = await changePassword(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password",
        oldAuthToken,
        {
          currentPassword: initialPassword,
          newPassword: initialPassword,
          code: "123456",
        }
      )
    );
    assert.equal(sameRes.status, 400, "reusing current password should return 400");
    console.log("✅ 3. Rejected reusing currentPassword without consuming OTP");

    // 4. Reject wrong current password (must not consume OTP)
    const wrongCurrentRes = await changePassword(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password",
        oldAuthToken,
        {
          currentPassword: "WrongPassword1!",
          newPassword,
          code: "123456",
        }
      )
    );
    assert.equal(wrongCurrentRes.status, 401, "wrong current password should return 401");
    console.log("✅ 4. Rejected wrong currentPassword without consuming OTP");

    // 5. Reject invalid OTP
    const badOtpRes = await changePassword(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password",
        oldAuthToken,
        {
          currentPassword: initialPassword,
          newPassword,
          code: "999999",
        }
      )
    );
    assert.equal(badOtpRes.status, 400, "invalid OTP should return 400");
    console.log("✅ 5. Rejected invalid OTP");

    // 6. Succeed with valid currentPassword + strong newPassword + valid OTP
    const successRes = await changePassword(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password",
        oldAuthToken,
        {
          currentPassword: initialPassword,
          newPassword,
          code: "123456",
        }
      )
    );
    assert.equal(successRes.status, 200, "valid change-password should return 200");
    const successJson = await successRes.json();
    assert.ok(successJson.authToken, "should return fresh authToken");
    assert.ok(successJson.refreshToken, "should return fresh refreshToken");
    assert.equal(successJson.customer.email, email);
    console.log("✅ 6. Password changed and fresh tokens issued");

    // 7. Old authToken is invalidated (tokenVersion bumped)
    const oldProfileRes = await getProfile(
      new NextRequest("http://localhost/api/v1/customer/profile", {
        method: "GET",
        headers: { Authorization: `Bearer ${oldAuthToken}` },
      })
    );
    assert.equal(oldProfileRes.status, 401, "old authToken should be invalidated");

    // 8. New authToken works immediately
    const newProfileRes = await getProfile(
      new NextRequest("http://localhost/api/v1/customer/profile", {
        method: "GET",
        headers: { Authorization: `Bearer ${successJson.authToken}` },
      })
    );
    assert.equal(newProfileRes.status, 200, "new authToken should work");
    console.log("✅ 7-8. Old token revoked (401), new token active (200)");

    // 9. Replay OTP fails
    const replayRes = await changePassword(
      makeAuthedPost(
        "http://localhost/api/v1/customer/change-password",
        successJson.authToken,
        {
          currentPassword: newPassword,
          newPassword: "AnotherPassword3#",
          code: "123456",
        }
      )
    );
    assert.equal(replayRes.status, 400, "replayed OTP should fail");
    console.log("✅ 9. Replayed OTP rejected");

    // 10. Login with old password fails; login with new password succeeds
    const oldLoginRes = await loginCustomer(
      new NextRequest("http://localhost/api/v1/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: initialPassword }),
      })
    );
    assert.equal(oldLoginRes.status, 401, "login with old password should fail");

    const newLoginRes = await loginCustomer(
      new NextRequest("http://localhost/api/v1/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: newPassword }),
      })
    );
    assert.equal(newLoginRes.status, 200, "login with new password should succeed");
    console.log("✅ 10. Old password login rejected, new password login succeeded");

    // 11. OTP email captured in test sink
    const emails = getCapturedTestEmails();
    assert.ok(
      emails.some((e) => e.subject.includes("password change code")),
      "OTP email should be captured"
    );
    console.log("✅ 11. OTP email verified in test sink");

    console.log("\n🎉 All V1 Customer Change Password tests passed!");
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
