"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Copy,
  Database,
  Download,
  History,
  MapPin,
} from "lucide-react";
import type { TreeDetail } from "@/types/trees";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface TreeProfileHeaderProps {
  tree: TreeDetail;
  onExportReport: () => void;
}

export function TreeProfileHeader({
  tree,
  onExportReport,
}: TreeProfileHeaderProps) {
  const [copied, setCopied] = useState(false);

  const displayId = tree.external_tree_id || tree.id.slice(0, 8);

  async function handleCopyRef() {
    const text = `${displayId} (${tree.id})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#2e6f40]">
              {displayId}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                tree.is_simulated
                  ? "bg-[#b7791f]/15 text-[#8a5812]"
                  : "bg-[#e7ece7] text-[#174b39]"
              }`}
            >
              {tree.provenance_type}
            </span>
            <span className="rounded border border-[#dce3dc] bg-[#f6f7f2] px-2 py-0.5 font-mono text-[10px] text-[#55645c]">
              {tree.verification_status}
            </span>
          </div>

          <h1
            className="mt-2 font-serif-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#0e2219]"
            style={{ textWrap: "balance" }}
          >
            {tree.species_common || "Urban Tree"}
          </h1>
          <p className="mt-1 text-sm italic text-[#55645c]">
            {tree.species_scientific || "Botanical taxonomy unrecorded"} ·{" "}
            <span className="not-italic font-medium text-[#1d2924]">{tree.native_status}</span>
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#55645c]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#2e6f40]" aria-hidden="true" />
              <strong className="text-[#1d2924]">{tree.ward_name || "Bengaluru"}</strong>
              {tree.locality ? ` · ${tree.locality}` : ""}
              {tree.road_or_park ? ` · ${tree.road_or_park}` : ""}
            </span>

            <span className="font-mono tabular-nums">
              WGS84: {tree.latitude.toFixed(5)}, {tree.longitude.toFixed(5)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-[#2e6f40]" aria-hidden="true" />
              {tree.dataset_name || "Tree Registry"} (v{tree.dataset_version || "—"}) · Snapshot:{" "}
              {tree.source_date || formatUtcDate(tree.snapshot_imported_at)}
            </span>
          </div>
        </div>

        {/* Mandatory Cross-Page Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href={`/explore?treeId=${encodeURIComponent(tree.id)}${
              tree.ward_name ? `&ward_name=${encodeURIComponent(tree.ward_name)}` : ""
            }&include_simulated=${String(tree.is_simulated || true)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#174b39] hover:bg-[#f6f7f2] min-h-[40px]"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            View on GIS Map
          </Link>

          <Link
            href={`/report?treeId=${encodeURIComponent(tree.id)}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] min-h-[40px]"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-[#c6f35c]" aria-hidden="true" />
            Report an Issue With This Tree
          </Link>

          <button
            type="button"
            onClick={handleCopyRef}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs font-medium text-[#1d2924] hover:bg-[#e7ece7] min-h-[40px]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#2e6f40]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Reference
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3 py-2 text-xs font-medium text-[#1d2924] hover:bg-[#f6f7f2] min-h-[40px]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Tree Report
          </button>

          <Link
            href={`/trees/${tree.id}/history`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce3dc] bg-white px-3 py-2 text-xs font-medium text-[#174b39] hover:bg-[#f6f7f2] min-h-[40px]"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            Full History
          </Link>
        </div>
      </div>
    </section>
  );
}
