import crypto from "node:crypto";
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  blacklistedIdentifiers,
  customers,
  emailVerificationCodes,
  fcmTokens,
  orders,
} from "@/db/schema";
import {
  authenticateCustomerRequest,
  customerAuthErrorResponse,
} from "@/app/lib/v1/auth";
import { verifyV1Token } from "@/app/lib/v1/jwt";
import {
  AUTO_CANCEL_DRAFT_STATUSES,
  activeOrdersBlockedResponse,
  getCustomerBlockingOrderCounts,
} from "@/app/lib/v1/account-deletion";
import { sendAccountDeletedEmail } from "@/app/lib/v1/email";
import { recordOrderAudit } from "@/app/lib/v1/audit";
import {
  hashBlacklistedEmail,
  hashBlacklistedPhone,
} from "@/app/lib/v1/blacklist-hash";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type {
  CustomerDeleteAccountReq,
  CustomerDeleteAccountRes,
} from "@/app/types/v1/api";

export async function POST(request: NextRequest) {
  const auth = await authenticateCustomerRequest(request);
  if (!auth.session || !auth.customer) {
    return customerAuthErrorResponse(auth);
  }

  let body: CustomerDeleteAccountReq;
  try {
    body = (await request.json()) as CustomerDeleteAccountReq;
  } catch {
    return jsonError("Invalid request body", 400);
  }

  const deleteAccountToken =
    typeof body?.deleteAccountToken === "string" ? body.deleteAccountToken.trim() : "";
  if (!deleteAccountToken) {
    return jsonError(
      "Email verification is required before deleting your account",
      400,
      "MissingDeleteToken"
    );
  }

  const password = typeof body?.password === "string" ? body.password : "";
  if (!password) {
    return jsonError("Password is required to delete your account", 400);
  }

  const { payload: deleteTokenPayload, error: deleteTokenError } = await verifyV1Token(
    deleteAccountToken,
    "ACCOUNT_DELETION"
  );
  if (
    !deleteTokenPayload ||
    deleteTokenError ||
    deleteTokenPayload.userId !== auth.customer.id
  ) {
    return jsonError(
      "Your email verification session has expired. Please request a new code.",
      401,
      "InvalidDeleteToken"
    );
  }

  try {
    const customerRow = await db.query.customers.findFirst({
      where: and(
        eq(customers.id, auth.customer.id),
        isNull(customers.deletedAt)
      ),
      columns: {
        id: true,
        email: true,
        firstName: true,
        phoneNumber: true,
        passwordHash: true,
        tokenVersion: true,
        blacklisted: true,
        blacklistReason: true,
      },
    });

    if (!customerRow) {
      return jsonError("Account not found", 404, "Not Found");
    }

    if ((deleteTokenPayload.tv ?? 0) !== customerRow.tokenVersion) {
      return jsonError(
        "Your email verification session has expired. Please request a new code.",
        401,
        "InvalidDeleteToken"
      );
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      customerRow.passwordHash
    );
    if (!isPasswordValid) {
      return jsonError("Incorrect password", 401, "InvalidCredentials");
    }

    const originalEmail = customerRow.email;
    const originalFirstName = customerRow.firstName;

    const now = new Date();
    const nowIso = now.toISOString();

    type TxOutcome =
      | { kind: "NOT_FOUND" }
      | { kind: "BLOCKED"; activeOrders: number; pendingRefunds: number }
      | { kind: "DELETED"; cancelledDraftCount: number };

    const outcome = await db.transaction(async (tx: typeof db): Promise<TxOutcome> => {
      // Re-verify inside transaction to guard against concurrent deletion requests
      const locked = await tx.query.customers.findFirst({
        where: and(
          eq(customers.id, customerRow.id),
          isNull(customers.deletedAt)
        ),
        columns: {
          id: true,
          email: true,
          phoneNumber: true,
          blacklisted: true,
          blacklistReason: true,
        },
      });

      if (!locked) {
        return { kind: "NOT_FOUND" };
      }

      // 1. Check for unsettled orders (active parcels or unrefunded paid cancellations)
      const { activeOrders, pendingRefunds } = await getCustomerBlockingOrderCounts(
        locked.id,
        tx
      );

      if (activeOrders > 0 || pendingRefunds > 0) {
        return { kind: "BLOCKED", activeOrders, pendingRefunds };
      }

      // 2. Auto-cancel unpaid drafts (zero cash collected)
      const timelineEntry = {
        status: "CANCELLED" as const,
        timestamp: nowIso,
        message: "Order cancelled automatically because customer account was deleted.",
      };

      const cancelledDrafts = await tx
        .update(orders)
        .set({
          status: "CANCELLED",
          modifiedBy: locked.id,
          cancelledBy: locked.id,
          cancelledByRole: "CUSTOMER",
          cancelReasonCode: "OTHER",
          cancelReason: "Account deleted by customer",
          cancelledAt: now,
          statusTimeline: sql`${orders.statusTimeline} || ${JSON.stringify([timelineEntry])}::jsonb`,
        })
        .where(
          and(
            eq(orders.customerId, locked.id),
            inArray(orders.status, AUTO_CANCEL_DRAFT_STATUSES)
          )
        )
        .returning({ id: orders.id });

      for (const draft of cancelledDrafts) {
        await recordOrderAudit(
          {
            orderId: draft.id,
            action: "CANCELLED",
            actorId: locked.id,
            actorRole: "CUSTOMER",
            fromStatus: "PAYMENT_REQUIRED",
            toStatus: "CANCELLED",
            cashDelta: 0,
            metadata: { reason: "ACCOUNT_DELETED" },
          },
          tx
        );
      }

      // 3. If blacklisted, retain non-reversible HMAC hashes before scrubbing PII
      if (locked.blacklisted) {
        const identifiersToInsert: Array<{
          identifierType: "EMAIL" | "PHONE";
          identifierHash: string;
          reason: string | null;
        }> = [
          {
            identifierType: "EMAIL",
            identifierHash: hashBlacklistedEmail(locked.email),
            reason: locked.blacklistReason ?? "Blacklisted prior to account deletion",
          },
        ];

        if (locked.phoneNumber.trim()) {
          identifiersToInsert.push({
            identifierType: "PHONE",
            identifierHash: hashBlacklistedPhone(locked.phoneNumber),
            reason: locked.blacklistReason ?? "Blacklisted prior to account deletion",
          });
        }

        await tx
          .insert(blacklistedIdentifiers)
          .values(identifiersToInsert)
          .onConflictDoNothing({
            target: blacklistedIdentifiers.identifierHash,
          });
      }

      // 4. Scrub recipientName PII on historical orders (keep financial/audit fields intact)
      await tx
        .update(orders)
        .set({ recipientName: "Deleted User" })
        .where(eq(orders.customerId, locked.id));

      // 5. Anonymize customer PII, revoke all JWTs, and mark deletedAt
      const unusablePasswordHash = `!DELETED:${crypto.randomBytes(16).toString("hex")}`;
      await tx
        .update(customers)
        .set({
          email: `deleted+${locked.id}@deleted.local`,
          passwordHash: unusablePasswordHash,
          firstName: "Deleted",
          lastName: "User",
          middleInitial: null,
          phoneNumber: "",
          mpin: null,
          emailVerified: false,
          emailVerifiedAt: null,
          tokenVersion: sql`${customers.tokenVersion} + 1`,
          deletedAt: now,
          updatedAt: now,
        })
        .where(eq(customers.id, locked.id));

      // 6. Purge push notification tokens and OTP email history
      await tx.delete(fcmTokens).where(eq(fcmTokens.userId, locked.id));
      await tx
        .delete(emailVerificationCodes)
        .where(
          or(
            eq(emailVerificationCodes.customerId, locked.id),
            eq(emailVerificationCodes.email, locked.email)
          )
        );

      return {
        kind: "DELETED",
        cancelledDraftCount: cancelledDrafts.length,
      };
    });

    if (outcome.kind === "NOT_FOUND") {
      return jsonError("Account not found", 404, "Not Found");
    }

    if (outcome.kind === "BLOCKED") {
      return activeOrdersBlockedResponse({
        activeOrders: outcome.activeOrders,
        pendingRefunds: outcome.pendingRefunds,
      });
    }

    // Best-effort post-deletion confirmation email to the original address captured pre-anonymization
    try {
      await sendAccountDeletedEmail({
        to: originalEmail,
        firstName: originalFirstName,
      });
    } catch (emailErr) {
      console.warn("[Customer Delete Account Confirmation Email Warning]:", emailErr);
    }

    const response: CustomerDeleteAccountRes = {
      statusMessage: "Your account has been permanently deleted.",
      deletedAt: nowIso,
      cancelledDraftCount: outcome.cancelledDraftCount,
    };

    return jsonSuccess(response);
  } catch (err: unknown) {
    console.error("[Customer Delete Account Error]:", err);
    return jsonError(
      "Unable to delete account. Please try again.",
      500,
      "Internal Server Error"
    );
  }
}
