"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminFetch } from "./api";

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard" },
  { href: "/orders", label: "Orders" },
  { href: "/staff", label: "Staff" },
  { href: "/customers", label: "Customers" },
  { href: "/reconciliation", label: "Reconciliation" },
  { href: "/ai", label: "AI Scanning" },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    adminFetch<{ admin: AdminUser }>("/api/v1/admin/me")
      .then((res) => {
        if (active) {
          setAdmin(res.admin);
          setChecking(false);
        }
      })
      .catch(() => {
        if (active) {
          router.replace("/login");
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    await adminFetch("/api/v1/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f9fc]">
        <p className="text-sm text-slate-500">Loading ParcelHub...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#f7f9fc] text-[#0f172a]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col bg-white border-r border-slate-200/80 fixed inset-y-0 left-0 z-20">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-100">
          <img
            src="/parcelhub-logo.png"
            alt="ParcelHub"
            className="w-7 h-7 rounded-lg object-contain"
          />
          <span className="font-semibold text-[15px] tracking-tight text-slate-900">
            ParcelHub
          </span>
        </div>

        <nav className="flex-1 py-4 px-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center px-3.5 py-2.5 rounded-lg text-[14px] transition-colors ${
                  active
                    ? "text-[#215cd4] font-medium bg-[#eef4ff]/60"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#215cd4]" />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">
              {admin ? `${admin.firstName} ${admin.lastName}` : "Admin"}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {admin?.email || ""}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/25"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white flex flex-col z-50 border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <img
                  src="/parcelhub-logo.png"
                  alt="ParcelHub"
                  className="w-7 h-7 rounded-lg object-contain"
                />
                <span className="font-semibold text-slate-900">ParcelHub</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-sm text-slate-500"
              >
                Close
              </button>
            </div>
            <nav className="flex-1 py-4 px-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block px-3.5 py-2.5 rounded-lg text-sm ${
                      active
                        ? "text-[#215cd4] font-medium bg-[#eef4ff]/60"
                        : "text-slate-600"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSignOut}
                className="text-sm font-medium text-rose-600"
              >
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 md:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-5 md:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden text-sm font-medium text-slate-600"
            >
              Menu
            </button>
            <h1 className="text-[17px] font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-600">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Hub Online</span>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
