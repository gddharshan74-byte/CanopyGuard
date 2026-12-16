"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TreePine } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { treeService } from "@/services/treeService";
import type { TreeDetail } from "@/types/trees";

interface ReportResponse {
  id: string;
  reference_code: string;
  tree_id?: string | null;
  status: string;
}

function ReportIssueContent() {
  const searchParams = useSearchParams();
  const initialTreeId = searchParams.get("treeId") || "";

  const [linkedTree, setLinkedTree] = useState<TreeDetail | null>(null);
  const [treeLoadError, setTreeLoadError] = useState<string | null>(null);
  const [category, setCategory] = useState("leaning_or_damaged_branch");
  const [description, setDescription] = useState("");
  const [wardName, setWardName] = useState("");
  const [latitude, setLatitude] = useState("12.9716");
  const [longitude, setLongitude] = useState("77.5946");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<ReportResponse | null>(null);

  useEffect(() => {
    if (!initialTreeId) return;
    let cancelled = false;
    treeService
      .getById(initialTreeId)
      .then((tree) => {
        if (cancelled) return;
        setLinkedTree(tree);
        setLatitude(String(tree.latitude));
        setLongitude(String(tree.longitude));
        if (tree.ward_name) setWardName(tree.ward_name);
      })
      .catch((err) => {
        if (!cancelled) {
          setTreeLoadError(err instanceof Error ? err.message : "Could not load selected tree");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialTreeId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<ReportResponse>("/reports", {
        method: "POST",
        body: JSON.stringify({
          tree_id: linkedTree?.id || initialTreeId || null,
          category,
          description,
          ward_name: wardName || null,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
        }),
      });
      setSubmitted(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f2] text-[#1d2924]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pt-28 pb-16 sm:px-6">
        <h1 className="font-serif-display text-3xl font-medium tracking-tight text-[#0e2219]">
          Report a Tree Issue
        </h1>
        <p className="mt-2 text-sm text-[#55645c]">
          Submit an observation for Bengaluru municipal triage and on-site arboricultural inspection.
        </p>

        {linkedTree && (
          <div className="mt-6 rounded-2xl border border-[#2e6f40]/35 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e7ece7] text-[#174b39]">
                <TreePine className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#2e6f40]">
                  Linked Tree Record Preselected
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#0e2219]">
                  {linkedTree.species_common || "Urban Tree"} (
                  {linkedTree.external_tree_id || linkedTree.id.slice(0, 8)})
                </p>
                <p className="text-[#55645c]">
                  {linkedTree.ward_name || "Bengaluru"} · {linkedTree.latitude.toFixed(5)},{" "}
                  {linkedTree.longitude.toFixed(5)}
                </p>
              </div>
            </div>
            <Link
              href={`/trees/${linkedTree.id}`}
              className="font-semibold text-[#2e6f40] hover:underline"
            >
              View Tree Profile →
            </Link>
          </div>
        )}

        {treeLoadError && (
          <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Could not prefill tree {initialTreeId}: {treeLoadError}
          </div>
        )}

        {submitted ? (
          <div className="mt-8 rounded-2xl border border-emerald-200 bg-white p-8 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6f40]">
              Report Recorded
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              Reference: <span className="font-mono">{submitted.reference_code}</span>
            </h2>
            <p className="mt-2 text-sm text-[#55645c]">
              Current status: <strong className="text-[#1d2924]">{submitted.status}</strong>. Save
              your reference code to track inspection and maintenance progress.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/track/${submitted.reference_code}`}
                className="rounded-lg bg-[#2e6f40] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#174b39]"
              >
                Track this report
              </Link>
              {(submitted.tree_id || linkedTree?.id) && (
                <Link
                  href={`/trees/${submitted.tree_id || linkedTree?.id}`}
                  className="rounded-lg border border-[#dce3dc] px-4 py-2.5 text-sm font-medium text-[#174b39] hover:bg-[#f6f7f2]"
                >
                  Return to Tree Profile
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmitted(null);
                  setDescription("");
                }}
                className="rounded-lg border border-[#dce3dc] px-4 py-2.5 text-sm font-medium"
              >
                Submit another
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-5 rounded-2xl border border-[#dce3dc] bg-white p-6 shadow-xs sm:p-8"
          >
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium">Issue Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="leaning_or_damaged_branch">Leaning trunk or damaged branch</option>
                <option value="root_zone_excavation">Root-zone excavation or paving</option>
                <option value="pest_or_disease">Visible pest or disease signs</option>
                <option value="fallen_tree_obstruction">Fallen tree / road obstruction</option>
                <option value="sapling_care_needed">Sapling watering or guard needed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium">Ward / Locality (Optional)</label>
              <input
                type="text"
                value={wardName}
                onChange={(e) => setWardName(e.target.value)}
                placeholder="e.g., Shanthala Nagar, Indiranagar"
                className="mt-1.5 w-full rounded-lg border border-[#dce3dc] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium">Latitude (Bengaluru)</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium">Longitude (Bengaluru)</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#dce3dc] px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium">Observation Details</label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you observed, nearby landmarks, and any immediate pedestrian/traffic impact..."
                className="mt-1.5 w-full rounded-lg border border-[#dce3dc] px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0e2219] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#174b39] disabled:opacity-50"
            >
              {submitting ? "Submitting observation..." : "Submit Citizen Report"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

export default function ReportIssuePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f6f7f2] p-8 text-sm text-[#55645c]">
          Loading report form...
        </div>
      }
    >
      <ReportIssueContent />
    </Suspense>
  );
}
