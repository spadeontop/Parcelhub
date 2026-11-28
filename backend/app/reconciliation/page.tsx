"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "../_admin/AdminShell";
import { adminFetch, AdminApiError } from "../_admin/api";
import { fmtAuditAction, fmtDateTime, fmtPhp } from "../_admin/formatters";

interface ReconciliationRes {
  summary: {
    totalCollected: number;
    totalCourierPaid: number;
    totalRefunded: number;
    netDrawer: number;
  };
  staffBreakdown: Array<{
    staffId: string;
    name: string;
    username: string;
    collected: number;
    courierPaid: number;
    refunded: number;
    net: number;
    events: number;
  }>;
  ledger: Array<{
    id: string;
    ticketCode: string | null;
    trackingId: string | null;
    action: string;
    actorName: string;
    cashDelta: number;
    createdAt: string;
  }>;
}

export default function ReconciliationPage() {
  const [data, setData] = useState<ReconciliationRes | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<ReconciliationRes>("/api/v1/admin/reconciliation")
      .then(setData)
      .catch((err) =>
        setError(err instanceof AdminApiError ? err.message : "Failed to load reconciliation")
      );
  }, []);

  return (
    <AdminShell title="Reconciliation">
      {error && <p className="text-sm text-rose-600 mb-4 font-medium">{error}</p>}

      {/* Flat 4-column Divided Summary Strip */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden mb-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Deposits Collected</p>
            <p className="text-xl font-semibold text-emerald-600 mt-1">
              {data ? fmtPhp(data.summary.totalCollected) : "—"}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Courier Payouts</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">
              {data ? fmtPhp(data.summary.totalCourierPaid) : "—"}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Customer Refunds</p>
            <p className="text-xl font-semibold text-rose-600 mt-1">
              {data ? fmtPhp(data.summary.totalRefunded) : "—"}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Net Cash Drawer</p>
            <p className="text-xl font-semibold text-[#215cd4] mt-1">
              {data ? fmtPhp(data.summary.netDrawer) : "—"}
            </p>
          </div>
        </div>
      </section>

      {/* Per-Staff Breakdown */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">
            Staff Cash Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Staff</th>
                <th className="py-3 px-6">Collected</th>
                <th className="py-3 px-6">Courier Paid</th>
                <th className="py-3 px-6">Refunded</th>
                <th className="py-3 px-6 text-right">Net Drawer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {!data || data.staffBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    No staff cash activity recorded yet.
                  </td>
                </tr>
              ) : (
                data.staffBreakdown.map((s) => (
                  <tr key={s.staffId} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {s.name}
                    </td>
                    <td className="py-3.5 px-6 text-emerald-600">
                      {fmtPhp(s.collected)}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">
                      {fmtPhp(s.courierPaid)}
                    </td>
                    <td className="py-3.5 px-6 text-rose-600">
                      {fmtPhp(s.refunded)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-semibold text-slate-900">
                      {fmtPhp(s.net)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cash & Order Audit Ledger */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Audit Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Event</th>
                <th className="py-3 px-6">Order</th>
                <th className="py-3 px-6">Actor</th>
                <th className="py-3 px-6">Cash Impact</th>
                <th className="py-3 px-6 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {!data || data.ledger.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    No audit entries yet.
                  </td>
                </tr>
              ) : (
                data.ledger.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {fmtAuditAction(row.action)}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">
                      {row.ticketCode || row.trackingId || "—"}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">{row.actorName}</td>
                    <td className="py-3.5 px-6">
                      {row.cashDelta === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span
                          className={`font-medium ${
                            row.cashDelta > 0 ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {row.cashDelta > 0 ? "+" : ""}
                          {fmtPhp(row.cashDelta)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right text-slate-500">
                      {fmtDateTime(row.createdAt)}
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
