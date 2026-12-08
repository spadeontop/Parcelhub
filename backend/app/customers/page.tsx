"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "../_admin/AdminShell";
import { adminFetch, AdminApiError } from "../_admin/api";
import { fmtDateTime } from "../_admin/formatters";

interface CustomerItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  emailVerified: boolean;
  blacklisted: boolean;
  blacklistReason: string | null;
  totalOrders: number;
  createdAt: string;
}

export default function CustomersPage() {
  const [items, setItems] = useState<CustomerItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "restricted">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());
      const res = await adminFetch<{ customers: CustomerItem[] }>(
        `/api/v1/admin/customers?${qs.toString()}`
      );
      setItems(res.customers);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadCustomers();
    });
    return () => {
      active = false;
    };
  }, [loadCustomers]);

  async function handleToggleRestrict(item: CustomerItem) {
    setError(null);
    try {
      const endpoint = item.blacklisted
        ? `/api/v1/admin/customers/${item.id}/unblacklist`
        : `/api/v1/admin/customers/${item.id}/blacklist`;
      await adminFetch(endpoint, { method: "POST", body: JSON.stringify({}) });
      await loadCustomers();
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to update customer");
    }
  }

  return (
    <AdminShell title="Customers">
      {error && <p className="text-sm text-rose-600 mb-4 font-medium">{error}</p>}

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            {(["all", "active", "restricted"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`pb-1 text-sm capitalize transition-colors border-b-2 cursor-pointer ${
                  statusFilter === tab
                    ? "border-[#215cd4] text-[#215cd4] font-medium"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Customer</th>
                <th className="py-3 px-6">Phone</th>
                <th className="py-3 px-6">Orders</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Joined</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-slate-500">
                    Loading customers...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-slate-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">
                        {item.firstName} {item.lastName}
                      </p>
                      <p className="text-xs text-slate-500">{item.email}</p>
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">{item.phoneNumber}</td>
                    <td className="py-3.5 px-6 text-slate-900 font-medium">
                      {item.totalOrders}
                    </td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          item.blacklisted ? "text-rose-600" : "text-emerald-600"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.blacklisted ? "bg-rose-500" : "bg-emerald-500"
                          }`}
                        />
                        {item.blacklisted ? "Restricted" : "Active"}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-500">
                      {fmtDateTime(item.createdAt)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleRestrict(item)}
                        className={`text-xs font-medium cursor-pointer ${
                          item.blacklisted
                            ? "text-emerald-600 hover:text-emerald-700"
                            : "text-rose-600 hover:text-rose-700"
                        }`}
                      >
                        {item.blacklisted ? "Restore" : "Restrict"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
