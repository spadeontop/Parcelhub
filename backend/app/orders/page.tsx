"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "../_admin/AdminShell";
import { adminFetch, AdminApiError } from "../_admin/api";
import {
  fmtAuditAction,
  fmtDateTime,
  fmtPhp,
  fmtStatusLabel,
  statusDotClass,
  statusTextClass,
} from "../_admin/formatters";

interface OrderListItem {
  id: string;
  ticketCode: string | null;
  trackingId: string | null;
  productName: string;
  recipientName: string;
  price: number;
  amountReceived: number | null;
  change: number;
  status: string;
  courierPaid: boolean;
  isRefunded: boolean;
  refundAmount: number;
  timestamp: string;
  customer: { id: string; name: string; email: string };
}

interface OrderDetailRes {
  order: {
    id: string;
    ticketCode: string | null;
    trackingId: string | null;
    productName: string;
    recipientName: string;
    price: number;
    amountReceived: number | null;
    change: number;
    status: string;
    courierPaid: boolean;
    isRefunded: boolean;
    refundAmount: number | null;
    computedRefundAmount: number;
    isRefundEligible: boolean;
    hasReceiptPhoto: boolean;
    hasProofPhoto: boolean;
    timestamp: string;
    activatedAt: string | null;
    courierPaidAt: string | null;
    cancelledAt: string | null;
    refundedAt: string | null;
    cancelReason: string | null;
  };
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
  } | null;
  audits: Array<{
    id: string;
    action: string;
    actorRole: string;
    cashDelta: number;
    createdAt: string;
  }>;
}

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "PAYMENT_REQUIRED", label: "Awaiting Payment" },
  { key: "AWAITING_PARCEL", label: "Awaiting Parcel" },
  { key: "READY_TO_CLAIM", label: "Ready to Claim" },
  { key: "CLAIMED", label: "Claimed" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "REFUNDED", label: "Refunded" },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetailRes | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [photos, setPhotos] = useState<{
    receiptImageUrl: string | null;
    proofImageUrl: string | null;
  } | null>(null);
  const [photosLoading, setPhotosLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (status !== "ALL") qs.set("status", status);
      if (search.trim()) qs.set("search", search.trim());
      const res = await adminFetch<{ orders: OrderListItem[] }>(
        `/api/v1/admin/orders?${qs.toString()}`
      );
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadOrders();
    });
    return () => {
      active = false;
    };
  }, [loadOrders]);

  async function openDrawer(id: string) {
    setSelectedId(id);
    setDetail(null);
    setPhotos(null);
    setDetailLoading(true);
    try {
      const res = await adminFetch<OrderDetailRes>(`/api/v1/admin/orders/${id}`);
      setDetail(res);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }

  async function loadPhotos() {
    if (!selectedId) return;
    setPhotosLoading(true);
    try {
      const res = await adminFetch<{
        receiptImageUrl: string | null;
        proofImageUrl: string | null;
      }>(`/api/v1/admin/orders/${selectedId}/photos`);
      setPhotos(res);
    } finally {
      setPhotosLoading(false);
    }
  }

  return (
    <AdminShell title="Orders">
      {error && <p className="text-sm text-rose-600 mb-4 font-medium">{error}</p>}

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-5 overflow-x-auto">
            {STATUS_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatus(t.key)}
                className={`pb-1 text-sm whitespace-nowrap transition-colors border-b-2 cursor-pointer ${
                  status === t.key
                    ? "border-[#215cd4] text-[#215cd4] font-medium"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket, tracking, customer..."
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Ticket / Tracking</th>
                <th className="py-3 px-6">Customer</th>
                <th className="py-3 px-6">Amount</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    No orders match this filter.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => openDrawer(o.id)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">
                        {o.ticketCode || o.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {o.trackingId || o.productName || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 px-6">
                      <p className="text-slate-900">{o.customer.name}</p>
                      <p className="text-xs text-slate-500">{o.customer.email}</p>
                    </td>
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {fmtPhp(o.price)}
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${statusTextClass(
                          o.status
                        )}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${statusDotClass(
                            o.status
                          )}`}
                        />
                        {fmtStatusLabel(o.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-500">
                      {fmtDateTime(o.timestamp)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Read-Only Order Detail Drawer */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/25">
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Order {detail?.order.ticketCode || selectedId.slice(0, 8)}
                </h2>
                <p className="text-xs text-slate-500">Read-only order record</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="text-sm text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            {detailLoading || !detail ? (
              <div className="p-6 text-sm text-slate-500">Loading details...</div>
            ) : (
              <div className="divide-y divide-slate-100">
                <div className="p-6 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className={`font-medium ${statusTextClass(detail.order.status)}`}>
                      {fmtStatusLabel(detail.order.status)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tracking ID</span>
                    <span className="font-medium text-slate-900">
                      {detail.order.trackingId || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Item</span>
                    <span className="text-slate-900">{detail.order.productName || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer</span>
                    <span className="text-slate-900">
                      {detail.customer
                        ? `${detail.customer.firstName} ${detail.customer.lastName}`
                        : "—"}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-2.5 text-sm">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    Cash &amp; Refund Summary
                  </h3>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Parcel Price</span>
                    <span className="font-medium text-slate-900">
                      {fmtPhp(detail.order.price)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Amount Received</span>
                    <span className="text-slate-900">
                      {detail.order.amountReceived !== null
                        ? fmtPhp(detail.order.amountReceived)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Change Returned</span>
                    <span className="text-slate-900">{fmtPhp(detail.order.change)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Courier Paid</span>
                    <span className="text-slate-900">
                      {detail.order.courierPaid ? "Yes" : "No"}
                    </span>
                  </div>
                  {detail.order.isRefunded && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Refund Released</span>
                      <span className="font-medium text-rose-600">
                        {fmtPhp(detail.order.refundAmount ?? detail.order.computedRefundAmount)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Lazy Photos */}
                {(detail.order.hasReceiptPhoto || detail.order.hasProofPhoto) && (
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Photos
                      </h3>
                      {!photos && (
                        <button
                          type="button"
                          onClick={loadPhotos}
                          disabled={photosLoading}
                          className="text-xs font-medium text-[#215cd4] hover:text-[#1a4bb3] cursor-pointer"
                        >
                          {photosLoading ? "Loading..." : "Load Photos"}
                        </button>
                      )}
                    </div>
                    {photos && (
                      <div className="grid grid-cols-2 gap-3">
                        {photos.receiptImageUrl && (
                          <div>
                            <p className="text-xs text-slate-500 mb-1.5">Order Screenshot</p>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photos.receiptImageUrl}
                              alt="Order Screenshot"
                              className="w-full rounded-lg border border-slate-200 object-cover max-h-48"
                            />
                          </div>
                        )}
                        {photos.proofImageUrl && (
                          <div>
                            <p className="text-xs text-slate-500 mb-1.5">Parcel Proof</p>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photos.proofImageUrl}
                              alt="Parcel Proof"
                              className="w-full rounded-lg border border-slate-200 object-cover max-h-48"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Audit Trail */}
                <div className="p-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Audit Trail
                  </h3>
                  {detail.audits.length === 0 ? (
                    <p className="text-xs text-slate-500">No audit events recorded.</p>
                  ) : (
                    <div className="space-y-3">
                      {detail.audits.map((a) => (
                        <div key={a.id} className="flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium text-slate-900">
                              {fmtAuditAction(a.action)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {fmtDateTime(a.createdAt)}
                            </p>
                          </div>
                          {a.cashDelta !== 0 && (
                            <span
                              className={`text-xs font-medium ${
                                a.cashDelta > 0 ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {a.cashDelta > 0 ? "+" : ""}
                              {fmtPhp(a.cashDelta)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
