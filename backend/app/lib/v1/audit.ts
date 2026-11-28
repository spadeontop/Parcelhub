import { db } from "@/db";
import {
  adminActionLogs,
  orderAudits,
  type AdminActionType,
  type OrderAuditAction,
} from "@/db/schema";
import type { OrderActorRole, OrderStatus } from "@/app/types/v1/api";

export interface RecordOrderAuditInput {
  orderId: string;
  action: OrderAuditAction;
  actorId: string;
  actorRole: OrderActorRole | "ADMIN";
  fromStatus?: OrderStatus | null;
  toStatus: OrderStatus;
  cashDelta?: number;
  metadata?: Record<string, unknown> | null;
}

export interface RecordAdminActionInput {
  adminId: string | null;
  action: AdminActionType;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown> | null;
}

/**
 * Records an immutable order lifecycle / cash-ledger audit event.
 * Never throws so primary order workflows are never disrupted by audit logging.
 */
export async function recordOrderAudit(
  input: RecordOrderAuditInput,
  executor: typeof db = db
): Promise<void> {
  try {
    await executor.insert(orderAudits).values({
      orderId: input.orderId,
      action: input.action,
      actorId: input.actorId,
      actorRole: input.actorRole,
      fromStatus: input.fromStatus ?? null,
      toStatus: input.toStatus,
      cashDelta: input.cashDelta ?? 0,
      metadata: input.metadata ?? null,
    });
  } catch (err) {
    console.error("[recordOrderAudit] Failed to write order audit:", err);
  }
}

/**
 * Records an immutable admin management action.
 * Never throws so primary admin mutations remain resilient.
 */
export async function recordAdminAction(
  input: RecordAdminActionInput,
  executor: typeof db = db
): Promise<void> {
  try {
    await executor.insert(adminActionLogs).values({
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      details: input.details ?? null,
    });
  } catch (err) {
    console.error("[recordAdminAction] Failed to write admin action log:", err);
  }
}
