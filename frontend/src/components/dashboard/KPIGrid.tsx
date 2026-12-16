"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  SearchCheck,
  ShieldAlert,
  Trees,
  Wrench,
} from "lucide-react";
import type { OverviewResponse } from "@/types/dashboard";
import {
  CardSkeleton,
  MetricToggletip,
  SectionErrorState,
} from "@/components/dashboard/DashboardShared";

interface KPIGridProps {
  overview?: OverviewResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  locality: string;
}

interface KpiDefinition {
  id: string;
  label: string;
  value: number | null;
  sourcePeriod: string;
  tooltip: string;
  href: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  tone: "forest" | "sage" | "amber" | "crimson";
}

export function KPIGrid({
  overview,
  isLoading,
  error,
  onRetry,
  locality,
}: KPIGridProps) {
  const prefersReducedMotion = useReducedMotion();

  if (error) {
    return (
      <SectionErrorState
        title="Unable to load Command Centre KPI metrics"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !overview) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, idx) => (
          <CardSkeleton key={idx} heightClass="h-32" />
        ))}
      </div>
    );
  }

  const simParam = overview.filters_applied.include_simulated === false ? "include_simulated=false" : "";
  const locParam =
    locality && locality !== "all" ? `ward_name=${encodeURIComponent(locality)}` : "";
  const withParam = (base: string, extra?: string) => {
    const parts = [locParam, simParam, extra].filter(Boolean).join("&");
    return parts ? `${base}?${parts}` : base;
  };

  const { kpis, dataset_meta, filters_applied } = overview;
  const periodLabel =
    filters_applied.date_range === "all"
      ? "All recorded dates"
      : `Window: ${filters_applied.date_range}`;
  const treeSource = dataset_meta.source_date
    ? `Registry · ${dataset_meta.source_date}`
    : "CanopyGuard Tree Registry";

  const cards: KpiDefinition[] = [
    {
      id: "total-trees",
      label: "Total Inventoried Trees",
      value: kpis.total_trees,
      sourcePeriod: `${treeSource} (${kpis.official_trees} official · ${kpis.simulated_trees} demo)`,
      tooltip:
        "Total valid georeferenced tree records in the selected Bengaluru locality, separated by official vs simulated demo provenance.",
      href: withParam("/trees"),
      icon: Trees,
      tone: "forest",
    },
    {
      id: "health-records",
      label: "Trees With Health Records",
      value: kpis.trees_with_health_records,
      sourcePeriod:
        kpis.total_trees > 0
          ? `${Math.round((kpis.trees_with_health_records / kpis.total_trees) * 100)}% coverage of registry`
          : "No registry records",
      tooltip:
        "Trees with a documented biological health_status attribute or at least one recorded field inspection.",
      href: withParam("/trees", "has_health=true"),
      icon: HeartPulse,
      tone: "sage",
    },
    {
      id: "citizen-reports",
      label: "Citizen Reports Received",
      value: kpis.citizen_reports_received,
      sourcePeriod: periodLabel,
      tooltip:
        "Total community tree observations submitted via /report within the selected locality and time window.",
      href: "/app/reports",
      icon: ClipboardList,
      tone: "forest",
    },
    {
      id: "pending-inspections",
      label: "Pending Inspections",
      value: kpis.pending_inspections,
      sourcePeriod:
        kpis.pending_inspections === null ? "Role restricted" : `Triage queue · ${periodLabel}`,
      tooltip:
        "Submitted, triaged, or scheduled citizen reports awaiting on-site arboricultural inspection.",
      href: "/app/reports?status=submitted",
      icon: SearchCheck,
      tone: "amber",
    },
    {
      id: "high-risk",
      label: "High-Priority Risk",
      value: kpis.high_priority_risk_assessments,
      sourcePeriod:
        kpis.high_priority_risk_assessments === null
          ? "Role restricted"
          : `Forest Manual · ${periodLabel}`,
      tooltip:
        "Field-verified risk assessments classified as High or Critical tier using Bengaluru Urban Forest Manual criteria.",
      href: "/app/risk-assessments?tier=high_priority",
      icon: ShieldAlert,
      tone: "crimson",
    },
    {
      id: "open-work-orders",
      label: "Open Work Orders",
      value: kpis.open_work_orders,
      sourcePeriod:
        kpis.open_work_orders === null ? "Role restricted" : `Active queue · ${periodLabel}`,
      tooltip:
        "Maintenance interventions currently in Open, Assigned, or In Progress lifecycle states.",
      href: "/app/work-orders?status=open",
      icon: Wrench,
      tone: "amber",
    },
    {
      id: "verified-interventions",
      label: "Verified Interventions",
      value: kpis.verified_interventions,
      sourcePeriod: `Completed & verified · ${periodLabel}`,
      tooltip:
        "Work orders with completion evidence reviewed and approved by an authorised verifier.",
      href: "/app/work-orders?status=verified",
      icon: CheckCircle2,
      tone: "forest",
    },
  ];

  const toneIconClass: Record<KpiDefinition["tone"], string> = {
    forest: "text-[#2e6f40] bg-[#e7ece7]/80",
    sage: "text-[#174b39] bg-[#a7c59a]/30",
    amber: "text-[#b7791f] bg-[#b7791f]/12",
    crimson: "text-[#b54747] bg-[#b54747]/10",
  };

  return (
    <section aria-label="Key operational indicators">
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const isRestricted = card.value === null;
          const displayValue = isRestricted
            ? "Not available"
            : card.value === 0
              ? "0"
              : card.value!.toLocaleString("en-IN");

          return (
            <motion.div
              key={card.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.25,
                delay: prefersReducedMotion ? 0 : idx * 0.03,
                ease: [0.2, 0.8, 0.2, 1],
              }}
              className="group relative flex flex-col justify-between rounded-xl border border-[#dce3dc] bg-white p-4 transition-colors hover:border-[#2e6f40]/60"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${toneIconClass[card.tone]}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden={true} />
                  </span>
                  <MetricToggletip label={card.label} content={card.tooltip} />
                </div>

                <Link
                  href={card.href}
                  className="mt-3 block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] rounded"
                >
                  <p className="text-xs font-semibold text-[#1d2924] group-hover:text-[#174b39] leading-snug">
                    {card.label}
                  </p>
                  <p
                    className={`mt-2 tabular-nums tracking-tight ${
                      isRestricted
                        ? "text-sm font-medium text-[#55645c]"
                        : "text-2xl sm:text-[26px] font-semibold text-[#0e2219]"
                    }`}
                  >
                    {displayValue}
                  </p>
                </Link>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#dce3dc]/70 flex items-center justify-between gap-1">
                <span className="text-[11px] text-[#55645c] leading-tight line-clamp-2">
                  {card.value === 0 && !isRestricted ? `No data recorded · ${card.sourcePeriod}` : card.sourcePeriod}
                </span>
                <Link
                  href={card.href}
                  aria-label={`Open ${card.label}`}
                  className="shrink-0 rounded p-1 text-[#55645c] group-hover:text-[#2e6f40]"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
