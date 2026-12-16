"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  ClipboardList,
  Database,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  SearchCheck,
  Settings,
  ShieldAlert,
  Sprout,
  TreePine,
  Wrench,
  X,
} from "lucide-react";
import { CanopyLogoMark } from "@/components/Navbar";
import { clearAuthSession, useAuthSession } from "@/lib/auth";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface ShellNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: "info" | "warning" | "danger";
}

interface NavItem {
  id: string;
  href: string;
  matchPrefix: string;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Intelligence",
    items: [
      {
        id: "command-centre",
        href: "/app/overview",
        matchPrefix: "/app/overview",
        label: "Command Centre",
        icon: LayoutDashboard,
      },
      {
        id: "gis-map",
        href: "/explore",
        matchPrefix: "/explore",
        label: "GIS Tree Map",
        icon: Map,
      },
      {
        id: "tree-explorer",
        href: "/trees",
        matchPrefix: "/trees",
        label: "Tree Explorer",
        icon: TreePine,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        id: "citizen-reports",
        href: "/app/reports",
        matchPrefix: "/app/reports",
        label: "Citizen Reports",
        icon: ClipboardList,
      },
      {
        id: "case-management",
        href: "/app/reports?view=triage",
        matchPrefix: "/app/reports?view=triage",
        label: "Case Management",
        icon: FolderKanban,
      },
      {
        id: "field-inspections",
        href: "/app/inspections",
        matchPrefix: "/app/inspections",
        label: "Field Inspections",
        icon: SearchCheck,
      },
      {
        id: "risk-assessments",
        href: "/app/risk-assessments",
        matchPrefix: "/app/risk-assessments",
        label: "Risk Assessments",
        icon: ShieldAlert,
      },
      {
        id: "maintenance",
        href: "/app/work-orders",
        matchPrefix: "/app/work-orders",
        label: "Maintenance",
        icon: Wrench,
      },
    ],
  },
  {
    label: "Ecology & Data",
    items: [
      {
        id: "greenpulse",
        href: "/app/greenpulse",
        matchPrefix: "/app/greenpulse",
        label: "GreenPulse",
        icon: Sprout,
      },
      {
        id: "data-provenance",
        href: "/app/datasets",
        matchPrefix: "/app/datasets",
        label: "Data & Provenance",
        icon: Database,
      },
      {
        id: "settings",
        href: "/app/admin/users",
        matchPrefix: "/app/admin",
        label: "Settings",
        icon: Settings,
      },
    ],
  },
];

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.id === "risk-assessments") {
    return pathname.startsWith("/app/risk-assessments") || pathname.startsWith("/app/risk/");
  }
  if (item.id === "case-management") {
    return false;
  }
  if (item.id === "tree-explorer" && (pathname.startsWith("/app/trees") || pathname.startsWith("/app/map"))) {
    return true;
  }
  return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
}

