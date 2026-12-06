import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appConfig } from "@/db/schema";
import type { AiTrackingIdMode } from "@/app/types/v1/api";

export const AI_CONFIG_KEY = "aiConfig";
export const DEFAULT_USD_TO_PHP_RATE = 63.75;

export type AiRoutingMode = "normal" | "nitro" | "flex";

export interface AiRuntimeConfig {
  aiVerificationEnabled: boolean;
  trackingIdMode: AiTrackingIdMode;
  model: string;
  routingMode: AiRoutingMode;
  providerOnly: string[];
  allowFallbacks: boolean;
  reasoningEnabled: boolean;
  reasoningEffort: "max" | "xhigh" | "high" | "medium" | "low" | "minimal" | "none";
  rateLimitPerMinute: number;
  usdToPhpRate: number;
  updatedAt: string | null;
}

const CACHE_TTL_MS = 30_000;
let cachedConfig: { value: AiRuntimeConfig; expiresAt: number } | null = null;

function buildEnvDefaultConfig(): AiRuntimeConfig {
  const rawMode = process.env.AI_TRACKING_ID_MODE?.trim().toLowerCase();
  const trackingIdMode: AiTrackingIdMode =
    rawMode === "none" || rawMode === "present" || rawMode === "unique" || rawMode === "strict"
      ? rawMode
      : "present";

  const onlyRaw = process.env.OPENROUTER_PROVIDER_ONLY?.trim();
  const providerOnly = onlyRaw
    ? onlyRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const allowFallbacksRaw = process.env.OPENROUTER_ALLOW_FALLBACKS?.trim().toLowerCase();
  const allowFallbacks = allowFallbacksRaw === "true";

  const reasoningEnabled = process.env.OPENROUTER_REASONING_ENABLED?.trim().toLowerCase() === "true";
  const effortRaw = process.env.OPENROUTER_REASONING_EFFORT?.trim().toLowerCase();
  const validEfforts = ["max", "xhigh", "high", "medium", "low", "minimal", "none"] as const;
  const reasoningEffort = validEfforts.includes(effortRaw as (typeof validEfforts)[number])
    ? (effortRaw as AiRuntimeConfig["reasoningEffort"])
    : "none";

  const routingRaw = process.env.OPENROUTER_ROUTING_MODE?.trim().toLowerCase();
  const routingMode: AiRoutingMode =
    routingRaw === "nitro" || routingRaw === "flex" ? routingRaw : "normal";

  const rateRaw = parseInt(process.env.AI_RATE_LIMIT_MAX_PER_MINUTE ?? "", 10);
  const rateLimitPerMinute = Number.isFinite(rateRaw) && rateRaw > 0 ? rateRaw : 5;

  return {
    aiVerificationEnabled: process.env.AI_VERIFICATION === "true",
    trackingIdMode,
    model: process.env.OPENROUTER_MODEL?.trim() || "",
    routingMode,
    providerOnly,
    allowFallbacks,
    reasoningEnabled,
    reasoningEffort,
    rateLimitPerMinute,
    usdToPhpRate: DEFAULT_USD_TO_PHP_RATE,
    updatedAt: null,
  };
}

export function invalidateAiConfigCache(): void {
  cachedConfig = null;
}

