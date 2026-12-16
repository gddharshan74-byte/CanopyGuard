"use client";

import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface OverviewData {
  total_trees: number;
  official_trees: number;
  simulated_trees: number;
  total_reports: number;
  total_inspections: number;
  open_work_orders: number;
  ward_breakdown: Array<{ ward: string; trees: number }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<OverviewData>("/analytics/overview")
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Sign in required"));
  }, []);

  return (
    <AppShell
      title="Tree & Operational Analytics"
      subtitle="Live database counts separated by provenance."
    >
      {error && <div className="mb-4 text-sm text-amber-900">{error}</div>}
      {data && (
        <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6">
          <h2 className="text-base font-semibold">Ward Tree Distribution</h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ward_breakdown}>
                <XAxis dataKey="ward" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="trees" fill="#2e6f40" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </AppShell>
  );
}
