"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "./_admin/AdminShell";
import { adminFetch } from "./_admin/api";
import { Sparkline } from "./_admin/Sparkline";
import {
  fmtAdminAction,
  fmtAuditAction,
  fmtPhpCompact,
  fmtRelative,
} from "./_admin/formatters";

type DashboardRange = "24h" | "7d" | "8w" | "6m";

const RANGE_OPTIONS: Array<{ value: DashboardRange; label: string; trendLabel: string }> = [
  { value: "24h", label: "24H", trendLabel: "24-hour trend" },
  { value: "7d", label: "7D", trendLabel: "7-day trend" },
  { value: "8w", label: "8W", trendLabel: "8-week trend" },
  { value: "6m", label: "6M", trendLabel: "6-month trend" },
];

interface DashboardData {
  kpis: {
    range?: DashboardRange;
    todayNetCash: { value: number; series: number[] };
    grossOrderVolume: { value: number; series: number[] };
    parcelsInHub: { value: number; series: number[] };
    parcelsClaimed: { value: number; series: number[] };
    labels: string[];
  };
  statusCounts: Record<string, number>;
  totalOrders: number;
  directorySummary: {
    totalStaff: number;
    activeStaff: number;
    totalCustomers: number;
    restrictedCustomers: number;
  };
  recentActivity: Array<{
    id: string;
    kind: "ORDER_AUDIT" | "ADMIN_ACTION";
    action: string;
    actorName: string;
    cashDelta?: number;
    createdAt: string;
  }>;
}