export async function getAiRuntimeConfig(): Promise<AiRuntimeConfig> {
  const now = Date.now();
  if (cachedConfig && cachedConfig.expiresAt > now) {
    return cachedConfig.value;
  }

  const defaults = buildEnvDefaultConfig();
  try {
    const row = await db.query.appConfig.findFirst({
      where: eq(appConfig.key, AI_CONFIG_KEY),
    });

    if (row && row.value && typeof row.value === "object") {
      const stored = row.value as Partial<AiRuntimeConfig>;
      const merged: AiRuntimeConfig = {
        aiVerificationEnabled:
          typeof stored.aiVerificationEnabled === "boolean"
            ? stored.aiVerificationEnabled
            : defaults.aiVerificationEnabled,
        trackingIdMode:
          stored.trackingIdMode && ["none", "present", "unique", "strict"].includes(stored.trackingIdMode)
            ? stored.trackingIdMode
            : defaults.trackingIdMode,
        model: typeof stored.model === "string" ? stored.model.trim() : defaults.model,
        routingMode:
          stored.routingMode && ["normal", "nitro", "flex"].includes(stored.routingMode)
            ? stored.routingMode
            : defaults.routingMode,
        providerOnly: Array.isArray(stored.providerOnly)
          ? stored.providerOnly.filter((s): s is string => typeof s === "string" && s.trim().length > 0)
          : defaults.providerOnly,
        allowFallbacks:
          typeof stored.allowFallbacks === "boolean" ? stored.allowFallbacks : defaults.allowFallbacks,
        reasoningEnabled:
          typeof stored.reasoningEnabled === "boolean" ? stored.reasoningEnabled : defaults.reasoningEnabled,
        reasoningEffort: stored.reasoningEffort ?? defaults.reasoningEffort,
        rateLimitPerMinute:
          typeof stored.rateLimitPerMinute === "number" && stored.rateLimitPerMinute > 0
            ? Math.round(stored.rateLimitPerMinute)
            : defaults.rateLimitPerMinute,
        usdToPhpRate:
          typeof stored.usdToPhpRate === "number" && Number.isFinite(stored.usdToPhpRate) && stored.usdToPhpRate > 0
            ? stored.usdToPhpRate
            : defaults.usdToPhpRate,
        updatedAt: row.updatedAt.toISOString(),
      };
      cachedConfig = { value: merged, expiresAt: now + CACHE_TTL_MS };
      return merged;
    }
  } catch (err) {
    console.error("[getAiRuntimeConfig] Falling back to env defaults:", err);
  }

  cachedConfig = { value: defaults, expiresAt: now + CACHE_TTL_MS };
  return defaults;
}

export async function updateAiRuntimeConfig(
  patch: Partial<Omit<AiRuntimeConfig, "updatedAt">>
): Promise<AiRuntimeConfig> {
  const current = await getAiRuntimeConfig();
  const next: Omit<AiRuntimeConfig, "updatedAt"> = {
    aiVerificationEnabled:
      typeof patch.aiVerificationEnabled === "boolean"
        ? patch.aiVerificationEnabled
        : current.aiVerificationEnabled,
    trackingIdMode: patch.trackingIdMode ?? current.trackingIdMode,
    model: typeof patch.model === "string" ? patch.model.trim() : current.model,
    routingMode: patch.routingMode ?? current.routingMode,
    providerOnly: Array.isArray(patch.providerOnly) ? patch.providerOnly : current.providerOnly,
    allowFallbacks:
      typeof patch.allowFallbacks === "boolean" ? patch.allowFallbacks : current.allowFallbacks,
    reasoningEnabled:
      typeof patch.reasoningEnabled === "boolean" ? patch.reasoningEnabled : current.reasoningEnabled,
    reasoningEffort: patch.reasoningEffort ?? current.reasoningEffort,
    rateLimitPerMinute:
      typeof patch.rateLimitPerMinute === "number" && patch.rateLimitPerMinute > 0
        ? Math.round(patch.rateLimitPerMinute)
        : current.rateLimitPerMinute,
    usdToPhpRate:
      typeof patch.usdToPhpRate === "number" && Number.isFinite(patch.usdToPhpRate) && patch.usdToPhpRate > 0
        ? Number(patch.usdToPhpRate.toFixed(4))
        : current.usdToPhpRate,
  };

  const now = new Date();
  await db
    .insert(appConfig)
    .values({
      key: AI_CONFIG_KEY,
      value: next,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: appConfig.key,
      set: {
        value: next,
        updatedAt: now,
      },
    });

  const result: AiRuntimeConfig = {
    ...next,
    updatedAt: now.toISOString(),
  };
  cachedConfig = { value: result, expiresAt: Date.now() + CACHE_TTL_MS };
  return result;
}
