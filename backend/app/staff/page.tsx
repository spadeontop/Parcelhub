"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AdminShell } from "../_admin/AdminShell";
import { adminFetch, AdminApiError } from "../_admin/api";
import { fmtDateTime } from "../_admin/formatters";

interface StaffItem {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  middleInitial: string | null;
  isActive: boolean;
  disabledAt: string | null;
  disabledReason: string | null;
  createdAt: string;
}

export default function StaffPage() {
  const [items, setItems] = useState<StaffItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "disabled">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    username: "",
    password: "",
    firstName: "",
    lastName: "",
  });
  const [resetTarget, setResetTarget] = useState<StaffItem | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (search.trim()) qs.set("search", search.trim());
      const res = await adminFetch<{ staff: StaffItem[] }>(
        `/api/v1/admin/staff?${qs.toString()}`
      );
      setItems(res.staff);
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to load staff");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadStaff();
    });
    return () => {
      active = false;
    };
  }, [loadStaff]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminFetch("/api/v1/admin/staff", {
        method: "POST",
        body: JSON.stringify(createForm),
      });
      setShowCreate(false);
      setCreateForm({ username: "", password: "", firstName: "", lastName: "" });
      await loadStaff();
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to create staff");
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    setError(null);
    try {
      await adminFetch(`/api/v1/admin/staff/${resetTarget.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ newPassword }),
      });
      setResetTarget(null);
      setNewPassword("");
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to reset password");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(item: StaffItem) {
    setError(null);
    try {
      const endpoint = item.isActive
        ? `/api/v1/admin/staff/${item.id}/disable`
        : `/api/v1/admin/staff/${item.id}/reactivate`;
      await adminFetch(endpoint, { method: "POST", body: JSON.stringify({}) });
      await loadStaff();
    } catch (err) {
      setError(err instanceof AdminApiError ? err.message : "Failed to update status");
    }
  }

  return (
    <AdminShell title="Staff">
      {error && <p className="text-sm text-rose-600 mb-4 font-medium">{error}</p>}

      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6 border-b border-transparent">
            {(["all", "active", "disabled"] as const).map((tab) => (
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

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search staff..."
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
            />
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="px-3.5 py-1.5 text-sm font-medium rounded-lg bg-[#215cd4] hover:bg-[#1a4bb3] text-white transition-colors cursor-pointer"
            >
              Add Staff
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Name</th>
                <th className="py-3 px-6">Username</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Created</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    Loading staff...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-slate-500">
                    No staff accounts found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      {item.firstName} {item.lastName}
                    </td>
                    <td className="py-3.5 px-6 text-slate-600">{item.username}</td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          item.isActive ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.isActive ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        {item.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-500">
                      {fmtDateTime(item.createdAt)}
                    </td>
                    <td className="py-3.5 px-6 text-right space-x-4">
                      <button
                        type="button"
                        onClick={() => setResetTarget(item)}
                        className="text-xs font-medium text-[#215cd4] hover:text-[#1a4bb3] cursor-pointer"
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        className={`text-xs font-medium cursor-pointer ${
                          item.isActive
                            ? "text-rose-600 hover:text-rose-700"
                            : "text-emerald-600 hover:text-emerald-700"
                        }`}
                      >
                        {item.isActive ? "Disable" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Staff Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Add Staff Account
            </h2>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    First Name
                  </label>
                  <input
                    required
                    value={createForm.firstName}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, firstName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Last Name
                  </label>
                  <input
                    required
                    value={createForm.lastName}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, lastName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Username
                </label>
                <input
                  required
                  value={createForm.username}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, username: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Temporary Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-3.5 py-2 text-sm text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-[#215cd4] hover:bg-[#1a4bb3] text-white disabled:opacity-60 cursor-pointer"
                >
                  {busy ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Reset Password
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              For {resetTarget.firstName} {resetTarget.lastName} ({resetTarget.username}). Active POS sessions will be signed out.
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="password"
                required
                minLength={6}
                placeholder="New password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#215cd4]"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(null);
                    setNewPassword("");
                  }}
                  className="px-3.5 py-2 text-sm text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-[#215cd4] hover:bg-[#1a4bb3] text-white disabled:opacity-60 cursor-pointer"
                >
                  {busy ? "Saving..." : "Save Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