export default function DashboardPage() {
  const [range, setRange] = useState<DashboardRange>("7d");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadingRange, setLoadingRange] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setLoadingRange(true);
      adminFetch<DashboardData>(`/api/v1/admin/dashboard?range=${range}`)
        .then((res) => {
          if (active) {
            setData(res);
            setError(null);
          }
        })
        .catch((err) => {
          if (active) setError(err.message || "Failed to load dashboard");
        })
        .finally(() => {
          if (active) setLoadingRange(false);
        });
    });
    return () => {
      active = false;
    };
  }, [range]);

  const activeRangeMeta =
    RANGE_OPTIONS.find((opt) => opt.value === range) ?? RANGE_OPTIONS[1];

  const incomingCount =
    (data?.statusCounts.PENDING_INITIALIZATION ?? 0) +
    (data?.statusCounts.PAYMENT_REQUIRED ?? 0);
  const inHubCount =
    (data?.statusCounts.AWAITING_PARCEL ?? 0) +
    (data?.statusCounts.READY_TO_CLAIM ?? 0);
  const completedCount =
    (data?.statusCounts.CLAIMED ?? 0) +
    (data?.statusCounts.CANCELLED ?? 0) +
    (data?.statusCounts.REFUNDED ?? 0);
  const totalOrders = Math.max(1, data?.totalOrders ?? 0);

  return (
    <AdminShell title="Dashboard">
      {error && (
        <p className="text-sm text-rose-600 mb-6 font-medium">{error}</p>
      )}

      {/* Unified 2x2 Divided KPI Card */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden mb-6">
        <div className="px-6 py-3 border-b border-slate-100 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500">
            Overview · {activeRangeMeta.trendLabel}
          </span>
          <div className="inline-flex items-center rounded-lg bg-slate-100/90 p-0.5">
            {RANGE_OPTIONS.map((opt) => {
              const selected = opt.value === range;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRange(opt.value)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    selected
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`transition-opacity duration-150 ${
            loadingRange && data ? "opacity-60" : "opacity-100"
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {/* Row 1 */}
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs font-medium text-slate-500">
                  Net Cash
                </span>
                <span className="text-xs font-medium text-emerald-600">
                  {activeRangeMeta.trendLabel}
                </span>
              </div>
              <p className="text-2xl font-semibold tracking-tight text-slate-900 mb-4">
                {data ? fmtPhpCompact(data.kpis.todayNetCash.value) : "—"}
              </p>
              <Sparkline
                data={data?.kpis.todayNetCash.series ?? [0, 0]}
                labels={data?.kpis.labels}
                color="#10b780"
                formatValue={fmtPhpCompact}
              />
            </div>

            <div className="p-6 border-b border-slate-100">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs font-medium text-slate-500">
                  Gross Order Volume
                </span>
                <span className="text-xs font-medium text-[#215cd4]">
                  {activeRangeMeta.trendLabel}
                </span>
              </div>
              <p className="text-2xl font-semibold tracking-tight text-slate-900 mb-4">
                {data ? fmtPhpCompact(data.kpis.grossOrderVolume.value) : "—"}
              </p>
              <Sparkline
                data={data?.kpis.grossOrderVolume.series ?? [0, 0]}
                labels={data?.kpis.labels}
                color="#215cd4"
                formatValue={fmtPhpCompact}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {/* Row 2 */}
            <div className="p-6">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs font-medium text-slate-500">
                  Parcels in Hub
                </span>
                <span className="text-xs font-medium text-[#215cd4]">
                  Active now
                </span>
              </div>
              <p className="text-2xl font-semibold tracking-tight text-slate-900 mb-4">
                {data ? data.kpis.parcelsInHub.value.toLocaleString() : "—"}
              </p>
              <Sparkline
                data={data?.kpis.parcelsInHub.series ?? [0, 0]}
                labels={data?.kpis.labels}
                color="#215cd4"
              />
            </div>

            <div className="p-6">
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs font-medium text-slate-500">
                  Parcels Claimed
                </span>
                <span className="text-xs font-medium text-emerald-600">
                  Completed
                </span>
              </div>
              <p className="text-2xl font-semibold tracking-tight text-slate-900 mb-4">
                {data ? data.kpis.parcelsClaimed.value.toLocaleString() : "—"}
              </p>
              <Sparkline
                data={data?.kpis.parcelsClaimed.series ?? [0, 0]}
                labels={data?.kpis.labels}
                color="#10b780"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Order Pipeline */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Order Pipeline
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {data ? `${data.totalOrders.toLocaleString()} total orders` : "Loading..."}
            </p>
          </div>
          <Link
            href="/orders"
            className="text-xs font-medium text-[#215cd4] hover:text-[#1a4bb3]"
          >
            View all orders
          </Link>
        </div>

        {/* Proportional Stage Bar */}
        <div className="px-6 pt-5 pb-4">
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="bg-amber-400 transition-all"
              style={{ width: `${(incomingCount / totalOrders) * 100}%` }}
            />
            <div
              className="bg-[#215cd4] transition-all"
              style={{ width: `${(inHubCount / totalOrders) * 100}%` }}
            />
            <div
              className="bg-emerald-500 transition-all"
              style={{ width: `${(completedCount / totalOrders) * 100}%` }}
            />
          </div>
        </div>

        {/* 3 Flat Divided Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 border-t border-slate-100">
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-amber-600">Incoming</span>
              <span className="text-sm font-semibold text-slate-900">
                {incomingCount}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                  Draft
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.PENDING_INITIALIZATION ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Awaiting Payment
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.PAYMENT_REQUIRED ?? 0}
                </span>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[#215cd4]">In Hub</span>
              <span className="text-sm font-semibold text-slate-900">
                {inHubCount}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#215cd4]" />
                  Awaiting Parcel
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.AWAITING_PARCEL ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Ready to Claim
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.READY_TO_CLAIM ?? 0}
                </span>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-emerald-600">
                Completed &amp; Closed
              </span>
              <span className="text-sm font-semibold text-slate-900">
                {completedCount}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  Claimed
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.CLAIMED ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  Cancelled
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.CANCELLED ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                  Refunded
                </span>
                <span className="font-medium text-slate-900">
                  {data?.statusCounts.REFUNDED ?? 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Grid: Recent Activity + Hub Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Activity
            </h2>
            <Link
              href="/reconciliation"
              className="text-xs font-medium text-[#215cd4] hover:text-[#1a4bb3]"
            >
              View ledger
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {!data || data.recentActivity.length === 0 ? (
              <p className="px-6 py-8 text-sm text-slate-500">
                No recent activity recorded yet.
              </p>
            ) : (
              data.recentActivity.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {item.kind === "ORDER_AUDIT"
                        ? fmtAuditAction(item.action)
                        : fmtAdminAction(item.action)}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.actorName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    {typeof item.cashDelta === "number" && item.cashDelta !== 0 && (
                      <p
                        className={`text-sm font-medium ${
                          item.cashDelta > 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {item.cashDelta > 0 ? "+" : ""}
                        {fmtPhpCompact(item.cashDelta)}
                      </p>
                    )}
                    <p className="text-xs text-slate-400">
                      {fmtRelative(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden h-fit">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Hub Directory
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            <Link
              href="/staff"
              className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">Staff Accounts</p>
                <p className="text-xs text-slate-500">
                  {data ? `${data.directorySummary.activeStaff} active of ${data.directorySummary.totalStaff}` : "—"}
                </p>
              </div>
              <span className="text-xs font-medium text-[#215cd4]">Manage</span>
            </Link>

            <Link
              href="/customers"
              className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">Customers</p>
                <p className="text-xs text-slate-500">
                  {data
                    ? `${data.directorySummary.totalCustomers} registered · ${data.directorySummary.restrictedCustomers} restricted`
                    : "—"}
                </p>
              </div>
              <span className="text-xs font-medium text-[#215cd4]">View</span>
            </Link>

            <Link
              href="/ai"
              className="px-6 py-4 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">AI Scanning</p>
                <p className="text-xs text-slate-500">
                  Verification rules &amp; cost tracking
                </p>
              </div>
              <span className="text-xs font-medium text-[#215cd4]">Configure</span>
            </Link>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
