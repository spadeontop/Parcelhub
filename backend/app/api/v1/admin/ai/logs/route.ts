import { NextRequest } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { aiVerificationLogs, customers } from "@/db/schema";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import { getAiRuntimeConfig } from "@/app/lib/v1/ai-config";
import { jsonError, jsonSuccess } from "@/app/lib/response";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10) || 25));
    const offset = (page - 1) * limit;

    const [config, allLogs, pagedRows, countRows] = await Promise.all([
      getAiRuntimeConfig(),
      db
        .select({
          outcome: aiVerificationLogs.outcome,
          sourceApp: aiVerificationLogs.sourceApp,
          costUsd: aiVerificationLogs.costUsd,
          latencyMs: aiVerificationLogs.latencyMs,
        })
        .from(aiVerificationLogs),
      db
        .select({
          id: aiVerificationLogs.id,
          orderId: aiVerificationLogs.orderId,
          customerId: aiVerificationLogs.customerId,
          customerFirstName: customers.firstName,
          customerLastName: customers.lastName,
          outcome: aiVerificationLogs.outcome,
          trackingIdMode: aiVerificationLogs.trackingIdMode,
          sourceApp: aiVerificationLogs.sourceApp,
          model: aiVerificationLogs.model,
          totalTokens: aiVerificationLogs.totalTokens,
          costUsd: aiVerificationLogs.costUsd,
          latencyMs: aiVerificationLogs.latencyMs,
          errorReason: aiVerificationLogs.errorReason,
          createdAt: aiVerificationLogs.createdAt,
        })
        .from(aiVerificationLogs)
        .leftJoin(customers, eq(aiVerificationLogs.customerId, customers.id))
        .orderBy(desc(aiVerificationLogs.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(aiVerificationLogs),
    ]);

    const totalScans = allLogs.length;
    let passedScans = 0;
    let totalCostUsd = 0;
    let totalLatency = 0;

    const platformStats: Record<string, { platform: string; total: number; passed: number; accuracy: number }> = {
      shopee: { platform: "Shopee", total: 0, passed: 0, accuracy: 0 },
      lazada: { platform: "Lazada", total: 0, passed: 0, accuracy: 0 },
      tiktok: { platform: "TikTok", total: 0, passed: 0, accuracy: 0 },
      unknown: { platform: "Other", total: 0, passed: 0, accuracy: 0 },
    };

    for (const log of allLogs) {
      const ok = log.outcome === "OK";
      if (ok) passedScans += 1;
      totalCostUsd += Number(log.costUsd) || 0;
      totalLatency += Number(log.latencyMs) || 0;

      const key = log.sourceApp in platformStats ? log.sourceApp : "unknown";
      platformStats[key].total += 1;
      if (ok) platformStats[key].passed += 1;
    }

    const platformBreakdown = Object.values(platformStats).map((p) => ({
      ...p,
      accuracy: p.total > 0 ? Math.round((p.passed / p.total) * 100) : 0,
    }));

    const total = Number(countRows[0]?.count ?? 0);

    return jsonSuccess({
      summary: {
        totalScans,
        passedScans,
        accuracyPercent: totalScans > 0 ? Math.round((passedScans / totalScans) * 100) : 0,
        totalCostUsd,
        totalCostPhp: totalCostUsd * config.usdToPhpRate,
        usdToPhpRate: config.usdToPhpRate,
        avgLatencyMs: totalScans > 0 ? Math.round(totalLatency / totalScans) : 0,
      },
      platformBreakdown,
      logs: pagedRows.map((r: (typeof pagedRows)[number]) => ({
        id: r.id,
        orderId: r.orderId,
        customerName: `${r.customerFirstName ?? ""} ${r.customerLastName ?? ""}`.trim() || "Customer",
        outcome: r.outcome,
        trackingIdMode: r.trackingIdMode,
        sourceApp: r.sourceApp,
        model: r.model,
        totalTokens: r.totalTokens,
        costUsd: r.costUsd,
        costPhp: (Number(r.costUsd) || 0) * config.usdToPhpRate,
        latencyMs: r.latencyMs,
        errorReason: r.errorReason,
        createdAt: r.createdAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err: unknown) {
    console.error("[Admin AI Logs Error]:", err);
    return jsonError("Failed to fetch AI scan logs", 500, "Internal Server Error");
  }
}
