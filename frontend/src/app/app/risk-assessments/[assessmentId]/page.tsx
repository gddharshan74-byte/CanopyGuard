"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Calculator, Clock, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SafetyDisclaimerBanner } from "@/components/risk/SafetyDisclaimerBanner";
import { InspectionSummary } from "@/components/risk/InspectionSummary";
import { CalculationExplanation } from "@/components/risk/CalculationExplanation";
import { ReviewPanel } from "@/components/risk/ReviewPanel";
import { AssessmentHistory } from "@/components/risk/AssessmentHistory";
import { NextActionPanel } from "@/components/risk/NextActionPanel";
import {
  CardSkeleton,
  SectionErrorState,
  SectionRestrictedState,
  formatUtcDate,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { riskService } from "@/services/riskService";
import type { RiskAssessmentDetailResponse } from "@/types/risk";

function AssessmentWorkspaceInner({
  detail,
  targetId,
  userRole,
}: {
  detail: RiskAssessmentDetailResponse;
  targetId: string;
  userRole: string | null;
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const existingMeth =
    detail.assessment?.methodology_version ?? "Bengaluru-Urban-Forest-Manual-v1";
  const snapshot = detail.assessment?.input_snapshot ?? {};

  const [methodologyVersion, setMethodologyVersion] = useState<string>(existingMeth);
  const [trunkCondition, setTrunkCondition] = useState<string>(
    String(snapshot.trunk_condition ?? detail.inspection.trunk_condition ?? "")
  );
  const [rootCondition, setRootCondition] = useState<string>(
    String(snapshot.root_zone_condition ?? detail.inspection.root_zone_condition ?? "")
  );
  const [diebackPct, setDiebackPct] = useState<number>(
    Number(snapshot.canopy_dieback_pct ?? detail.inspection.canopy_dieback_pct ?? 0)
  );
  const [leanDeg, setLeanDeg] = useState<number>(
    Number(snapshot.lean_angle_deg ?? detail.inspection.lean_angle_deg ?? 0)
  );
  const [pestSigns, setPestSigns] = useState<boolean>(
    Boolean(snapshot.pest_or_disease_signs ?? detail.inspection.pest_or_disease_signs)
  );
  const [targetOccupancy, setTargetOccupancy] = useState<string>(
    String(snapshot.target_occupancy ?? detail.inspection.target_occupancy ?? "")
  );

  // Manual v2 table factors (only used when Bengaluru-Urban-Forest-Manual-v2-Table selected)
  const [heightFactor, setHeightFactor] = useState<string>(
    snapshot.height_factor != null ? String(snapshot.height_factor) : "2"
  );
  const [partsFactor, setPartsFactor] = useState<string>(
    snapshot.parts_likely_to_fail_rating != null ? String(snapshot.parts_likely_to_fail_rating) : "3"
  );
  const [probFactor, setProbFactor] = useState<string>(
    snapshot.probability_of_failure_rating != null ? String(snapshot.probability_of_failure_rating) : "3"
  );
  const [targetHazardFactor, setTargetHazardFactor] = useState<string>(
    snapshot.target_hazard_factor != null ? String(snapshot.target_hazard_factor) : "2"
  );

  const normalizedRole = (userRole ?? "").toLowerCase();
  const canCoordinatorAct = ["coordinator", "admin"].includes(normalizedRole);

  const calculateMutation = useMutation({
    mutationFn: () =>
      riskService.calculate(targetId, {
        methodology_version: methodologyVersion,
        trunk_condition: trunkCondition,
        root_zone_condition: rootCondition,
        canopy_dieback_pct: diebackPct,
        lean_angle_deg: leanDeg,
        pest_or_disease_signs: pestSigns,
        target_occupancy: targetOccupancy,
        ...(methodologyVersion === "Bengaluru-Urban-Forest-Manual-v2-Table"
          ? {
              height_factor: Number(heightFactor),
              parts_likely_to_fail_rating: Number(partsFactor),
              probability_of_failure_rating: Number(probFactor),
              target_hazard_factor: Number(targetHazardFactor),
            }
          : {}),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["risk-detail", targetId] });
      queryClient.invalidateQueries({ queryKey: ["risk-dashboard"] });
      if (res.assessment_id && res.assessment_id !== targetId) {
        router.replace(`/app/risk-assessments/${res.assessment_id}`);
      }
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload: {
      decision: "approve" | "request_clarification" | "return_for_inspection";
      review_notes: string;
    }) => riskService.review(detail.assessment!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["risk-detail", targetId] });
      queryClient.invalidateQueries({ queryKey: ["risk-dashboard"] });
    },
  });

  const missingInputs = !trunkCondition || !rootCondition || !targetOccupancy;

  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/risk-assessments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143d2c] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Structural Risk Queue
        </Link>

        {detail.assessment && (
          <span className="font-mono text-xs font-semibold text-[#2e6f40]">
            {detail.assessment.assessment_reference}
          </span>
        )}
      </div>

      <SafetyDisclaimerBanner text={detail.safety_disclaimer} />

      <InspectionSummary inspection={detail.inspection} tree={detail.tree} />

      {/* Explainable Input & Calculation Engine Workspace */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2e6f40]">
              Backend Methodology Calculator
            </p>
            <h2 className="text-base font-semibold text-[#0e2219]">
              Assessment Inputs & Scoring Configuration
            </h2>
            <p className="text-xs text-[#55645c]">
              Pre-populated from the linked Field Inspection. Recalculation appends a new versioned
              record without erasing historical calculations.
            </p>
          </div>

          <div className="min-w-[260px]">
            <label
              htmlFor="methodology-select"
              className="block text-[10px] font-semibold uppercase tracking-wider text-[#55645c]"
            >
              Methodology Edition
            </label>
            <select
              id="methodology-select"
              value={methodologyVersion}
              onChange={(e) => setMethodologyVersion(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-3 py-2 text-xs font-mono text-[#0e2219]"
            >
              <option value="Bengaluru-Urban-Forest-Manual-v1">
                Bengaluru-Urban-Forest-Manual-v1
              </option>
              <option value="Bengaluru-Urban-Forest-Manual-v2-Table">
                Bengaluru-Urban-Forest-Manual-v2-Table (Factor Multipliers)
              </option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="block text-[11px] font-semibold text-[#55645c]">Trunk Condition</label>
            <select
              value={trunkCondition}
              onChange={(e) => setTrunkCondition(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs"
            >
              <option value="">Not Provided</option>
              <option value="sound">Sound (1)</option>
              <option value="minor_cavity">Minor Cavity (2)</option>
              <option value="crack_or_decay">Crack or Decay (4)</option>
              <option value="severe_structural_defect">Severe Structural Defect (5)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#55645c]">Root Zone</label>
            <select
              value={rootCondition}
              onChange={(e) => setRootCondition(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs"
            >
              <option value="">Not Provided</option>
              <option value="stable">Stable (1)</option>
              <option value="compacted_or_paved">Compacted / Paved (2)</option>
              <option value="girdled_or_damaged">Girdled / Damaged (4)</option>
              <option value="heaving_or_exposed">Heaving / Exposed (5)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#55645c]">Dieback (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={diebackPct}
              onChange={(e) => setDiebackPct(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#55645c]">Lean (°)</label>
            <input
              type="number"
              min={0}
              max={90}
              step="0.5"
              value={leanDeg}
              onChange={(e) => setLeanDeg(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#55645c]">Target Occupancy</label>
            <select
              value={targetOccupancy}
              onChange={(e) => setTargetOccupancy(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-[#f8faf7] px-2.5 py-2 text-xs"
            >
              <option value="">Not Provided</option>
              <option value="low">Low (1)</option>
              <option value="moderate">Moderate (2)</option>
              <option value="high">High (4)</option>
              <option value="critical_corridor">Critical Corridor (5)</option>
            </select>
          </div>

          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1d2924] cursor-pointer">
              <input
                type="checkbox"
                checked={pestSigns}
                onChange={(e) => setPestSigns(e.target.checked)}
                className="h-4 w-4 rounded border-[#b8c4bc] text-[#143d2c]"
              />
              Pest / disease (+2)
            </label>
          </div>
        </div>

        {methodologyVersion === "Bengaluru-Urban-Forest-Manual-v2-Table" && (
          <div className="rounded-xl border border-[#e2e8e0] bg-[#f8faf7] p-4 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2e6f40]">
              Manual Multiplication Factors (1.0 – 5.0)
            </p>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-medium text-[#55645c]">Height Factor</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step="0.5"
                  value={heightFactor}
                  onChange={(e) => setHeightFactor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#55645c]">
                  Parts Likely to Fail
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step="0.5"
                  value={partsFactor}
                  onChange={(e) => setPartsFactor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#55645c]">
                  Probability of Failure
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step="0.5"
                  value={probFactor}
                  onChange={(e) => setProbFactor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#55645c]">
                  Target Hazard Rating
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step="0.5"
                  value={targetHazardFactor}
                  onChange={(e) => setTargetHazardFactor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {calculateMutation.error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {calculateMutation.error.message}
          </p>
        )}

        <div className="flex justify-end border-t border-[#e8ede7] pt-3">
          <button
            type="button"
            disabled={missingInputs || calculateMutation.isPending}
            onClick={() => calculateMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#143d2c] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1b5039] disabled:opacity-45"
          >
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            {calculateMutation.isPending
              ? "Calculating & Saving..."
              : detail.assessment
              ? "Recalculate & Store New Revision"
              : "Calculate & Store Risk Assessment"}
          </button>
        </div>
      </section>

      <CalculationExplanation assessment={detail.assessment} />

      <ReviewPanel
        assessment={detail.assessment}
        canReview={canCoordinatorAct}
        isSubmitting={reviewMutation.isPending}
        reviewError={reviewMutation.error ? reviewMutation.error.message : null}
        onSubmitReview={(payload) => reviewMutation.mutate(payload)}
      />

      <NextActionPanel detail={detail} canDispatchWorkOrder={canCoordinatorAct} />

      <AssessmentHistory history={detail.history} />

      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#0e2219]">Assessment Audit Trail</h2>
        </div>
        {detail.audit_logs.length === 0 ? (
          <p className="text-xs text-[#6b7b72]">No audit events recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#edf1ec] text-xs">
            {detail.audit_logs.map((l) => (
              <li key={l.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium capitalize text-[#0e2219]">
                  {l.action.replaceAll("_", " ")}
                </span>
                <span className="text-[#6b7b72] tabular-nums">{formatUtcDate(l.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function AssessmentDetailContent() {
  const params = useParams();
  const targetId = String(params?.assessmentId ?? "");
  const { token, userRole } = useAuthSession();

  const normalizedRole = (userRole ?? "").toLowerCase();
  const isAuthorised =
    !token || ["inspector", "coordinator", "admin"].includes(normalizedRole);

  const detailQuery = useQuery({
    queryKey: ["risk-detail", targetId],
    queryFn: () => riskService.getDetail(targetId),
    enabled: Boolean(targetId && token && isAuthorised),
  });

  return (
    <AppShell
      breadcrumbs={[
        { label: "CanopyGuard", href: "/app/overview" },
        { label: "Risk Assessments", href: "/app/risk-assessments" },
        { label: detailQuery.data?.assessment?.assessment_reference ?? "Assessment Record" },
      ]}
    >
      {!token ? (
        <section className="rounded-2xl border border-[#dce3dc] bg-white p-6 text-center space-y-3">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#2e6f40]" aria-hidden="true" />
          <h1 className="text-lg font-semibold text-[#0e2219]">Sign in Required</h1>
          <p className="text-sm text-[#55645c]">
            Structural risk assessments are accessible only to authorised inspectors, coordinators,
            and administrators.
          </p>
          <Link
            href="/login"
            className="inline-flex rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white"
          >
            Sign in
          </Link>
        </section>
      ) : !isAuthorised ? (
        <SectionRestrictedState reason="This structural risk assessment requires Inspector, Coordinator, or Administrator privileges." />
      ) : detailQuery.isLoading ? (
        <div className="space-y-4">
          <CardSkeleton heightClass="h-36" />
          <CardSkeleton heightClass="h-44" />
        </div>
      ) : detailQuery.error || !detailQuery.data ? (
        <SectionErrorState
          message={detailQuery.error?.message || "Assessment record could not be loaded."}
          onRetry={() => detailQuery.refetch()}
        />
      ) : (
        <AssessmentWorkspaceInner
          key={`${detailQuery.data.inspection.id}-${detailQuery.data.assessment?.id ?? "pending"}-${detailQuery.data.assessment?.review_status ?? "none"}`}
          detail={detailQuery.data}
          targetId={targetId}
          userRole={userRole}
        />
      )}
    </AppShell>
  );
}

export default function RiskAssessmentDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6 space-y-4">
          <CardSkeleton heightClass="h-36" />
          <CardSkeleton heightClass="h-44" />
        </div>
      }
    >
      <AssessmentDetailContent />
    </Suspense>
  );
}
