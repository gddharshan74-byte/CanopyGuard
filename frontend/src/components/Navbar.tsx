"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, MapPin } from "lucide-react";

const NAV_LINKS = [
  { href: "/platform", label: "Platform" },
  { href: "/greenpulse", label: "GreenPulse" },
  { href: "/data-and-methodology", label: "Data & Methods" },
  { href: "/impact", label: "Impact" },
  { href: "/about", label: "About" },
];

export function CanopyLogoMark({ className = "h-[26px] w-[26px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M16 2l12 7v14l-12 7-12-7V9z"
        fill="currentColor"
      />
      <path
        d="M16 8c-4 4-5 9-1 16 1-5 4-9 8-11-3 0-5 1-7 3 0-3 0-5 0-8z"
        fill="#c6f35c"
      />
    </svg>
  );
}

export function Navbar({ transparentOverHero = false }: { transparentOverHero?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openDrawer = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setDrawerOpen(false);
    openBtnRef.current?.focus();
  };

  const isTopHero = transparentOverHero && !scrolled;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          isTopHero
            ? "bg-transparent text-[#10291a]"
            : "bg-[#f6f7f4]/90 backdrop-blur-md text-[#10291a] border-b border-[#10291a]/10"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-[18px] py-4 min-[821px]:grid min-[821px]:grid-cols-[1fr_auto_1fr] min-[821px]:px-[34px] min-[821px]:py-[20px]">
          {/* Left: Brand Wordmark */}
          <div className="flex items-center">
            <Link
              href="/"
              className="inline-flex items-center gap-[9px] text-[21px] font-semibold tracking-[-0.02em] text-[#10291a] rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
            >
              <CanopyLogoMark />
              <span>CanopyGuard</span>
            </Link>
          </div>

          {/* Center: Desktop Primary Navigation */}
          <nav
            className="hidden min-[821px]:flex items-center justify-center gap-[26px]"
            aria-label="Primary"
          >
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`font-mono text-[11.5px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors duration-200 rounded px-1 py-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] ${
                    active
                      ? "text-[#10291a] underline decoration-[#a9dd3a] decoration-2 underline-offset-4"
                      : "text-[#2c4434] hover:text-[#4f8a12]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Actions + Mobile Trigger */}
          <div className="flex items-center justify-end gap-4">
            <Link
              href="/explore"
              className="hidden lg:inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#2c4434] hover:text-[#10291a] transition-colors rounded px-2 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Explore map
            </Link>

            <Link
              href="/report"
              className="group hidden min-[821px]:inline-flex items-center gap-[12px] font-mono text-[11.5px] font-medium uppercase tracking-[0.16em] text-[#10291a] rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
            >
              <span>Report issue</span>
              <span
                aria-hidden="true"
                className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-[3px] bg-[#c6f35c] text-[#10291a] text-[14px] leading-none transition-transform duration-300 group-hover:translate-x-[3px]"
              >
                ›
              </span>
            </Link>

            <button
              ref={openBtnRef}
              type="button"
              onClick={openDrawer}
              className="min-[821px]:hidden inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#10291a]/15 bg-[#f6f7f4]/70 text-[#10291a] backdrop-blur-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="cg-mobile-drawer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Native <dialog> Mobile Drawer */}
      <dialog
        ref={dialogRef}
        id="cg-mobile-drawer"
        aria-label="Mobile navigation"
        className="cg-drawer"
        onCancel={(e) => {
          e.preventDefault();
          closeDrawer();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeDrawer();
          }
        }}
      >
        <div className="ml-auto flex h-[100svh] w-[min(21rem,84dvw)] flex-col justify-between bg-[#f6f7f4] p-6 text-[#10291a] shadow-2xl border-l border-[#10291a]/10">
          <div>
            <div className="flex items-center justify-between border-b border-[#10291a]/12 pb-4">
              <Link
                href="/"
                onClick={closeDrawer}
                className="inline-flex items-center gap-2 text-lg font-semibold tracking-[-0.02em]"
              >
                <CanopyLogoMark className="h-6 w-6" />
                <span>CanopyGuard</span>
              </Link>
              <button
                type="button"
                onClick={closeDrawer}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#10291a]/15 text-[#10291a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
                aria-label="Close navigation menu"
                autoFocus
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile Primary">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeDrawer}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-lg px-3 py-3 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? "bg-[#c6f35c]/45 text-[#10291a] font-medium"
                        : "text-[#2c4434] hover:bg-[#e7ebe8]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-[#10291a]/12 pt-5">
            <Link
              href="/explore"
              onClick={closeDrawer}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#10291a]/20 bg-white px-4 py-3 font-mono text-xs uppercase tracking-[0.14em] text-[#10291a]"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Explore GIS map
            </Link>
            <Link
              href="/report"
              onClick={closeDrawer}
              className="inline-flex items-center justify-between rounded-lg bg-[#10291a] px-4 py-3 font-mono text-xs uppercase tracking-[0.16em] text-[#f6f7f4]"
            >
              <span>Report an issue</span>
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-[3px] bg-[#c6f35c] text-[#10291a] text-sm leading-none"
              >
                ›
              </span>
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
