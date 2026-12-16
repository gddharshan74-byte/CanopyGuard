"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface RiskPayload {
  id: string;
  tree_id: string;
  report_id?: string;
  risk_assessment?: {
    id: string;
    failure_likelihood_score: number;
    impact_severity_score: number;
    target_rating_score: number;
    composite_risk_score: number;
    risk_tier: string;
    recommended_action: string;
    methodology_version: string;
    factor_breakdown: Record<string, number>;
  };
}

function RiskDetailContent() {
  const params = useParams<{ inspectionId: string }>();
  const router = useRouter();
  const [data, setData] = useState<RiskPayload | null>(null);
  const [title, setTitle] = useState("");
  const [actionType, setActionType] = useState("crown_pruning");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.inspectionId) return;
    apiFetch<RiskPayload>(`/inspections/${params.inspectionId}`)
      .then((res) => {
        setData(res);
        if (res.risk_assessment) {
          setTitle(`Mitigation (${res.risk_assessment.risk_tier.toUpperCase()} risk)`);
          setInstructions(res.risk_assessment.recommended_action);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load risk"));
  }, [params?.inspectionId]);

  async function handleCreateWorkOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!data?.risk_assessment) return;
    try {
      const wo = await apiFetch<{ id: string }>("/work-orders", {
        method: "POST",
        body: JSON.stringify({
          tree_id: data.tree_id,
          report_id: data.report_id || null,
          risk_assessment_id: data.risk_assessment.id,
          title,
          action_type: actionType,
          instructions,
        }),
      });
      router.push(`/app/work-orders/${wo.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create work order");
    }
  }

  return (
    <AppShell
      title="Arboricultural Risk Assessment"
      subtitle="Computed strictly from field inspection inputs (never satellite imagery alone)."
    >
      {error && <div className="mb-4 text-sm text-red-700">{error}</div>}
      {params?.inspectionId && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#b8d4bc] bg-[#f1f6f1] px-4 py-2.5 text-xs text-[#143d2c]">
          <span>Open this record in the full Page 7 Structural Risk Assessment Engine for explainable calculation, methodology switching, and review workflows.</span>
          <Link
            href={`/app/risk-assessments/${params.inspectionId}`}
            className="rounded-lg bg-[#143d2c] px-3 py-1.5 font-semibold text-white hover:bg-[#1b5039]"
          >
            Open Risk Engine Workspace
          </Link>
        </div>
      )}
      {data?.risk_assessment && (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#52615a]">
                {data.risk_assessment.methodology_version}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase text-amber-900">
                {data.risk_assessment.risk_tier} (Score {data.risk_assessment.composite_risk_score})
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#f6f5f0] p-3">
                <p className="text-xs text-[#52615a]">Failure Likelihood</p>
                <p className="mt-1 text-xl font-semibold">{data.risk_assessment.failure_likelihood_score}/5</p>
              </div>
              <div className="rounded-xl bg-[#f6f5f0] p-3">
                <p className="text-xs text-[#52615a]">Impact Severity</p>
                <p className="mt-1 text-xl font-semibold">{data.risk_assessment.impact_severity_score}/5</p>
              </div>
              <div className="rounded-xl bg-[#f6f5f0] p-3">
                <p className="text-xs text-[#52615a]">Target Rating</p>
                <p className="mt-1 text-xl font-semibold">{data.risk_assessment.target_rating_score}/5</p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase text-[#52615a]">Factor Breakdown</h3>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                {Object.entries(data.risk_assessment.factor_breakdown).map(([k, v]) => (
                  <div key={k} className="flex justify-between rounded bg-[#faf9f6] px-3 py-1.5">
                    <span className="capitalize">{k.replaceAll("_", " ")}</span>
                    <span className="font-mono font-semibold">{v}</span>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <form
            onSubmit={handleCreateWorkOrder}
            className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold">Dispatch Maintenance Work Order</h2>
            <div>
              <label className="block text-xs font-medium">Work Order Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Action Type</label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              >
                <option value="crown_pruning">Crown reduction / deadwood pruning</option>
                <option value="root_depaving">Root-zone de-paving & aeration</option>
                <option value="cabling_bracing">Structural cabling / bracing</option>
                <option value="pest_treatment">Integrated pest treatment</option>
                <option value="safety_cordon">Emergency safety cordon</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium">Field Crew Instructions</label>
              <textarea
                required
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#2e6f40] py-2.5 text-sm font-semibold text-white hover:bg-[#245932]"
            >
              Create Work Order
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}

export default function RiskDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f6f5f0] p-8 text-sm">Loading risk assessment...</div>}>
      <RiskDetailContent />
    </Suspense>
  );
}
