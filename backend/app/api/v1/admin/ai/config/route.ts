import { NextRequest } from "next/server";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
} from "@/app/lib/v1/admin-auth";
import {
  getAiRuntimeConfig,
  updateAiRuntimeConfig,
  type AiRuntimeConfig,
} from "@/app/lib/v1/ai-config";
import { recordAdminAction } from "@/app/lib/v1/audit";
import { jsonError, jsonSuccess } from "@/app/lib/response";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const config = await getAiRuntimeConfig();
    return jsonSuccess({ config });
  } catch (err: unknown) {
    console.error("[Admin AI Config GET Error]:", err);
    return jsonError("Failed to load AI settings", 500, "Internal Server Error");
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  try {
    const body = (await request.json()) as Partial<Omit<AiRuntimeConfig, "updatedAt">>;

    if (
      body.trackingIdMode !== undefined &&
      !["none", "present", "unique", "strict"].includes(body.trackingIdMode)
    ) {
      return jsonError("Invalid trackingIdMode", 400);
    }

    if (
      body.usdToPhpRate !== undefined &&
      (typeof body.usdToPhpRate !== "number" || !Number.isFinite(body.usdToPhpRate) || body.usdToPhpRate <= 0)
    ) {
      return jsonError("usdToPhpRate must be a positive number", 400);
    }

    if (
      body.rateLimitPerMinute !== undefined &&
      (typeof body.rateLimitPerMinute !== "number" || body.rateLimitPerMinute < 1 || body.rateLimitPerMinute > 120)
    ) {
      return jsonError("rateLimitPerMinute must be between 1 and 120", 400);
    }

    if (
      body.routingMode !== undefined &&
      !["normal", "nitro", "flex"].includes(body.routingMode)
    ) {
      return jsonError("Invalid routingMode", 400);
    }

    if (
      body.reasoningEffort !== undefined &&
      !["max", "xhigh", "high", "medium", "low", "minimal", "none"].includes(body.reasoningEffort)
    ) {
      return jsonError("Invalid reasoningEffort", 400);
    }

    if (
      body.providerOnly !== undefined &&
      (!Array.isArray(body.providerOnly) || !body.providerOnly.every((p) => typeof p === "string"))
    ) {
      return jsonError("providerOnly must be an array of strings", 400);
    }

    const updated = await updateAiRuntimeConfig(body);

    await recordAdminAction({
      adminId: auth.admin.id,
      action: "AI_CONFIG_UPDATED",
      targetType: "APP_CONFIG",
      targetId: "aiConfig",
      details: body as Record<string, unknown>,
    });

    return jsonSuccess({
      statusMessage: "AI settings updated",
      config: updated,
    });
  } catch (err: unknown) {
    console.error("[Admin AI Config PATCH Error]:", err);
    return jsonError("Failed to update AI settings", 500, "Internal Server Error");
  }
}
