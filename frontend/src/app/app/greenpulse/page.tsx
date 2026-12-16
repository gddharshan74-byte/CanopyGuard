"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface Assessment {
  id: string;
  locality_name: string;
  indicators: {
    observed_tree_count: { value: number; official_count: number; simulated_count: number; provenance: string };
    observed_species_richness: { value: number };
    air_quality_context: { status: string };
    land_surface_temp: { status: string };
    planting_scenario_estimate: { eligible_corridor_ha: number; target_density_per_ha: number; estimated_sapling_slots: number };
  };
  data_gaps: string[];
  recommendations: string[];
  is_simulated: boolean;
}

export default function GreenPulseAppPage() {
  const [locality, setLocality] = useState("Shanthala Nagar");
  const [areaHa, setAreaHa] = useState("4.0");
  const [density, setDensity] = useState("25");
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    apiFetch<Assessment[]>("/greenpulse")
      .then(setAssessments)
      .catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAssess(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiFetch("/greenpulse/assess", {
        method: "POST",
        body: JSON.stringify({
          locality_name: locality,
          eligible_corridor_area_ha: parseFloat(areaHa),
          target_trees_per_ha: parseFloat(density),
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run GreenPulse assessment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell
      title="GreenPulse Locality Intelligence"
      subtitle="Transparent ecological indicator scorecards with explicit data-gap warnings."
    >
      {error && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}. <Link href="/login" className="font-semibold underline">Sign in</Link>
        </div>
      )}

      <form
        onSubmit={handleAssess}
        className="rounded-2xl border border-[#e2e0d8] bg-white p-6 grid gap-4 sm:grid-cols-4 items-end"
      >
        <div>
          <label className="block text-xs font-medium">Locality / Ward</label>
          <input
            type="text"
            required
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium">Eligible Corridor (ha)</label>
          <input
            type="number"
            step="0.5"
            min="0.1"
            value={areaHa}
            onChange={(e) => setAreaHa(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium">Target Density (trees/ha)</label>
          <input
            type="number"
            min="5"
            max="150"
            value={density}
            onChange={(e) => setDensity(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#2e6f40] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#245932]"
        >
          {loading ? "Evaluating..." : "Run Assessment"}
        </button>
      </form>

      <div className="mt-8 space-y-6">
        {assessments.map((a) => (
          <div key={a.id} className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">{a.locality_name}</h2>
              {a.is_simulated && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                  SIMULATED DEMO DATA
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3 text-sm">
              <div className="rounded-xl bg-[#f6f5f0] p-4">
                <p className="text-xs text-[#52615a]">Observed Trees</p>
                <p className="mt-1 text-2xl font-semibold">
                  {a.indicators.observed_tree_count.value}
                </p>
                <p className="text-xs text-[#52615a]">
                  Species richness: {a.indicators.observed_species_richness.value}
                </p>
              </div>
              <div className="rounded-xl bg-[#f6f5f0] p-4">
                <p className="text-xs text-[#52615a]">Air Quality & Heat Layers</p>
                <p className="mt-1 text-xs text-[#141c18]">
                  {a.indicators.air_quality_context.status}
                </p>
                <p className="mt-1 text-xs text-[#52615a]">
                  {a.indicators.land_surface_temp.status}
                </p>
              </div>
              <div className="rounded-xl bg-[#f6f5f0] p-4">
                <p className="text-xs text-[#52615a]">Scenario Estimate</p>
                <p className="mt-1 text-2xl font-semibold">
                  {a.indicators.planting_scenario_estimate.estimated_sapling_slots} saplings
                </p>
                <p className="text-xs text-[#52615a]">
                  Across {a.indicators.planting_scenario_estimate.eligible_corridor_ha} ha
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <p className="font-semibold text-amber-950">Visible Data Gaps</p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-amber-900">
                  {a.data_gaps?.map((g, idx) => <li key={idx}>{g}</li>)}
                </ul>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <p className="font-semibold text-emerald-950">Recommended Interventions</p>
                <ul className="mt-2 list-disc pl-4 space-y-1 text-emerald-900">
                  {a.recommendations?.map((r, idx) => <li key={idx}>{r}</li>)}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