function SidebarNavContent({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Operational Portal">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="px-3 mb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#55645c]">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item);
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors min-h-[38px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] ${
                      collapsed ? "justify-center px-2" : ""
                    } ${
                      active
                        ? "bg-[#0e2219] text-[#f6f7f2] shadow-2xs"
                        : "text-[#35463d] hover:bg-[#e7ece7]/70 hover:text-[#0e2219]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-[#a7c59a]" : "text-[#55645c] group-hover:text-[#174b39]"
                      }`}
                      aria-hidden={true}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({
  title,
  subtitle,
  breadcrumbs,
  hideDefaultHeader = false,
  isSimulatedData = true,
  notifications = [],
  onSearch,
  children,
}: {
  title?: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  hideDefaultHeader?: boolean;
  isSimulatedData?: boolean;
  notifications?: ShellNotification[];
  onSearch?: (query: string) => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { userName, userRole } = useAuthSession();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const mobileOpenBtnRef = useRef<HTMLButtonElement>(null);
  const searchInputId = useId();
  const notifPanelId = useId();
  const mobileDrawerId = useId();

  function openMobileDrawer() {
    const dialog = mobileDialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }

  function closeMobileDrawer() {
    const dialog = mobileDialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    mobileOpenBtnRef.current?.focus();
  }

  function handleLogout() {
    clearAuthSession();
    router.push("/login");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (onSearch) {
      onSearch(trimmed);
      return;
    }
    if (/^CG-/i.test(trimmed)) {
      router.push(`/track/${encodeURIComponent(trimmed.toUpperCase())}`);
    } else {
      router.push(`/trees?q=${encodeURIComponent(trimmed)}`);
    }
  }

  const defaultBreadcrumbs: BreadcrumbItem[] = breadcrumbs ?? [
    { label: "CanopyGuard", href: "/" },
    { label: title || "Command Centre" },
  ];

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#1d2924] flex flex-col lg:flex-row">
      <a
        href="#app-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-md focus:bg-[#0e2219] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#f6f7f2]"
      >
        Skip to main content
      </a>

      {/* Desktop Persistent Collapsible Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={`hidden lg:flex lg:flex-col shrink-0 border-r border-[#dce3dc] bg-white transition-[width] duration-200 ${
          sidebarCollapsed ? "lg:w-[72px]" : "lg:w-64"
        }`}
      >
        <div
          className={`flex items-center border-b border-[#dce3dc] px-4 py-3.5 ${
            sidebarCollapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold text-[#0e2219] rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
            title="CanopyGuard Home"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0e2219] text-[#a7c59a]">
              <CanopyLogoMark className="h-5 w-5" />
            </span>
            {!sidebarCollapsed && (
              <span className="text-[15px] tracking-tight">CanopyGuard</span>
            )}
          </Link>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-expanded={!sidebarCollapsed}
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-[#55645c] hover:bg-[#e7ece7]/70 hover:text-[#0e2219] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex justify-center border-b border-[#dce3dc] py-2">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-expanded={!sidebarCollapsed}
              aria-label="Expand sidebar"
              className="rounded-md p-1.5 text-[#55645c] hover:bg-[#e7ece7]/70 hover:text-[#0e2219] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <SidebarNavContent pathname={pathname} collapsed={sidebarCollapsed} />

        {!sidebarCollapsed && (
          <div className="border-t border-[#dce3dc] px-4 py-3 text-[11px] text-[#55645c]">
            <p className="font-mono uppercase tracking-[0.12em] text-[#174b39]">
              Bengaluru Urban Canopy
            </p>
            <p className="mt-0.5 leading-snug">
              {isSimulatedData
                ? "Simulated demo seed active until official census import."
                : "Official census dataset provenance active."}
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Native <dialog> Navigation Drawer */}
      <dialog
        ref={mobileDialogRef}
        id={mobileDrawerId}
        aria-label="Mobile Navigation"
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) closeMobileDrawer();
        }}
        className="m-0 h-full max-h-none w-[min(20rem,85vw)] max-w-none border-r border-[#dce3dc] bg-white p-0 text-[#1d2924] backdrop:bg-[#0e2219]/45"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-[#dce3dc] px-4 py-3.5">
            <Link
              href="/"
              onClick={closeMobileDrawer}
              className="flex items-center gap-2.5 font-semibold text-[#0e2219]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0e2219] text-[#a7c59a]">
                <CanopyLogoMark className="h-5 w-5" />
              </span>
              <span>CanopyGuard</span>
            </Link>
            <button
              type="button"
              onClick={closeMobileDrawer}
              aria-label="Close navigation menu"
              className="rounded-md p-2 text-[#55645c] hover:bg-[#e7ece7] hover:text-[#0e2219]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <SidebarNavContent
            pathname={pathname}
            collapsed={false}
            onNavigate={closeMobileDrawer}
          />
        </div>
      </dialog>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Persistent Top Operational Header */}
        <header className="sticky top-0 z-30 border-b border-[#dce3dc] bg-white/95 backdrop-blur-xs px-4 sm:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Mobile menu + Breadcrumbs */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                ref={mobileOpenBtnRef}
                type="button"
                onClick={openMobileDrawer}
                aria-label="Open navigation menu"
                aria-controls={mobileDrawerId}
                className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#dce3dc] p-2 text-[#1d2924] hover:bg-[#e7ece7]/60 min-h-[38px] min-w-[38px]"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs truncate">
                {defaultBreadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && (
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-[#55645c]"
                        aria-hidden="true"
                      />
                    )}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className="font-mono uppercase tracking-[0.12em] text-[#55645c] hover:text-[#0e2219] truncate"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-mono uppercase tracking-[0.12em] font-medium text-[#0e2219] truncate">
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Right: Search, Notifications, Profile & Role */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              <form
                role="search"
                onSubmit={handleSearchSubmit}
                className="relative hidden md:block"
              >
                <label htmlFor={searchInputId} className="visually-hidden">
                  Search trees, wards, or report references
                </label>
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#55645c]"
                  aria-hidden="true"
                />
                <input
                  id={searchInputId}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tree, ward, or CG-ref..."
                  className="w-56 lg:w-64 rounded-lg border border-[#dce3dc] bg-[#f6f7f2] pl-8 pr-3 py-1.5 text-xs text-[#1d2924] placeholder:text-[#55645c] focus:border-[#2e6f40] focus:bg-white focus:outline-none"
                />
              </form>

              {/* Notification Indicator */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-expanded={notifOpen}
                  aria-controls={notifPanelId}
                  aria-label={`Notifications (${notifications.length})`}
                  className="relative inline-flex items-center justify-center rounded-lg border border-[#dce3dc] bg-white p-2 text-[#1d2924] hover:bg-[#f6f7f2] min-h-[36px] min-w-[36px]"
                >
                  <Bell className="h-4 w-4 text-[#174b39]" aria-hidden="true" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b7791f] px-1 text-[10px] font-semibold text-white tabular-nums">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    id={notifPanelId}
                    role="region"
                    aria-label="Operational alerts"
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-[#dce3dc] bg-white p-3 shadow-lg z-40"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-[#dce3dc]">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#55645c]">
                        Operational Alerts
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#55645c] hover:text-[#0e2219]"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#55645c]">
                        No active operational alerts in this scope.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <Link
                              href={n.href}
                              onClick={() => setNotifOpen(false)}
                              className="block rounded-lg border border-[#dce3dc] p-2.5 hover:bg-[#f6f7f2]"
                            >
                              <p className="text-xs font-semibold text-[#1d2924]">{n.title}</p>
                              <p className="mt-0.5 text-[11px] text-[#55645c]">{n.detail}</p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* User Profile & Role */}
              {userName ? (
                <div className="flex items-center gap-2.5 pl-2.5 border-l border-[#dce3dc]">
                  <div className="hidden sm:block text-right leading-tight">
                    <p className="text-xs font-semibold text-[#1d2924]">{userName}</p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#2e6f40]">
                      {userRole || "citizen"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] px-2.5 py-1.5 text-xs font-medium text-[#1d2924] hover:bg-[#f6f7f2] min-h-[36px]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign out</span>
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#174b39] min-h-[36px]"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        <main id="app-main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {!hideDefaultHeader && title && (
            <div className="mb-6">
              <h1 className="font-serif-display text-3xl font-medium tracking-tight text-[#0e2219]">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-[#55645c]">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
