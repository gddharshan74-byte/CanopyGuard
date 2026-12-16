"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Scale, X } from "lucide-react";
import { treeService } from "@/services/treeService";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface TreeComparePanelProps {
  selectedIds: string[];
  onRemoveId: (id: string) => void;
  onClear: () => void;
}

export function TreeComparePanel({
  selectedIds,
  onRemoveId,
  onClear,
}: TreeComparePanelProps) {
  const compareQuery = useQuery({
    queryKey: ["tree-compare", selectedIds],
    queryFn: () => treeService.compare(selectedIds),
    enabled: selectedIds.length >= 2,
  });

  if (selectedIds.length === 0) return null;

  return (
    <section
      aria-label="Tree comparison"
      className="rounded-2xl border border-[#2e6f40]/35 bg-white p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0e2219]">
            Compare Selected Trees ({selectedIds.length}/3)
          </h2>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-[#55645c] hover:text-[#0e2219]"
        >
          Clear selection
        </button>
      </div>

      {selectedIds.length < 2 ? (
        <p className="text-xs text-[#55645c]">
          Select at least one more tree (up to 3 total) to compare shared attributes side by side.
        </p>
      ) : compareQuery.isLoading ? (
        <p className="text-xs text-[#55645c]">Loading comparable attributes...</p>
      ) : compareQuery.data ? (
        compareQuery.data.comparable_fields.length === 0 ? (
          <p className="text-xs text-[#55645c]">
            Selected trees do not share populated physical measurements yet.
          </p>
        ) : (
          <div className="cg-table-region rounded-xl border border-[#dce3dc]">
            <table className="w-full text-left text-xs">
              <caption className="visually-hidden">
                Comparison of attributes populated across all selected trees
              </caption>
              <thead className="border-b border-[#dce3dc] bg-[#f6f7f2]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-mono text-[10px] uppercase text-[#55645c]">
                    Shared Attribute
                  </th>
                  {compareQuery.data.trees.map((t) => (
                    <th key={t.id} scope="col" className="px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#0e2219]">
                          {t.external_tree_id || t.id.slice(0, 8)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveId(t.id)}
                          aria-label={`Remove ${t.external_tree_id || t.id} from comparison`}
                          className="rounded p-0.5 text-[#55645c] hover:bg-[#dce3dc]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce3dc]">
                {compareQuery.data.comparable_fields.map((field) => (
                  <tr key={field.key}>
                    <th scope="row" className="px-4 py-2.5 font-medium text-[#55645c]">
                      {field.label}
                      {field.unit && field.unit !== "count" ? ` (${field.unit})` : ""}
                    </th>
                    {compareQuery.data!.trees.map((t) => {
                      const raw = field.values[t.id];
                      const display =
                        field.key === "last_observed_at" && typeof raw === "string"
                          ? formatUtcDate(raw)
                          : String(raw);
                      return (
                        <td key={t.id} className="px-4 py-2.5 tabular-nums text-[#1d2924]">
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </section>
  );
}
