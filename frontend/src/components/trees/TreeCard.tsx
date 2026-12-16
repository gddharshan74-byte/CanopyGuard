"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { TreeExplorerItem } from "@/types/trees";

interface TreeCardProps {
  tree: TreeExplorerItem;
  selectedForCompare: boolean;
  disableCompare: boolean;
  onToggleCompare: (treeId: string) => void;
}

export function TreeCard({
  tree,
  selectedForCompare,
  disableCompare,
  onToggleCompare,
}: TreeCardProps) {
  return (
    <article className="rounded-2xl border border-[#dce3dc] bg-white p-5 flex flex-col justify-between transition-colors hover:border-[#2e6f40]/50">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#2e6f40]">
              {tree.external_tree_id || tree.id.slice(0, 8)}
            </p>
            <h3 className="mt-1 text-base font-semibold text-[#0e2219]">
              {tree.species_common || "Unclassified species"}
            </h3>
            {tree.species_scientific && (
              <p className="text-xs italic text-[#55645c]">{tree.species_scientific}</p>
            )}
          </div>

          <span
            className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
              tree.is_simulated
                ? "bg-[#b7791f]/15 text-[#8a5812]"
                : "bg-[#e7ece7] text-[#174b39]"
            }`}
          >
            {tree.is_simulated ? "Demo Seed" : "Official"}
          </span>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-xs text-[#55645c]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2e6f40]" aria-hidden="true" />
          <span>
            {tree.ward_name || "Bengaluru"}
            {tree.locality ? ` · ${tree.locality}` : ""}
          </span>
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-[#f6f7f2] p-2.5">
            <dt className="text-[10px] font-mono uppercase text-[#55645c]">Health</dt>
            <dd className="mt-0.5 font-medium text-[#1d2924]">
              {tree.health_status || "Not recorded"}
            </dd>
          </div>
          <div className="rounded-lg bg-[#f6f7f2] p-2.5">
            <dt className="text-[10px] font-mono uppercase text-[#55645c]">Origin</dt>
            <dd className="mt-0.5 font-medium text-[#1d2924]">{tree.native_status}</dd>
          </div>
          {tree.height_m !== null && (
            <div className="rounded-lg bg-[#f6f7f2] p-2.5">
              <dt className="text-[10px] font-mono uppercase text-[#55645c]">Height</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-[#0e2219]">
                {tree.height_m} m
              </dd>
            </div>
          )}
          {tree.girth_cm !== null && (
            <div className="rounded-lg bg-[#f6f7f2] p-2.5">
              <dt className="text-[10px] font-mono uppercase text-[#55645c]">Girth</dt>
              <dd className="mt-0.5 font-semibold tabular-nums text-[#0e2219]">
                {tree.girth_cm} cm
              </dd>
            </div>
          )}
        </dl>

        <p className="mt-3 text-[11px] text-[#55645c] tabular-nums">
          Reports: {tree.report_count} · Inspections: {tree.inspection_count} · Work orders:{" "}
          {tree.work_order_count}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-[#dce3dc] flex items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs text-[#55645c] cursor-pointer">
          <input
            type="checkbox"
            checked={selectedForCompare}
            disabled={disableCompare}
            onChange={() => onToggleCompare(tree.id)}
            className="h-3.5 w-3.5 accent-[#2e6f40]"
          />
          Compare
        </label>

        <Link
          href={`/trees/${tree.id}`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#0e2219] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#174b39]"
        >
          View Profile
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
