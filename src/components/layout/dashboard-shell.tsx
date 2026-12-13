"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  ChevronDown,
  CreditCard,
  FileText,
  Hospital,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Stethoscope,
  UserCheck,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getNavItemsForRole, type NavIconKey } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/modules/auth/actions";
import type { UserRole } from "@/types/database";

const ICONS: Record<NavIconKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  users: UserCog,
  departments: Building2,
  doctors: Stethoscope,
  patients: Users,
  appointments: CalendarDays,
  records: FileText,
  billing: CreditCard,
  reports: BarChart3,
  profile: UserCheck,
};

interface DashboardShellProps {
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarMenuOpen, setSidebarMenuOpen] = useState(false);
  const [topbarMenuOpen, setTopbarMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const topbarMenuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  const navItems = getNavItemsForRole(user.role);
  const initial = (user.name?.trim()[0] ?? "U").toUpperCase();

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setSidebarMenuOpen(false);
        setTopbarMenuOpen(false);
        setBellOpen(false);
      }
    }

    function handleClickOutside(e: MouseEvent) {
      if (
        topbarMenuRef.current &&
        !topbarMenuRef.current.contains(e.target as Node)
      ) {
        setTopbarMenuOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;

    const matchedNav = navItems.find((item) =>
      item.label.toLowerCase().includes(q.toLowerCase())
    );
    if (matchedNav) {
      router.push(matchedNav.href);
      setQuickSearch("");
      return;
    }

    if (user.role === "patient") {
      router.push(`/dashboard/appointments?search=${encodeURIComponent(q)}`);
    } else {
      router.push(`/dashboard/patients?search=${encodeURIComponent(q)}`);
    }
    setQuickSearch("");
  }

  function renderSidebarContent(onNavigate?: () => void) {
    return (
      <div className="relative flex h-full flex-col overflow-hidden bg-[#0e1b33] text-slate-200">
        {/* Subtle bottom-left ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-blue-600/15 blur-3xl"
        />

        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center gap-3 px-5 pt-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d6fe8] text-white shadow-[0_4px_12px_rgba(29,111,232,0.4)]">
            <Plus className="h-5 w-5 stroke-[3]" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-tight text-white">
              HMS Portal
            </p>
            <p className="truncate text-xs text-slate-400">Hospital System</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="relative z-10 flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all",
                  isActive
                    ? "bg-gradient-to-r from-[#1d6fe8] to-[#175cd3] text-white shadow-[0_4px_14px_rgba(29,111,232,0.35)]"
                    : "text-slate-300/90 hover:bg-white/[0.07] hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    isActive ? "text-white" : "text-slate-400"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom User Profile Row */}
        <div className="relative z-10 border-t border-white/10 px-4 py-3.5">
          {sidebarMenuOpen && (
            <div className="mb-2 rounded-xl border border-white/10 bg-[#152645] p-2 shadow-xl">
              <div className="mb-2 flex items-center justify-between px-2 py-1">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  Role
                </span>
                <Badge variant="info" className="uppercase">
                  {user.role}
                </Badge>
              </div>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-red-300 transition-colors hover:bg-white/10 hover:text-red-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </form>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSidebarMenuOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2.5 rounded-xl p-1 text-left transition-colors hover:bg-white/[0.06]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#243b61] text-sm font-semibold text-blue-200">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {user.name}
                </p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-slate-400 transition-transform",
                sidebarMenuOpen && "rotate-180"
              )}
            />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-20 rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
          {/* Left Hospital Identity */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="hidden h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 sm:flex">
                <Hospital className="h-[18px] w-[18px]" />
              </div>
              <span className="text-[15px] font-semibold tracking-tight text-slate-900">
                City Care Hospital
              </span>
              <span className="mx-1 hidden h-5 w-px bg-slate-200 md:inline-block" />
              <span className="hidden text-xs text-slate-500 md:inline">
                Better Care. Healthier Tomorrow.
              </span>
            </div>
          </div>

          {/* Right Search, Notifications, User Menu */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            <form
              onSubmit={handleQuickSearch}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search anything..."
                className="h-10 w-64 rounded-full border border-slate-200 bg-white pl-10 pr-16 text-sm text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none lg:w-72"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
                Ctrl + K
              </kbd>
            </form>

            {/* Quick Notifications Popover */}
            <div ref={bellRef} className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setBellOpen((prev) => !prev)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100"
              >
                <Bell className="h-[18px] w-[18px]" />
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  <p className="text-xs font-semibold text-slate-900">
                    Notifications
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Check upcoming schedules and open items in your portal.
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5 border-t border-slate-100 pt-2">
                    <Link
                      href="/dashboard/appointments"
                      onClick={() => setBellOpen(false)}
                      className="rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                    >
                      View Appointments →
                    </Link>
                    {user.role !== "doctor" && (
                      <Link
                        href="/dashboard/billing"
                        onClick={() => setBellOpen(false)}
                        className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        View Billing &amp; Invoices →
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={topbarMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setTopbarMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                  {initial}
                </div>
                <span className="hidden text-sm font-medium text-slate-800 sm:inline">
                  {user.name}
                </span>
                <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:inline" />
              </button>

              {topbarMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                    <Badge variant="info" className="mt-1.5 uppercase">
                      {user.role}
                    </Badge>
                  </div>
                  <div className="pt-1">
                    {user.role === "patient" && (
                      <Link
                        href="/dashboard/profile"
                        onClick={() => setTopbarMenuOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        My Profile
                      </Link>
                    )}
                    <form action={logoutAction}>
                      <button
                        type="submit"
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign out</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
