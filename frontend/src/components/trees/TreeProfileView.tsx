"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusCircle } from "lucide-react";
import { TreeProfileHeader } from "@/components/trees/TreeProfileHeader";
import { TreeIdentityPanel } from "@/components/trees/TreeIdentityPanel";
import { TreeMetrics } from "@/components/trees/TreeMetrics";
import { TreeGallery } from "@/components/trees/TreeGallery";
import { TreeHistory } from "@/components/trees/TreeHistory";
import { TreeReports } from "@/components/trees/TreeReports";
import { TreeInspections } from "@/components/trees/TreeInspections";
import { TreeMaintenance } from "@/components/trees/TreeMaintenance";
import { TreeTimeline } from "@/components/trees/TreeTimeline";
import {
  CardSkeleton,
  SectionErrorState,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { observationService } from "@/services/observationService";
import { treeService } from "@/services/treeService";

type ProfileTab = "overview" | "operations" | "timeline" | "gallery";

export function TreeProfileView({ treeId }: { treeId: string }) {
  const queryClient = useQueryClient();
  const { token, userRole } = useAuthSession();

  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [showObsForm, setShowObsForm] = useState(false);

  // New observation form state
  const [obsHealth, setObsHealth] = useState("");
  const [obsHeight, setObsHeight] = useState("");
  const [obsGirth, setObsGirth] = useState("");
  const [obsCanopy, setObsCanopy] = useState("");
  const [obsCrownDensity, setObsCrownDensity] = useState("");
  const [obsInjuries, setObsInjuries] = useState("");
  const [obsNotes, setObsNotes] = useState("");
  const [obsError, setObsError] = useState<string | null>(null);

  const healthId = useId();
  const heightId = useId();
  const girthId = useId();
  const canopyId = useId();
  const densityId = useId();
  const injuriesId = useId();
  const notesId = useId();

  const authKey = userRole ?? "public";

  const treeQuery = useQuery({
    queryKey: ["tree-detail", treeId],
    queryFn: () => treeService.getById(treeId),
    enabled: Boolean(treeId),
  });

  const observationsQuery = useQuery({
    queryKey: ["tree-observations", treeId],
    queryFn: () => observationService.listByTree(treeId),
    enabled: Boolean(treeId),
  });

  const historyQuery = useQuery({
    queryKey: ["tree-history", treeId, authKey],
    queryFn: () => treeService.getHistory(treeId),
    enabled: Boolean(treeId),
  });

  const reportsQuery = useQuery({
    queryKey: ["tree-reports", treeId, authKey],
    queryFn: () => treeService.getReports(treeId),
    enabled: Boolean(treeId),
  });

  const inspectionsQuery = useQuery({
    queryKey: ["tree-inspections", treeId, authKey],
    queryFn: () => treeService.getInspections(treeId),
    enabled: Boolean(treeId),
  });

  const workOrdersQuery = useQuery({
    queryKey: ["tree-work-orders", treeId, authKey],
    queryFn: () => treeService.getWorkOrders(treeId),
    enabled: Boolean(treeId),
  });

  const envQuery = useQuery({
    queryKey: ["tree-environment", treeId],
    queryFn: () => treeService.getEnvironment(treeId),
    enabled: Boolean(treeId),
  });

  const galleryQuery = useQuery({
    queryKey: ["tree-gallery", treeId, authKey],
    queryFn: () => treeService.getGallery(treeId),
    enabled: Boolean(treeId),
  });

  const obsMutation = useMutation({
    mutationFn: () =>
      observationService.createForTree(treeId, {
        health_status: obsHealth || null,
        height_m: obsHeight ? Number(obsHeight) : null,
        girth_cm: obsGirth ? Number(obsGirth) : null,
        canopy_diameter_m: obsCanopy ? Number(obsCanopy) : null,
        crown_density: obsCrownDensity || null,
        visible_injuries: obsInjuries || null,
        notes: obsNotes || null,
      }),
    onSuccess: () => {
      setObsHealth("");
      setObsHeight("");
      setObsGirth("");
      setObsCanopy("");
      setObsCrownDensity("");
      setObsInjuries("");
      setObsNotes("");
      setObsError(null);
      setShowObsForm(false);
      queryClient.invalidateQueries({ queryKey: ["tree-observations", treeId] });
      queryClient.invalidateQueries({ queryKey: ["tree-history", treeId] });
      queryClient.invalidateQueries({ queryKey: ["tree-detail", treeId] });
    },
    onError: (err: Error) => {
      setObsError(err.message);
    },
  });

  function handleExportTreeReport() {
    if (!treeQuery.data) return;
    const reportPayload = {
      exported_at: new Date().toISOString(),
      tree: treeQuery.data,
      observations: observationsQuery.data ?? [],
      reports: reportsQuery.data ?? null,
      inspections: inspectionsQuery.data ?? null,
      work_orders: workOrdersQuery.data ?? null,
      environment: envQuery.data ?? null,
      snapshots: historyQuery.data?.snapshots ?? [],
    };
    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tree-report-${treeQuery.data.external_tree_id || treeId.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (treeQuery.error) {
    return (
      <SectionErrorState
        title="Unable to load tree profile"
        message={(treeQuery.error as Error).message}
        onRetry={() => treeQuery.refetch()}
      />
    );
  }

  if (treeQuery.isLoading || !treeQuery.data) {
    return (
      <div className="space-y-5">
        <CardSkeleton heightClass="h-44" />
        <CardSkeleton heightClass="h-64" />
      </div>
    );
  }

  const tree = treeQuery.data;
  const canInspect = userRole === "inspector" || userRole === "coordinator" || userRole === "admin";
  const canCoordinate = userRole === "coordinator" || userRole === "admin";

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: "overview", label: "Overview & Condition" },
    {
      id: "operations",
      label: `Reports, Inspections & Maintenance (${
        (reportsQuery.data?.total_count ?? 0) +
        (inspectionsQuery.data?.total_count ?? 0) +
        (workOrdersQuery.data?.total_count ?? 0)
      })`,
    },
    { id: "timeline", label: `Snapshots & Timeline (${historyQuery.data?.events.length ?? 0})` },
    { id: "gallery", label: `Photographs (${galleryQuery.data?.items.length ?? 0})` },
  ];

  return (
    <div className="space-y-6">
      <TreeProfileHeader tree={tree} onExportReport={handleExportTreeReport} />

      {/* Contextual Role-Enforced Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce3dc] bg-white px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {token ? (
            <button
              type="button"
              onClick={() => setShowObsForm((v) => !v)}
              aria-expanded={showObsForm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2e6f40]/40 bg-[#e7ece7]/60 px-3 py-1.5 font-semibold text-[#174b39] hover:bg-[#dce3dc]"
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {showObsForm ? "Cancel Observation" : "Submit New Observation"}
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] px-3 py-1.5 font-medium text-[#55645c] hover:text-[#0e2219]"
            >
              Sign in to log field/citizen observation
            </Link>
          )}

          {canInspect && (
            <Link
              href={`/app/inspections?treeId=${encodeURIComponent(tree.id)}`}
              className="rounded-lg border border-[#dce3dc] px-3 py-1.5 font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
            >
              Schedule / Record Inspection
            </Link>
          )}

          {canCoordinate && (
            <Link
              href={`/app/work-orders?treeId=${encodeURIComponent(tree.id)}`}
              className="rounded-lg border border-[#dce3dc] px-3 py-1.5 font-semibold text-[#1d2924] hover:bg-[#f6f7f2]"
            >
              View / Create Work Order
            </Link>
          )}
        </div>

        {/* Accessible Tablist */}
        <div role="tablist" aria-label="Tree profile sections" className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? "bg-[#0e2219] text-white"
                  : "text-[#55645c] hover:bg-[#f6f7f2] hover:text-[#0e2219]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Independent Observation Submission Drawer (never overwrites census snapshot) */}
      {showObsForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            obsMutation.mutate();
          }}
          className="rounded-2xl border border-[#2e6f40]/40 bg-white p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0e2219]">
              Record Independent Tree Observation
            </h2>
            <p className="text-xs text-[#55645c]">
              Stored as a dated observation record; original source census attributes are preserved
              unchanged.
            </p>
          </div>

          {obsError && (
            <div className="rounded-lg border border-[#b54747]/40 bg-[#b54747]/10 px-3 py-2 text-xs text-[#b54747]">
              {obsError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor={healthId} className="block text-xs font-medium mb-1">
                Observed Health
              </label>
              <select
                id={healthId}
                value={obsHealth}
                onChange={(e) => setObsHealth(e.target.value)}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
              >
                <option value="">Not assessed</option>
                <option value="Good">Good</option>
                <option value="Moderate">Moderate</option>
                <option value="Poor">Poor</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor={densityId} className="block text-xs font-medium mb-1">
                Crown Density
              </label>
              <select
                id={densityId}
                value={obsCrownDensity}
                onChange={(e) => setObsCrownDensity(e.target.value)}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
              >
                <option value="">Not recorded</option>
                <option value="Dense">Dense (&gt;75%)</option>
                <option value="Moderate">Moderate (40–75%)</option>
                <option value="Sparse">Sparse (&lt;40%)</option>
              </select>
            </div>
            <div>
              <label htmlFor={injuriesId} className="block text-xs font-medium mb-1">
                Visible Injuries (Optional)
              </label>
              <input
                id={injuriesId}
                type="text"
                value={obsInjuries}
                onChange={(e) => setObsInjuries(e.target.value)}
                placeholder="e.g., Bark stripping, branch split"
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor={heightId} className="block text-xs font-medium mb-1">
                Height (m)
              </label>
              <input
                id={heightId}
                type="number"
                step="0.1"
                min="0.1"
                value={obsHeight}
                onChange={(e) => setObsHeight(e.target.value)}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor={girthId} className="block text-xs font-medium mb-1">
                Girth GBH (cm)
              </label>
              <input
                id={girthId}
                type="number"
                step="0.5"
                min="1"
                value={obsGirth}
                onChange={(e) => setObsGirth(e.target.value)}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor={canopyId} className="block text-xs font-medium mb-1">
                Crown Diameter (m)
              </label>
              <input
                id={canopyId}
                type="number"
                step="0.1"
                min="0.1"
                value={obsCanopy}
                onChange={(e) => setObsCanopy(e.target.value)}
                className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor={notesId} className="block text-xs font-medium mb-1">
              Observation Notes
            </label>
            <textarea
              id={notesId}
              rows={2}
              value={obsNotes}
              onChange={(e) => setObsNotes(e.target.value)}
              placeholder="Document crown foliage, root collar clearance, or site context..."
              className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={obsMutation.isPending}
              className="rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50"
            >
              {obsMutation.isPending ? "Saving..." : "Save Observation"}
            </button>
          </div>
        </form>
      )}

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <TreeIdentityPanel tree={tree} observations={observationsQuery.data ?? []} />
          <TreeMetrics
            tree={tree}
            observations={observationsQuery.data ?? []}
            environment={envQuery.data}
          />
        </div>
      )}

      {activeTab === "operations" && (
        <div className="space-y-6">
          <TreeReports treeId={tree.id} data={reportsQuery.data} />
          <TreeInspections
            treeId={tree.id}
            data={inspectionsQuery.data}
            canInspect={canInspect}
          />
          <TreeMaintenance data={workOrdersQuery.data} />
        </div>
      )}

      {activeTab === "timeline" && (
        <div className="space-y-6">
          <TreeHistory snapshots={historyQuery.data?.snapshots ?? []} />
          <TreeTimeline events={historyQuery.data?.events ?? []} />
        </div>
      )}

      {activeTab === "gallery" && <TreeGallery data={galleryQuery.data} />}
    </div>
  );
}
