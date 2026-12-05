try {
  process.loadEnvFile?.();
} catch {
  // Optional in CI where env vars are injected directly
}
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import {
  adminActionLogs,
  admins,
  blacklistedIdentifiers,
  customers,
  emailVerificationCodes,
  fcmTokens,
  orderAudits,
  orders,
} from "@/db/schema";
import { signAdminAuthToken } from "@/app/lib/v1/admin-auth";
import {
  hashBlacklistedEmail,
  hashBlacklistedPhone,
} from "@/app/lib/v1/blacklist-hash";
import { signAuthToken, signRefreshToken } from "@/app/lib/v1/jwt";
import {
  clearCapturedTestEmails,
  getCapturedTestEmails,
} from "@/app/lib/v1/email";
import { POST as sendDeleteOtp } from "@/app/api/v1/customer/account/delete/send-otp/route";
import { POST as verifyDeleteOtp } from "@/app/api/v1/customer/account/delete/verify-otp/route";
import { POST as deleteAccount } from "@/app/api/v1/customer/account/delete/route";
import { POST as registerCustomer } from "@/app/api/v1/customer/register/route";
import { POST as refreshCustomer } from "@/app/api/v1/customer/refresh/route";
import { GET as getProfile } from "@/app/api/v1/customer/profile/route";
import { POST as issueRealtimeToken } from "@/app/api/v1/realtime/token/route";
import { GET as listAdminCustomers } from "@/app/api/v1/admin/customers/route";
import { POST as blacklistCustomer } from "@/app/api/v1/admin/customers/[id]/blacklist/route";
import { POST as unbanIdentifier } from "@/app/api/v1/admin/customers/unban-identifier/route";

