"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  HealthDistributionResponse,
  SpeciesAnalyticsResponse,
  TreePopulationResponse,
} from "@/types/dashboard";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
} from "@/components/dashboard/DashboardShared";

interface TreePopulationChartsProps {
  speciesData?: SpeciesAnalyticsResponse;
  healthData?: HealthDistributionResponse;
  populationData?: TreePopulationResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  speciesLimit: number;
  onSpeciesLimitChange: (limit: number) => void;
}

const HEALTH_COLORS: Record<string, string> = {
  Good: "#2e6f40",
  Moderate: "#b7791f",
  Poor: "#b54747",
  Critical: "#8b2635",
  "Not recorded": "#9aa69f",
};

function ChartCard({
  title,
  description,
  source,
  observationDate,
  filterSlot,
  children,
}: {
  title: string;
  description: string;
  source: string;
  observationDate: string | null;
  filterSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-[#dce3dc] bg-white p-5 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#0e2219]">{title}</h3>
            <p className="mt-0.5 text-xs text-[#55645c]">{description}</p>
          </div>
          {filterSlot}
        </div>
        <div className="mt-4">{children}</div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#dce3dc]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#55645c]">
        <span>Source: {source}</span>
        <span className="font-mono tabular-nums">
          Obs. date: {observationDate || "Not recorded"}
        </span>
      </div>
    </article>
  );
}

export function TreePopulationCharts({
  speciesData,
  healthData,
  populationData,
  isLoading,
  error,
  onRetry,
  speciesLimit,
  onSpeciesLimitChange,
}: TreePopulationChartsProps) {
  const router = useRouter();
  const [showUnverifiedTaxa, setShowUnverifiedTaxa] = useState(true);

  if (error) {
    return (
      <SectionErrorState
        title="Unable to load tree population analytics"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !speciesData || !healthData || !populationData) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 6 }).map((_, idx) => (
          <CardSkeleton key={idx} heightClass="h-80" />
        ))}
      </div>
    );
  }

  const nativeBreakdown = populationData.native_distribution.breakdown.map((row) =>
    showUnverifiedTaxa ? row : { ...row, unverified: 0 }
  );

  return (
    <section aria-label="Tree population analytics" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            Population Intelligence
          </p>
          <h2 className="text-xl font-semibold text-[#0e2219]">
            Tree Population &amp; Ecological Composition
          </h2>
        </div>
        <p className="text-xs text-[#55645c]">
          All distributions computed server-side from current filtered database records.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Species horizontal bar chart */}
        <ChartCard
          title="Tree Count by Species"
          description="Measures dominant recorded species abundance across the selected locality."
          source={speciesData.metadata.source}
          observationDate={speciesData.metadata.observation_date}
          filterSlot={
            <label className="inline-flex items-center gap-1.5 text-xs text-[#55645c]">
              <span>Show</span>
              <select
                aria-label="Species chart limit"
                value={speciesLimit}
                onChange={(e) => onSpeciesLimitChange(Number(e.target.value))}
                className="rounded border border-[#dce3dc] bg-[#f6f7f2] px-2 py-1 text-xs text-[#1d2924]"
              >
                <option value={5}>Top 5</option>
                <option value={10}>Top 10</option>
                <option value={20}>Top 20</option>
              </select>
            </label>
          }
        >
          {speciesData.species.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={speciesData.species}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Tree count", position: "bottom", fontSize: 11, fill: "#55645c" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="species_name"
                    width={110}
                    tick={{ fontSize: 11, fill: "#1d2924" }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val ?? 0} trees`, "Count"]}
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#dce3dc",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="#2e6f40"
                    radius={[0, 4, 4, 0]}
                    className="cursor-pointer"
                    onClick={(entry) => {
                      const name = (entry as unknown as { species_name?: string })?.species_name;
                      if (name) {
                        router.push(`/trees?species=${encodeURIComponent(name)}`);
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <SectionEmptyState
              title="No species records found"
              description="Adjust locality or simulated-data filters to inspect species abundance."
            />
          )}
        </ChartCard>

        {/* 2. Recorded health distribution donut chart */}
        <ChartCard
          title="Recorded Health Distribution"
          description="Biological foliage/condition status from census or observation records (separate from structural hazard)."
          source={healthData.metadata.source}
          observationDate={healthData.metadata.observation_date}
        >
          {healthData.total_count > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 items-center">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={healthData.distribution}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={48}
                      outerRadius={82}
                      paddingAngle={2}
                      className="cursor-pointer"
                      onClick={(entry) => {
                        const status = (entry as unknown as { status?: string })?.status;
                        if (status) {
                          router.push(`/trees?health_status=${encodeURIComponent(status)}`);
                        }
                      }}
                    >
                      {healthData.distribution.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={HEALTH_COLORS[entry.status] || "#43835b"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [`${val ?? 0} trees`, String(name ?? "")]}
                      contentStyle={{
                        borderRadius: "8px",
                        borderColor: "#dce3dc",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {healthData.distribution.map((item) => (
                  <li key={item.status} className="flex items-center justify-between gap-2">
                    <Link
                      href={`/trees?health_status=${encodeURIComponent(item.status)}`}
                      className="inline-flex items-center gap-2 text-[#1d2924] hover:text-[#2e6f40] hover:underline"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: HEALTH_COLORS[item.status] || "#43835b" }}
                        aria-hidden="true"
                      />
                      {item.status}
                    </Link>
                    <span className="font-mono tabular-nums text-[#55645c]">
                      {item.count} ({item.percentage}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <SectionEmptyState
              title="No health records available"
              description="No trees match the current locality and provenance filters."
            />
          )}
        </ChartCard>

        {/* 3. Tree observations over time line chart */}
        <ChartCard
          title="Tree Observations Over Time"
          description="Monthly volume of tree registry imports and on-site arboricultural inspections."
          source={populationData.metadata.source}
          observationDate={populationData.metadata.observation_date}
        >
          {populationData.observations_over_time.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={populationData.observations_over_time}
                  margin={{ top: 8, right: 16, left: 0, bottom: 18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" />
                  <XAxis
                    dataKey="period"
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Month (YYYY-MM)", position: "bottom", fontSize: 11, fill: "#55645c" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Records", angle: -90, position: "insideLeft", fontSize: 11, fill: "#55645c" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#dce3dc",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    type="monotone"
                    dataKey="tree_records"
                    name="Registry records"
                    stroke="#2e6f40"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="field_inspections"
                    name="Field inspections"
                    stroke="#386b8a"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <SectionEmptyState
              title="No observation timeline entries"
              description="No tree records or inspections occurred within the selected date window."
            />
          )}
        </ChartCard>

        {/* 4. Crown-density distribution histogram */}
        <ChartCard
          title="Crown-Diameter Distribution"
          description="Histogram of measured canopy crown spread in metres (rendered only when field measurements exist)."
          source="CanopyGuard Tree Registry (canopy_diameter_m)"
          observationDate={populationData.metadata.observation_date}
        >
          {populationData.crown_measured_count > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={populationData.crown_density_distribution}
                  margin={{ top: 8, right: 16, left: 0, bottom: 18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" vertical={false} />
                  <XAxis
                    dataKey="bin_label"
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Crown diameter bin", position: "bottom", fontSize: 11, fill: "#55645c" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Trees", angle: -90, position: "insideLeft", fontSize: 11, fill: "#55645c" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#dce3dc",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" name="Measured trees" fill="#43835b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <SectionEmptyState
              title="No crown-diameter measurements recorded"
              description="Current active tree records do not include canopy_diameter_m measurements. Values are not estimated or fabricated."
            />
          )}
        </ChartCard>

        {/* 5. Geographic ward comparison */}
        <ChartCard
          title="Geographic Distribution by Ward"
          description="Compares official census records versus simulated demo seed across Bengaluru wards."
          source={populationData.metadata.source}
          observationDate={populationData.metadata.observation_date}
        >
          {populationData.ward_comparison.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={populationData.ward_comparison}
                  margin={{ top: 8, right: 16, left: 0, bottom: 18 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" vertical={false} />
                  <XAxis
                    dataKey="ward"
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Ward", position: "bottom", fontSize: 11, fill: "#55645c" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#55645c" }}
                    label={{ value: "Trees", angle: -90, position: "insideLeft", fontSize: 11, fill: "#55645c" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      borderColor: "#dce3dc",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar
                    dataKey="official_trees"
                    name="Official census"
                    stackId="a"
                    fill="#2e6f40"
                    className="cursor-pointer"
                    onClick={(entry) => {
                      const ward = (entry as unknown as { ward?: string })?.ward;
                      if (ward && ward !== "Unspecified") {
                        router.push(`/trees?ward_name=${encodeURIComponent(ward)}`);
                      }
                    }}
                  />
                  <Bar
                    dataKey="simulated_trees"
                    name="Simulated demo"
                    stackId="a"
                    fill="#b7791f"
                    radius={[4, 4, 0, 0]}
                    className="cursor-pointer"
                    onClick={(entry) => {
                      const ward = (entry as unknown as { ward?: string })?.ward;
                      if (ward && ward !== "Unspecified") {
                        router.push(`/trees?ward_name=${encodeURIComponent(ward)}`);
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <SectionEmptyState
              title="No ward distribution available"
              description="No georeferenced ward counts match the current filter."
            />
          )}
        </ChartCard>

        {/* 6. Native vs Non-native distribution */}
        <ChartCard
          title="Native vs Non-Native Distribution"
          description="Taxonomic origin share where species binomials are verified; unverified taxa are isolated."
          source="Bengaluru Urban Flora Reference"
          observationDate={populationData.metadata.observation_date}
          filterSlot={
            <label className="inline-flex items-center gap-1.5 text-xs text-[#55645c] cursor-pointer">
              <input
                type="checkbox"
                checked={showUnverifiedTaxa}
                onChange={(e) => setShowUnverifiedTaxa(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#2e6f40]"
              />
              Show unverified
            </label>
          }
        >
          {populationData.native_distribution.verified_taxonomy_count > 0 ||
          (showUnverifiedTaxa && populationData.native_distribution.unverified_count > 0) ? (
            <div className="space-y-3">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={nativeBreakdown}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 10, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7ece7" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#55645c" }} />
                    <YAxis type="category" dataKey="category" width={88} tick={{ fontSize: 11, fill: "#1d2924" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "8px",
                        borderColor: "#dce3dc",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="native" name="Native" stackId="origin" fill="#2e6f40" />
                    <Bar dataKey="non_native" name="Non-native" stackId="origin" fill="#386b8a" />
                    {showUnverifiedTaxa && (
                      <Bar dataKey="unverified" name="Unverified" stackId="origin" fill="#9aa69f" />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-[#f6f7f2] p-2">
                  <p className="text-[#55645c]">Native</p>
                  <p className="font-semibold tabular-nums text-[#2e6f40]">
                    {populationData.native_distribution.native_count}
                  </p>
                </div>
                <div className="rounded-lg bg-[#f6f7f2] p-2">
                  <p className="text-[#55645c]">Non-native</p>
                  <p className="font-semibold tabular-nums text-[#386b8a]">
                    {populationData.native_distribution.non_native_count}
                  </p>
                </div>
                <div className="rounded-lg bg-[#f6f7f2] p-2">
                  <p className="text-[#55645c]">Unverified</p>
                  <p className="font-semibold tabular-nums text-[#55645c]">
                    {populationData.native_distribution.unverified_count}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <SectionEmptyState
              title="No verified species taxonomy"
              description="Native vs non-native ratios require verified botanical names."
            />
          )}
        </ChartCard>
      </div>
    </section>
  );
}
