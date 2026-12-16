"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface TreeItem {
  id: string;
  external_tree_id?: string;
  species_common?: string;
  species_scientific?: string;
  ward_name?: string;
  locality?: string;
  latitude: number;
  longitude: number;
  health_status?: string;
  provenance_type: string;
  is_simulated: boolean;
}

export default function OperationalMapPage() {
  const [trees, setTrees] = useState<TreeItem[]>([]);
  const [wardFilter, setWardFilter] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const query = wardFilter ? `?ward_name=${encodeURIComponent(wardFilter)}` : "";
    apiFetch<TreeItem[]>(`/trees${query}`)
      .then(setTrees)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load trees"));
  }, [wardFilter]);

  return (
    <AppShell
      title="Operational Tree Registry & Map"
      subtitle="Select any tree record to view biometrics, inspection history, and work orders."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <input
          type="text"
          value={wardFilter}
          onChange={(e) => setWardFilter(e.target.value)}
          placeholder="Filter by ward (e.g., Shanthala Nagar, Domlur)..."
          className="w-full max-w-sm rounded-lg border border-[#d5d2c8] bg-white px-3.5 py-2 text-sm"
        />
        <Link
          href="/explore"
          className="rounded-lg border border-[#d5d2c8] bg-white px-4 py-2 text-sm font-medium hover:bg-[#f0efe8]"
        >
          Open Fullscreen MapLibre Canvas
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[#e2e0d8] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#e2e0d8] bg-[#f6f5f0] text-xs uppercase text-[#52615a]">
            <tr>
              <th className="px-4 py-3">Tree ID</th>
              <th className="px-4 py-3">Species</th>
              <th className="px-4 py-3">Ward / Locality</th>
              <th className="px-4 py-3">Coordinates</th>
              <th className="px-4 py-3">Provenance</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e0d8]">
            {trees.map((t) => (
              <tr key={t.id} className="hover:bg-[#faf9f6]">
                <td className="px-4 py-3 font-mono text-xs">
                  {t.external_tree_id || t.id.slice(0, 8)}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium">{t.species_common || "Unknown"}</div>
                  <div className="text-xs italic text-[#52615a]">{t.species_scientific}</div>
                </td>
                <td className="px-4 py-3">
                  <div>{t.ward_name || "—"}</div>
                  <div className="text-xs text-[#52615a]">{t.locality}</div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  {t.latitude.toFixed(4)}, {t.longitude.toFixed(4)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      t.is_simulated
                        ? "bg-amber-100 text-amber-900"
                        : "bg-emerald-100 text-emerald-900"
                    }`}
                  >
                    {t.provenance_type}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/trees/${t.id}`}
                    className="font-medium text-[#2e6f40] hover:underline"
                  >
                    View Profile →
                  </Link>
                </td>
              </tr>
            ))}
            {trees.length === 0 && !error && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-[#52615a]">
                  No trees found matching your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
