import { NextRequest } from "next/server";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { blacklistedIdentifiers } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { recordAdminAction } from "@/app/lib/v1/audit";
import {
  hashBlacklistedEmail,
  hashBlacklistedPhone,
} from "@/app/lib/v1/blacklist-hash";
import { jsonError, jsonSuccess } from "@/app/lib/response";
import type {
  AdminUnbanIdentifierReq,
  AdminUnbanIdentifierRes,
} from "@/app/types/v1/api";

export async function POST(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  let body: AdminUnbanIdentifierReq;
  try {
    body = (await request.json()) as AdminUnbanIdentifierReq;
  } catch {
    return jsonError("Invalid request body", 400);
  }

  const email = body?.email?.trim() || "";
  const phoneNumber = body?.phoneNumber?.trim() || "";
  const reason = body?.reason?.trim() || null;

  if (!email && !phoneNumber) {
    return jsonError(
      "Provide at least an email or phoneNumber to unban",
      400
    );
  }

  try {
    const hashesToRemove: string[] = [];
    const identifierTypes: ("EMAIL" | "PHONE")[] = [];

    if (email) {
      hashesToRemove.push(hashBlacklistedEmail(email));
      identifierTypes.push("EMAIL");
    }
    if (phoneNumber) {
      hashesToRemove.push(hashBlacklistedPhone(phoneNumber));
      identifierTypes.push("PHONE");
    }

    const removed = await db
      .delete(blacklistedIdentifiers)
      .where(inArray(blacklistedIdentifiers.identifierHash, hashesToRemove))
      .returning({
        id: blacklistedIdentifiers.id,
        identifierType: blacklistedIdentifiers.identifierType,
      });

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "IDENTIFIER_UNBANNED",
      targetType: "BLACKLISTED_IDENTIFIER",
      targetId: removed[0]?.id ?? null,
      details: {
        identifierTypes,
        removedCount: removed.length,
        reason,
      },
    });

    const response: AdminUnbanIdentifierRes = {
      statusMessage:
        removed.length > 0
          ? "Blacklisted identifier(s) removed"
          : "No matching blacklisted identifier found",
      removedCount: removed.length,
    };

    return jsonSuccess(response);
  } catch (err: unknown) {
    console.error("[Admin Unban Identifier Error]:", err);
    return jsonError(
      "Failed to unban identifier",
      500,
      "Internal Server Error"
    );
  }
}
