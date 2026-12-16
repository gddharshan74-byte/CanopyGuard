"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Info, Lock, RefreshCw } from "lucide-react";

/**
 * Accessible Toggletip using native popover="hint" + interestfor progressive enhancement
 * with beforetoggle "auto" fallback where "hint" is unsupported (modern-web-guidance: tooltip).
 */
export function MetricToggletip({
  label,
  content,
}: {
  label: string;
  content: string;
}) {
  const tipId = useId();
  const [expanded, setExpanded] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = popRef.current;
    if (!el) return;

    const handleBeforeToggle = (e: Event) => {
      const toggleEvent = e as ToggleEvent;
      if (toggleEvent.newState === "open") {
        const probe = document.createElement("div") as HTMLDivElement & { popover?: string };
        probe.popover = "hint";
        if (probe.popover !== "hint") {
          (el as HTMLDivElement & { popover?: string }).popover = "auto";
        }
      }
    };

    const handleToggle = (e: Event) => {
      const toggleEvent = e as ToggleEvent;
      setExpanded(toggleEvent.newState === "open");
    };

    el.addEventListener("beforetoggle", handleBeforeToggle);
    el.addEventListener("toggle", handleToggle);
    return () => {
      el.removeEventListener("beforetoggle", handleBeforeToggle);
      el.removeEventListener("toggle", handleToggle);
    };
  }, []);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        aria-label={`More about ${label}`}
        aria-expanded={expanded}
        {...({
          interestfor: tipId,
          popovertarget: tipId,
          popovertargetaction: "show",
        } as Record<string, string>)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#55645c] hover:bg-[#e7ece7] hover:text-[#0e2219] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40]"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <div
        ref={popRef}
        id={tipId}
        role="tooltip"
        {...({ popover: "hint" } as Record<string, string>)}
        className="cg-toggletip"
      >
        {content}
      </div>
    </span>
  );
}

export function SectionErrorState({
  title = "Unable to load section data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#b54747]/30 bg-[#b54747]/5 p-5 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 shrink-0 text-[#b54747] mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-[#1d2924]">{title}</p>
          <p className="mt-0.5 text-xs text-[#55645c]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function SectionEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#dce3dc] bg-[#f6f7f2]/60 px-5 py-8 text-center">
      <p className="text-sm font-medium text-[#1d2924]">{title}</p>
      <p className="mt-1 text-xs text-[#55645c] max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionRestrictedState({
  reason,
}: {
  reason: string;
}) {
  return (
    <div className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-5 flex items-start gap-3">
      <Lock className="h-4 w-4 shrink-0 text-[#55645c] mt-0.5" aria-hidden="true" />
      <div>
        <p className="text-sm font-medium text-[#1d2924]">Role-restricted operational view</p>
        <p className="mt-0.5 text-xs text-[#55645c]">{reason}</p>
      </div>
    </div>
  );
}

export function CardSkeleton({ heightClass = "h-28" }: { heightClass?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl border border-[#dce3dc] bg-white p-5 ${heightClass}`}
    >
      <div className="h-3 w-24 rounded bg-[#e7ece7]" />
      <div className="mt-4 h-7 w-16 rounded bg-[#e7ece7]" />
      <div className="mt-3 h-2.5 w-32 rounded bg-[#e7ece7]" />
    </div>
  );
}

export function formatUtcDate(iso: string | null | undefined): string {
  if (!iso) return "Not recorded";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Not recorded";
  return dt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
