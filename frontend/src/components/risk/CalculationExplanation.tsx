"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import type { RiskAssessmentDetailResponse } from "@/types/risk";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface CalculationExplanationProps {
  assessment: RiskAssessmentDetailResponse["assessment"];
}

export function CalculationExplanation({ assessment }: CalculationExplanationProps) {
  const [expanded, setExpanded] = useState(true);

  if (!assessment) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-xs text-amber-900">
        <p className="font-semibold">Not Assessed Yet</p>
        <p className="mt-1 text-amber-800">
          Run the structural calculation engine above using the verified field inspection inputs to
          produce a documented score and transparent formula breakdown.
        </p>
      </section>
    );
  }

  const calc = assessment.calculation_result;
  const components = calc?.components ?? {};

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#2e6f40]">
            {assessment.methodology_version}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#0e2219]">
            Documented Calculation Result
          </h2>
        </div>

        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
            assessment.risk_tier === "critical" || assessment.risk_tier === "very_high"
              ? "border-red-300 bg-red-50 text-red-900"
              : assessment.risk_tier === "high" || assessment.risk_tier === "manual_classification_review"
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-[#b8d4bc] bg-[#eaf3eb] text-[#143d2c]"
          }`}
        >
          {assessment.risk_tier === "manual_classification_review"
            ? "Requires Manual Classification Review"
            : `${assessment.risk_tier.replaceAll("_", " ")} · Score ${assessment.composite_risk_score ?? "N/A"}`}
        </span>
      </div>

      <p className="text-xs leading-relaxed text-[#2b3b34]">{assessment.explanation_text}</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#e8ede7] bg-[#f8faf7] p-3">
          <p className="text-[11px] text-[#55645c]">Failure Likelihood</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#0e2219] tabular-nums">
            {calc?.failure_likelihood_score ?? "—"}/5
          </p>
        </div>
        <div className="rounded-xl border border-[#e8ede7] bg-[#f8faf7] p-3">
          <p className="text-[11px] text-[#55645c]">Impact Severity</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#0e2219] tabular-nums">
            {calc?.impact_severity_score ?? "—"}/5
          </p>
        </div>
        <div className="rounded-xl border border-[#e8ede7] bg-[#f8faf7] p-3">
          <p className="text-[11px] text-[#55645c]">Target Rating</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#0e2219] tabular-nums">
            {calc?.target_rating_score ?? "—"}/5
          </p>
        </div>
        <div className="rounded-xl border border-[#b8d4bc] bg-[#f1f6f1] p-3">
          <p className="text-[11px] font-medium text-[#143d2c]">Calculated Score</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#0e2219] tabular-nums">
            {assessment.composite_risk_score ?? "—"}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#dce3dc] overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-between bg-[#f8faf7] px-4 py-2.5 text-left text-xs font-semibold text-[#143d2c] hover:bg-[#f1f6f1]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            How this was calculated
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {expanded && (
          <div className="p-4 space-y-3 text-xs bg-white border-t border-[#dce3dc]">
            {calc?.formula && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#55645c]">
                  Formula Evaluation
                </p>
                <p className="mt-1 rounded-lg bg-[#f8faf7] p-2.5 font-mono text-[11px] text-[#0e2219]">
                  {calc.formula}
                </p>
              </div>
            )}

            {calc?.classification_rule && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#55645c]">
                  Classification Rule
                </p>
                <p className="mt-0.5 text-[#1d2924]">{calc.classification_rule}</p>
              </div>
            )}

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#55645c]">
                Factor Components & Stored Input Snapshot
              </p>
              <dl className="mt-1.5 grid gap-2 sm:grid-cols-3">
                {Object.entries(components).map(([key, val]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-lg border border-[#edf1ec] px-3 py-1.5"
                  >
                    <dt className="capitalize text-[#55645c]">{key.replaceAll("_", " ")}</dt>
                    <dd className="font-mono font-semibold text-[#0e2219] tabular-nums">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex flex-wrap gap-4 text-[11px] text-[#6b7b72] pt-1">
              <span>Methodology source: {assessment.methodology_version}</span>
              <span>Assessor: {assessment.assessor_name ?? "Authorised officer"}</span>
              <span>Calculated: {formatUtcDate(calc?.calculated_at || assessment.created_at)}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
