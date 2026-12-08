"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AdminShell } from "../_admin/AdminShell";
import { adminFetch, AdminApiError } from "../_admin/api";
import { fmtAiOutcome, fmtDateTime, fmtPhp } from "../_admin/formatters";

interface AiConfig {
  aiVerificationEnabled: boolean;
  trackingIdMode: "none" | "present" | "unique" | "strict";
  model: string;
  routingMode: "normal" | "nitro" | "flex";
  providerOnly: string[];
  allowFallbacks: boolean;
  reasoningEnabled: boolean;
  reasoningEffort: "max" | "xhigh" | "high" | "medium" | "low" | "minimal" | "none";
  rateLimitPerMinute: number;
  usdToPhpRate: number;
}

interface AiLogsRes {
  summary: {
    totalScans: number;
    passedScans: number;
    accuracyPercent: number;
    totalCostUsd: number;
    totalCostPhp: number;
    usdToPhpRate: number;
    avgLatencyMs: number;
  };
  platformBreakdown: Array<{
    platform: string;
    total: number;
    passed: number;
    accuracy: number;
  }>;
  logs: Array<{
    id: string;
    customerName: string;
    outcome: string;
    sourceApp: string;
    costPhp: number;
    latencyMs: number;
    createdAt: string;
  }>;
}

export default function AiPage() {
  const [config, setConfig] = useState<AiConfig | null>(null);
  const [logsData, setLogsData] = useState<AiLogsRes | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [cfgRes, logsRes] = await Promise.all([
        adminFetch<{ config: AiConfig }>("/api/v1/admin/ai/config"),
        adminFetch<AiLogsRes>("/api/v1/admin/ai/logs"),
      ]);
      setConfig(cfgRes.config);
      setLogsData(logsRes);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load AI data");
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAll();
    });
    return () => {
      active = false;
    };
  }, [loadAll]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await adminFetch("/api/v1/admin/ai/config", {
        method: "PATCH",
        body: JSON.stringify(config),
      });
      setMessage("Settings saved");
      await loadAll();
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell title="AI Scanning">
      {error && <p className="text-sm text-rose-600 mb-4 font-medium">{error}</p>}
      {message && <p className="text-sm text-emerald-600 mb-4 font-medium">{message}</p>}

      {/* Summary Strip */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden mb-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Total Scans</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">
              {logsData ? logsData.summary.totalScans.toLocaleString() : "—"}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Verification Rate</p>
            <p className="text-xl font-semibold text-emerald-600 mt-1">
              {logsData ? `${logsData.summary.accuracyPercent}%` : "—"}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">
              Total Cost (₱{logsData?.summary.usdToPhpRate ?? 63.75}/USD)
            </p>
            <p className="text-xl font-semibold text-[#215cd4] mt-1">
              {logsData ? fmtPhp(logsData.summary.totalCostPhp) : "—"}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Average Speed</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">
              {logsData ? `${(logsData.summary.avgLatencyMs / 1000).toFixed(2)}s` : "—"}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Accuracy by Platform Bar Chart */}
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">
            Accuracy by Platform
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Verified vs. rejected screenshots across shopping apps
          </p>
          <div className="space-y-4">
            {(logsData?.platformBreakdown ?? []).map((p) => (
              <div key={p.platform}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-900">{p.platform}</span>
                  <span className="text-xs text-slate-500">
                    {p.accuracy}% · {p.passed}/{p.total}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    className="bg-[#215cd4] transition-all"
                    style={{ width: `${p.accuracy}%` }}
                  />
                  {p.total > 0 && p.accuracy < 100 && (
                    <div
                      className="bg-rose-400/70 transition-all"
                      style={{ width: `${100 - p.accuracy}%` }}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* AI Settings Form */}
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Scanning Settings
          </h2>
          {config ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Enable AI Screenshot Scanning
                  </p>
                  <p className="text-xs text-slate-500">
                    Automatically verify customer parcel screenshots
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={config.aiVerificationEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, aiVerificationEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#215cd4] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Tracking ID Rule
                  </label>
                  <select
                    value={config.trackingIdMode}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        trackingIdMode: e.target.value as AiConfig["trackingIdMode"],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#215cd4]"
                  >
                    <option value="none">Optional</option>
                    <option value="present">Must be visible</option>
                    <option value="unique">Must be unique</option>
                    <option value="strict">Strict lock</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    USD to PHP Rate (₱)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={config.usdToPhpRate}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        usdToPhpRate: parseFloat(e.target.value) || 63.75,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Vision Model
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. tencent/hy4-flash"
                    value={config.model}
                    onChange={(e) => setConfig({ ...config, model: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Max Scans / Minute
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={config.rateLimitPerMinute}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        rateLimitPerMinute: parseInt(e.target.value, 10) || 5,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Routing Mode
                  </label>
                  <select
                    value={config.routingMode}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        routingMode: e.target.value as AiConfig["routingMode"],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#215cd4]"
                  >
                    <option value="normal">Normal (Default)</option>
                    <option value="nitro">Nitro (Speed)</option>
                    <option value="flex">Flex (Cost / Floor)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Allowed Providers (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. tencent/fp8"
                    value={config.providerOnly.join(", ")}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        providerOnly: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.allowFallbacks}
                    onChange={(e) =>
                      setConfig({ ...config, allowFallbacks: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#215cd4] cursor-pointer"
                  />
                  Allow Provider Fallbacks
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.reasoningEnabled}
                    onChange={(e) =>
                      setConfig({ ...config, reasoningEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#215cd4] cursor-pointer"
                  />
                  Enable Reasoning
                </label>
              </div>

              {config.reasoningEnabled && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Reasoning Effort
                  </label>
                  <select
                    value={config.reasoningEffort}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        reasoningEffort: e.target.value as AiConfig["reasoningEffort"],
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#215cd4]"
                  >
                    <option value="none">None</option>
                    <option value="minimal">Minimal</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="xhigh">Extra High (xhigh)</option>
                    <option value="max">Max</option>
                  </select>
                </div>
              )}

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-[#215cd4] hover:bg-[#1a4bb3] text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-slate-500">Loading settings...</p>
          )}
        </section>
      </div>

      {/* Recent Scan Logs */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Recent Scans</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Customer</th>
                <th className="py-3 px-6">Platform</th>
                <th className="py-3 px-6">Result</th>
                <th className="py-3 px-6">Cost</th>
                <th className="py-3 px-6 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {!logsData || logsData.logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    No AI scans logged yet.
                  </td>
                </tr>
              ) : (
                logsData.logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {l.customerName}
                    </td>
                    <td className="py-3.5 px-6 capitalize text-slate-600">
                      {l.sourceApp === "unknown" ? "Other" : l.sourceApp}
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`text-xs font-medium ${
                          l.outcome === "OK" ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {fmtAiOutcome(l.outcome)}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">
                      {fmtPhp(l.costPhp)}
                    </td>
                    <td className="py-3.5 px-6 text-right text-slate-500">
                      {fmtDateTime(l.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
