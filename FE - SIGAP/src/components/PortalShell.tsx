"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Database,
  Megaphone,
  BookMarked,
  Sparkles,
  BookOpenCheck,
  BarChart3,
  ClipboardCheck,
  LogOut,
  Menu,
  X,
  CalendarDays,
} from "lucide-react";
import type { Role } from "@/lib/types";
import { getNavItemsForRole, ROLE_META, type NavItem } from "@/lib/roles";
import { isIOSClient } from "@/lib/device";

export interface ShellUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  school: {
    id: number;
    code: string;
    name: string;
  };
}

export interface SessionUpdateEventDetail {
  userName?: string;
  userEmail?: string;
  schoolName?: string;
}

export function notifySessionProfileUpdated(detail: SessionUpdateEventDetail) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<SessionUpdateEventDetail>("sigap:session-updated", { detail }));
  }
}

function NavIcon({ name, className }: { name: NavItem["icon"]; className?: string }) {
  const cls = className ?? "h-4.5 w-4.5";
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={cls} aria-hidden="true" />;
    case "master":
      return <Database className={cls} aria-hidden="true" />;
    case "info":
      return <Megaphone className={cls} aria-hidden="true" />;
    case "rules":
      return <BookMarked className={cls} aria-hidden="true" />;
    case "recommend":
      return <Sparkles className={cls} aria-hidden="true" />;
    case "journal":
      return <BookOpenCheck className={cls} aria-hidden="true" />;
    case "monitoring":
      return <BarChart3 className={cls} aria-hidden="true" />;
    case "grades":
      return <ClipboardCheck className={cls} aria-hidden="true" />;
  }
}