async function runTests() {
  console.log("🚀 Starting V1 Account Deletion & Hashed Blacklist Verification...\n");

  const origEmailEnabled = process.env.EMAIL_ENABLED;
  const origEmailTestSink = process.env.EMAIL_TEST_SINK;
  const origDevFixedOtp = process.env.DEV_FIXED_OTP;
  const origDevDisableRateLimit = process.env.DEV_DISABLE_OTP_RATE_LIMIT;
  process.env.EMAIL_ENABLED = "false";
  process.env.EMAIL_TEST_SINK = "true";
  process.env.DEV_FIXED_OTP = "654321";
  process.env.DEV_DISABLE_OTP_RATE_LIMIT = "true";
  clearCapturedTestEmails();

  const suffix = Date.now();
  const createdCustomerIds: string[] = [];
  const createdAdminIds: string[] = [];
  const createdHashes: string[] = [];

  try {
    const password = "DeleteMe123!";
    const passwordHash = await bcrypt.hash(password, 10);
    const mpinHash = await bcrypt.hash("1234", 10);

    // Seed temporary admin for admin guard & unban tests
    const [adminRow] = await db
      .insert(admins)
      .values({
        username: `del_admin_${suffix}`,
        email: `del-admin-${suffix}@parcelhub.test`,
        passwordHash,
        firstName: "Test",
        lastName: "Admin",
      })
      .returning();
    createdAdminIds.push(adminRow.id);
    const adminToken = await signAdminAuthToken({
      userId: adminRow.id,
      username: adminRow.username,
      email: adminRow.email,
      tokenVersion: adminRow.tokenVersion,
    });

    // Seed normal customer
    const normalEmail = `delete-normal-${suffix}@parcelhub.test`;
    const normalPhone = `0917${String(suffix).slice(-7)}`;
    const [normalCustomer] = await db
      .insert(customers)
      .values({
        email: normalEmail,
        passwordHash,
        firstName: "Juan",
        lastName: "Normal",
        middleInitial: "D",
        phoneNumber: normalPhone,
        mpin: mpinHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      })
      .returning();
    createdCustomerIds.push(normalCustomer.id);

    const normalAuthToken = await signAuthToken({
      userId: normalCustomer.id,
      role: "CUSTOMER",
      email: normalCustomer.email,
      tokenVersion: normalCustomer.tokenVersion,
    });
    const normalRefreshToken = await signRefreshToken({
      userId: normalCustomer.id,
      role: "CUSTOMER",
      email: normalCustomer.email,
      tokenVersion: normalCustomer.tokenVersion,
    });

    // Helper to run Step 1 (send-otp) + Step 2 (verify-otp) and return deleteAccountToken
    async function issueDeleteAccountToken(authToken: string): Promise<string> {
      const sendRes = await sendDeleteOtp(
        new NextRequest("http://localhost:3000/api/v1/customer/account/delete/send-otp", {
          method: "POST",
          headers: { Authorization: `Bearer ${authToken}` },
        })
      );
      assert.equal(sendRes.status, 200, "Expected 200 on send-otp");

      const verifyRes = await verifyDeleteOtp(
        new NextRequest("http://localhost:3000/api/v1/customer/account/delete/verify-otp", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ code: "654321" }),
        })
      );
      assert.equal(verifyRes.status, 200, "Expected 200 on verify-otp");
      const verifyBody = await verifyRes.json();
      assert.ok(verifyBody.deleteAccountToken, "Expected deleteAccountToken");
      return verifyBody.deleteAccountToken as string;
    }

    // 1. Missing token, invalid OTP, and wrong password -> rejected
    console.log("1. Testing OTP verification & wrong password rejection...");
    const missingTokenRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      })
    );
    assert.equal(missingTokenRes.status, 400, "Expected 400 when deleteAccountToken is missing");

    const sendOtpRes = await sendDeleteOtp(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete/send-otp", {
        method: "POST",
        headers: { Authorization: `Bearer ${normalAuthToken}` },
      })
    );
    assert.equal(sendOtpRes.status, 200, "Expected 200 on send-otp");
    assert.ok(
      getCapturedTestEmails().some(
        (e) => e.to === normalEmail && e.subject.includes("deletion code")
      ),
      "Expected OTP email to be sent to customer email"
    );

    const badOtpRes = await verifyDeleteOtp(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete/verify-otp", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: "000000" }),
      })
    );
    assert.equal(badOtpRes.status, 400, "Expected 400 for wrong OTP code");

    const verifyOtpRes = await verifyDeleteOtp(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete/verify-otp", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: "654321" }),
      })
    );
    assert.equal(verifyOtpRes.status, 200, "Expected 200 for valid OTP code");
    const { deleteAccountToken: normalDeleteToken } = (await verifyOtpRes.json()) as {
      deleteAccountToken: string;
    };

    const wrongPwRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          deleteAccountToken: normalDeleteToken,
          password: "WrongPassword999!",
        }),
      })
    );
    assert.equal(wrongPwRes.status, 401, "Expected 401 for wrong password");
    const wrongPwBody = await wrongPwRes.json();
    assert.equal(wrongPwBody.error, "InvalidCredentials");
    console.log("   ✅ Missing token (400), invalid OTP (400), and wrong password (401) rejected.");

    // 2. Active order blocks BOTH upfront send-otp AND final delete -> 409
    console.log("2. Testing active parcel block (AWAITING_PARCEL) on send-otp & delete...");
    const [activeOrder] = await db
      .insert(orders)
      .values({
        customerId: normalCustomer.id,
        recipientName: "Juan Normal",
        productName: "Active Parcel",
        price: 150,
        amountReceived: 200,
        status: "AWAITING_PARCEL",
        statusTimeline: [],
        modifiedBy: normalCustomer.id,
        activatedAt: new Date(),
        activatedBy: "staff-test",
      })
      .returning();

    const blockedSendOtpRes = await sendDeleteOtp(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete/send-otp", {
        method: "POST",
        headers: { Authorization: `Bearer ${normalAuthToken}` },
      })
    );
    assert.equal(blockedSendOtpRes.status, 409, "Expected 409 on send-otp when active parcel exists");

    const blockedActiveRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ deleteAccountToken: normalDeleteToken, password }),
      })
    );
    assert.equal(blockedActiveRes.status, 409, "Expected 409 for active parcel");
    const blockedActiveBody = await blockedActiveRes.json();
    assert.equal(blockedActiveBody.error, "ActiveOrdersExist");
    assert.equal(blockedActiveBody.blockingCounts.activeOrders, 1);
    console.log("   ✅ Active parcel blocked both send-otp and delete (409).");

    // 3. Unrefunded paid cancellation blocks deletion -> 409
    console.log("3. Testing unrefunded paid cancellation block...");
    await db
      .update(orders)
      .set({ status: "CANCELLED", isRefunded: false, courierPaid: false })
      .where(eq(orders.id, activeOrder.id));

    const blockedRefundRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ deleteAccountToken: normalDeleteToken, password }),
      })
    );
    assert.equal(blockedRefundRes.status, 409, "Expected 409 for pending refund");
    const blockedRefundBody = await blockedRefundRes.json();
    assert.equal(blockedRefundBody.blockingCounts.pendingRefunds, 1);
    console.log("   ✅ Unrefunded paid cancellation blocked deletion (409).");

    // 4. Mark order CLAIMED + add order_audits + unpaid draft + FCM token + OTP row -> Delete succeeds
    console.log("4. Testing successful soft-delete, draft auto-cancel, PII scrub & ledger preservation...");
    await db
      .update(orders)
      .set({ status: "CLAIMED" })
      .where(eq(orders.id, activeOrder.id));

    await db.insert(orderAudits).values({
      orderId: activeOrder.id,
      action: "ACTIVATED",
      actorId: "staff-test",
      actorRole: "STAFF",
      fromStatus: "PAYMENT_REQUIRED",
      toStatus: "AWAITING_PARCEL",
      cashDelta: 150,
    });

    const [draftOrder] = await db
      .insert(orders)
      .values({
        customerId: normalCustomer.id,
        recipientName: "Juan Normal",
        productName: "Draft Parcel",
        price: 99,
        status: "PAYMENT_REQUIRED",
        statusTimeline: [],
        modifiedBy: normalCustomer.id,
      })
      .returning();

    await db.insert(fcmTokens).values({
      token: `fcm-del-test-${suffix}`,
      userId: normalCustomer.id,
    });
    await db.insert(emailVerificationCodes).values({
      customerId: normalCustomer.id,
      email: normalEmail,
      purpose: "VERIFY_EMAIL",
      codeHash: "dummy-hash",
      expiresAt: new Date(Date.now() + 600_000),
    });

    clearCapturedTestEmails();
    const delRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${normalAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ deleteAccountToken: normalDeleteToken, password }),
      })
    );
    assert.equal(delRes.status, 200, "Expected 200 OK on account deletion");
    const delBody = await delRes.json();
    assert.equal(delBody.cancelledDraftCount, 1, "Expected 1 unpaid draft auto-cancelled");
    assert.ok(delBody.deletedAt, "Expected deletedAt ISO timestamp");
    assert.ok(
      getCapturedTestEmails().some(
        (e) =>
          e.to === normalEmail &&
          e.subject === "Your ParcelHub account has been deleted"
      ),
      "Expected post-deletion confirmation email to be sent to original email"
    );

    const scrubbedCustomer = await db.query.customers.findFirst({
      where: eq(customers.id, normalCustomer.id),
    });
    assert.ok(scrubbedCustomer?.deletedAt, "deletedAt should be set");
    assert.equal(scrubbedCustomer?.email, `deleted+${normalCustomer.id}@deleted.local`);
    assert.equal(scrubbedCustomer?.firstName, "Deleted");
    assert.equal(scrubbedCustomer?.lastName, "User");
    assert.equal(scrubbedCustomer?.phoneNumber, "");
    assert.equal(scrubbedCustomer?.mpin, null);
    assert.equal(scrubbedCustomer?.tokenVersion, normalCustomer.tokenVersion + 1);

    const updatedDraft = await db.query.orders.findFirst({
      where: eq(orders.id, draftOrder.id),
    });
    assert.equal(updatedDraft?.status, "CANCELLED");
    assert.equal(updatedDraft?.recipientName, "Deleted User");

    const preservedAudits = await db
      .select()
      .from(orderAudits)
      .where(eq(orderAudits.orderId, activeOrder.id));
    assert.equal(preservedAudits.length, 1, "order_audits financial row must be preserved");
    assert.equal(preservedAudits[0].cashDelta, 150);

    const remainingFcm = await db
      .select()
      .from(fcmTokens)
      .where(eq(fcmTokens.userId, normalCustomer.id));
    assert.equal(remainingFcm.length, 0, "FCM tokens must be purged");

    const remainingOtps = await db
      .select()
      .from(emailVerificationCodes)
      .where(eq(emailVerificationCodes.email, normalEmail));
    assert.equal(remainingOtps.length, 0, "OTP rows must be purged");
    console.log("   ✅ Soft-delete, PII scrub, draft auto-cancel, token purge, and audit preservation verified.");

    // 5. Old tokens & Realtime rejected
    console.log("5. Testing instant revocation of AUTH, REFRESH, and Realtime tokens...");
    const profileRes = await getProfile(
      new NextRequest("http://localhost:3000/api/v1/customer/profile", {
        method: "GET",
        headers: { Authorization: `Bearer ${normalAuthToken}` },
      })
    );
    assert.equal(profileRes.status, 404, "Deleted account profile should return 404");

    const refreshRes = await refreshCustomer(
      new NextRequest("http://localhost:3000/api/v1/customer/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: normalRefreshToken, mpin: "1234" }),
      })
    );
    assert.equal(refreshRes.status, 404, "Deleted account refresh should return 404");

    const realtimeRes = await issueRealtimeToken(
      new NextRequest("http://localhost:3000/api/v1/realtime/token", {
        method: "POST",
        headers: { Authorization: `Bearer ${normalAuthToken}` },
      })
    );
    assert.equal(realtimeRes.status, 401, "Deleted account realtime token should return 401");
    console.log("   ✅ AUTH, REFRESH, and Realtime tokens immediately rejected.");

    // 6. Non-blacklisted user can re-register with original email
    console.log("6. Testing re-registration allowed for non-blacklisted deleted user...");
    const reregRes = await registerCustomer(
      new NextRequest("http://localhost:3000/api/v1/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalEmail,
          firstName: "Juan",
          lastName: "Returned",
          phoneNumber: normalPhone,
          password: "NewPassword123!",
        }),
      })
    );
    assert.equal(reregRes.status, 201, "Expected 201 for non-blacklisted re-registration");
    const reregRow = await db.query.customers.findFirst({
      where: eq(customers.email, normalEmail),
      columns: { id: true },
    });
    if (reregRow) createdCustomerIds.push(reregRow.id);
    console.log("   ✅ Non-blacklisted user re-registered cleanly (201).");

    // 7. Blacklisted customer deletes account -> HMAC hash retained, re-registration blocked
    console.log("7. Testing blacklisted customer deletion & hashed blacklist re-registration block...");
    const bannedEmail = `delete-banned-${suffix}@parcelhub.test`;
    const bannedPhone = `0918${String(suffix).slice(-7)}`;
    createdHashes.push(
      hashBlacklistedEmail(bannedEmail),
      hashBlacklistedPhone(bannedPhone)
    );

    const [bannedCustomer] = await db
      .insert(customers)
      .values({
        email: bannedEmail,
        passwordHash,
        firstName: "Banned",
        lastName: "User",
        phoneNumber: bannedPhone,
        mpin: mpinHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
        blacklisted: true,
        blacklistReason: "Repeated fake receipts",
      })
      .returning();
    createdCustomerIds.push(bannedCustomer.id);

    const bannedAuthToken = await signAuthToken({
      userId: bannedCustomer.id,
      role: "CUSTOMER",
      email: bannedCustomer.email,
      tokenVersion: bannedCustomer.tokenVersion,
    });

    const bannedDeleteToken = await issueDeleteAccountToken(bannedAuthToken);
    const delBannedRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/v1/customer/account/delete", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bannedAuthToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ deleteAccountToken: bannedDeleteToken, password }),
      })
    );
    assert.equal(delBannedRes.status, 200, "Logged-in blacklisted user should be able to delete account");

    const blockedEmailReg = await registerCustomer(
      new NextRequest("http://localhost:3000/api/v1/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: bannedEmail,
          firstName: "Sneaky",
          lastName: "User",
          phoneNumber: "09190000001",
          password: "NewPassword123!",
        }),
      })
    );
    assert.equal(blockedEmailReg.status, 403, "Expected 403 when re-registering with blacklisted email");

    const blockedPhoneReg = await registerCustomer(
      new NextRequest("http://localhost:3000/api/v1/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: `fresh-email-${suffix}@parcelhub.test`,
          firstName: "Sneaky",
          lastName: "User",
          phoneNumber: bannedPhone,
          password: "NewPassword123!",
        }),
      })
    );
    assert.equal(blockedPhoneReg.status, 403, "Expected 403 when re-registering with blacklisted phone");
    console.log("   ✅ Blacklisted email & phone blocked via HMAC-SHA256 (403).");

    // 8. Admin unban-identifier restores eligibility + admin customers excludes deleted + blacklist rejects deleted
    console.log("8. Testing admin guards & POST /api/v1/admin/customers/unban-identifier...");
    const listRes = await listAdminCustomers(
      new NextRequest(
        `http://localhost:3000/api/v1/admin/customers?search=${encodeURIComponent(`deleted+${normalCustomer.id}`)}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${adminToken}` },
        }
      )
    );
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.customers.length, 0, "Deleted customer stub must be hidden from admin list");

    const modDeletedRes = await blacklistCustomer(
      new NextRequest(
        `http://localhost:3000/api/v1/admin/customers/${normalCustomer.id}/blacklist`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${adminToken}` },
        }
      ),
      { params: Promise.resolve({ id: normalCustomer.id }) }
    );
    assert.equal(modDeletedRes.status, 409, "Expected 409 when moderating deleted customer");

    const unbanRes = await unbanIdentifier(
      new NextRequest("http://localhost:3000/api/v1/admin/customers/unban-identifier", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: bannedEmail,
          phoneNumber: bannedPhone,
          reason: "Appeal approved",
        }),
      })
    );
    assert.equal(unbanRes.status, 200);
    const unbanBody = await unbanRes.json();
    assert.equal(unbanBody.removedCount, 2, "Expected both email & phone hashes removed");

    const afterUnbanReg = await registerCustomer(
      new NextRequest("http://localhost:3000/api/v1/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: bannedEmail,
          firstName: "Restored",
          lastName: "User",
          phoneNumber: bannedPhone,
          password: "NewPassword123!",
        }),
      })
    );
    assert.equal(afterUnbanReg.status, 201, "Expected 201 after admin unban-identifier");
    const restoredRow = await db.query.customers.findFirst({
      where: eq(customers.email, bannedEmail),
      columns: { id: true },
    });
    if (restoredRow) createdCustomerIds.push(restoredRow.id);
    console.log("   ✅ Admin directory filter, 409 moderation guard, and unban-identifier verified.");

    console.log("\n🎉 ALL V1 ACCOUNT DELETION & HASHED BLACKLIST TESTS PASSED!\n");
  } finally {
    if (origEmailEnabled === undefined) delete process.env.EMAIL_ENABLED;
    else process.env.EMAIL_ENABLED = origEmailEnabled;
    if (origEmailTestSink === undefined) delete process.env.EMAIL_TEST_SINK;
    else process.env.EMAIL_TEST_SINK = origEmailTestSink;
    if (origDevFixedOtp === undefined) delete process.env.DEV_FIXED_OTP;
    else process.env.DEV_FIXED_OTP = origDevFixedOtp;
    if (origDevDisableRateLimit === undefined) delete process.env.DEV_DISABLE_OTP_RATE_LIMIT;
    else process.env.DEV_DISABLE_OTP_RATE_LIMIT = origDevDisableRateLimit;
    clearCapturedTestEmails();

    if (createdHashes.length > 0) {
      await db
        .delete(blacklistedIdentifiers)
        .where(inArray(blacklistedIdentifiers.identifierHash, createdHashes));
    }
    if (createdCustomerIds.length > 0) {
      await db
        .delete(customers)
        .where(inArray(customers.id, createdCustomerIds));
    }
    if (createdAdminIds.length > 0) {
      await db
        .delete(adminActionLogs)
        .where(inArray(adminActionLogs.adminId, createdAdminIds));
      await db.delete(admins).where(inArray(admins.id, createdAdminIds));
    }
  }
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Account Deletion test failed:", err);
    process.exit(1);
  });