export default function PortalShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [iosPendingHref, setIosPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setIosPendingHref(null);
  }, [pathname]);

  function markIosNavigation(href: string) {
    if (isIOSClient() && href !== pathname) {
      setIosPendingHref(href);
    }
  }

  // Live-reactive user & school identity (auto-updates without manual reload)
  const [liveUser, setLiveUser] = useState<ShellUser>(user);

  useEffect(() => {
    setLiveUser(user);
  }, [user]);

  useEffect(() => {
    function handleSessionUpdate(e: Event) {
      const custom = e as CustomEvent<SessionUpdateEventDetail>;
      const detail = custom.detail;
      if (!detail) return;
      setLiveUser((prev) => ({
        ...prev,
        name: detail.userName ?? prev.name,
        email: detail.userEmail ?? prev.email,
        school: {
          ...prev.school,
          name: detail.schoolName ?? prev.school.name,
        },
      }));
    }

    window.addEventListener("sigap:session-updated", handleSessionUpdate);
    return () => window.removeEventListener("sigap:session-updated", handleSessionUpdate);
  }, []);

  const navItems = getNavItemsForRole(liveUser.role);
  const roleMeta = ROLE_META[liveUser.role];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign("/");
    } finally {
      setLoggingOut(false);
    }
  }

  const currentNav = navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  const initials = liveUser.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-h-[100dvh] w-full bg-paper text-ink flex flex-col lg:flex-row">
      {/* Desktop Docked Espresso Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:fixed lg:inset-y-0 lg:left-0 bg-dark text-dark-ink border-r border-dark-rule z-30">
        {/* Brand Folio Header */}
        <div className="px-5 h-16 border-b border-dark-rule flex items-center">
          <Link
            href={navItems[0]?.href ?? "/dashboard"}
            aria-label={`SIGAP ${liveUser.school.name}`}
            className="flex items-center gap-3 min-w-0 group"
          >
            <div className="h-9 w-9 rounded-control bg-accent text-accent-ink flex items-center justify-center shrink-0 font-display font-bold text-base">
              S
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold text-dark-ink leading-none">
                SIGAP
              </div>
              <p
                className="text-xs text-dark-muted truncate mt-1 group-hover:text-dark-ink transition-colors"
                title={liveUser.school.name}
              >
                {liveUser.school.name}
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigasi Utama">
          <p className="px-3 pb-2 text-xs font-semibold text-dark-muted">
            Menu {roleMeta.shortLabel}
          </p>
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-control text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-accent text-accent-ink font-semibold"
                    : "text-dark-muted hover:text-dark-ink hover:bg-dark-2"
                }`}
              >
                <NavIcon
                  name={item.icon}
                  className={`h-4.5 w-4.5 shrink-0 ${active ? "text-accent-ink" : "text-dark-muted"}`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Compact Account Footer */}
        <div className="p-4 border-t border-dark-rule space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-control bg-dark-2 border border-dark-rule text-dark-ink font-display font-bold text-xs flex items-center justify-center shrink-0">
              {initials || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-dark-ink truncate">{liveUser.name}</p>
              <p className="text-xs text-dark-muted truncate">{liveUser.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 rounded-control text-xs font-semibold text-dark-ink bg-dark-2 border border-dark-rule hover:bg-accent hover:border-accent hover:text-accent-ink transition-colors cursor-pointer disabled:opacity-55"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {loggingOut ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Docked Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-dark text-dark-ink border-b border-dark-rule">
        {iosPendingHref && (
          <div className="fixed top-0 inset-x-0 z-50 h-0.5 bg-accent-border overflow-hidden">
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
              className="h-full w-1/2 bg-accent keep-motion"
            />
          </div>
        )}
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-control bg-accent text-accent-ink font-display font-bold text-sm flex items-center justify-center shrink-0">
              S
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm leading-none">SIGAP</span>
                <span className="text-xs px-2 py-0.5 rounded-pill bg-dark-2 text-dark-muted">
                  {roleMeta.shortLabel}
                </span>
              </div>
              <p className="text-xs text-dark-muted truncate mt-0.5">{liveUser.school.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Buka menu navigasi"
            className="h-10 w-10 rounded-control text-dark-ink hover:bg-dark-2 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-dark/65"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative ml-auto w-80 max-w-[86vw] bg-dark text-dark-ink h-full border-l border-dark-rule flex flex-col"
            >
              <div className="flex items-center justify-between px-5 h-14 border-b border-dark-rule">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-control bg-accent text-accent-ink font-display font-bold text-sm flex items-center justify-center shrink-0">
                    S
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm">SIGAP</div>
                    <div className="text-xs text-dark-muted truncate">{liveUser.school.name}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="h-9 w-9 rounded-control text-dark-muted hover:text-dark-ink hover:bg-dark-2 flex items-center justify-center cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="px-5 py-4 border-b border-dark-rule">
                <p className="text-sm font-semibold text-dark-ink">{liveUser.name}</p>
                <p className="text-xs text-dark-muted truncate mt-0.5">{liveUser.email}</p>
                <span className="mt-2 inline-block text-xs font-semibold px-2.5 py-0.5 rounded-pill bg-accent text-accent-ink">
                  {roleMeta.label}
                </span>
              </div>

              <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Menu Mobile">
                {navItems.map((item) => {
                  const active =
                    iosPendingHref === item.href ||
                    (!iosPendingHref && (pathname === item.href || pathname.startsWith(`${item.href}/`)));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        markIosNavigation(item.href);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-3 px-3.5 py-3 rounded-control text-sm font-medium transition-colors ${
                        active
                          ? "bg-accent text-accent-ink"
                          : "text-dark-muted hover:text-dark-ink hover:bg-dark-2"
                      }`}
                    >
                      <NavIcon name={item.icon} className="h-5 w-5 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{item.label}</div>
                        <div
                          className={`text-xs font-normal truncate ${
                            active ? "text-accent-ink/85" : "text-dark-muted"
                          }`}
                        >
                          {item.description}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-dark-rule">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="sigap-btn-primary w-full"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {loggingOut ? "Keluar…" : "Keluar"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Editorial Workspace Canvas */}
      <div className="flex-1 lg:pl-[252px] flex flex-col min-w-0">
        {/* Desktop Top Folio Strip */}
        <div className="hidden lg:block border-b border-rule bg-paper">
          <div className="flex items-center justify-between px-8 h-16 max-w-[1360px] w-full mx-auto gap-4">
            <div className="flex items-baseline gap-3 min-w-0">
              <h1 className="font-display text-xl font-bold text-ink truncate">
                {currentNav?.label ?? "Portal SIGAP"}
              </h1>
              <span className="text-sm text-muted truncate">{roleMeta.label}</span>
            </div>
            <div className="flex items-center gap-5 text-sm text-muted shrink-0">
              <span className="font-medium text-ink-2">{liveUser.school.name}</span>
              <span className="inline-flex items-center gap-1.5 text-muted">
                <CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />
                {todayLabel}
              </span>
            </div>
          </div>
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 max-w-[1360px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Docked Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi Bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-dark border-t border-dark-rule px-1.5 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]"
      >
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${Math.min(navItems.length, 5)}, minmax(0, 1fr))` }}
        >
          {navItems.slice(0, 5).map((item) => {
            const active =
              iosPendingHref === item.href ||
              (!iosPendingHref && (pathname === item.href || pathname.startsWith(`${item.href}/`)));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => markIosNavigation(item.href)}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] py-1 px-1 rounded-control text-[11px] font-semibold transition-colors ${
                  active ? "text-accent-ink bg-accent" : "text-dark-muted hover:text-dark-ink"
                }`}
              >
                <NavIcon name={item.icon} className="h-4.5 w-4.5 mb-0.5" />
                <span className="truncate max-w-full leading-tight">
                  {item.label.split(" ")[0]}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
