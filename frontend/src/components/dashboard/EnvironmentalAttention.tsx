"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Sprout } from "lucide-react";
import type { EnvironmentalAttentionResponse } from "@/types/dashboard";
import {
  CardSkeleton,
  SectionEmptyState,
  SectionErrorState,
} from "@/components/dashboard/DashboardShared";

interface EnvironmentalAttentionProps {
  data?: EnvironmentalAttentionResponse;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function EnvironmentalAttention({
  data,
  isLoading,
  error,
  onRetry,
}: EnvironmentalAttentionProps) {
  if (error) {
    return (
      <SectionErrorState
        title="Unable to load environmental attention localities"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (isLoading || !data) {
    return <CardSkeleton heightClass="h-72" />;
  }

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
            GreenPulse Ecological Signals
          </p>
          <h2 className="text-xl font-semibold text-[#0e2219]">
            Localities Requiring Environmental Attention
          </h2>
          <p className="mt-1 text-xs text-[#55645c] max-w-3xl">{data.methodology_note}</p>
        </div>

        <Link
          href="/app/greenpulse"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-[#f6f7f2] hover:bg-[#174b39]"
        >
          <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
          Open GreenPulse
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {data.localities.length === 0 ? (
        <SectionEmptyState
          title="No localities evaluated yet"
          description="Ingest tree census records or run a GreenPulse assessment to populate locality indicator coverage."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.localities.map((loc) => (
            <article
              key={loc.locality}
              className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2]/65 p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#0e2219]">{loc.locality}</h3>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#55645c]">
                      Coverage: {loc.data_coverage}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                      loc.is_simulated
                        ? "bg-[#b7791f]/15 text-[#8a5812]"
                        : "bg-[#e7ece7] text-[#174b39]"
                    }`}
                  >
                    {loc.is_simulated ? "Demo Seed" : "Observed"}
                  </span>
                </div>

                <p className="mt-2.5 inline-block rounded-md border border-[#dce3dc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1d2924]">
                  {loc.classification}
                </p>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-white p-2.5 border border-[#dce3dc]/70">
                    <dt className="text-[11px] text-[#55645c]">Recorded Trees</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-[#0e2219]">
                      {loc.tree_count}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-[#dce3dc]/70">
                    <dt className="text-[11px] text-[#55645c]">Species Richness</dt>
                    <dd className="mt-0.5 font-semibold tabular-nums text-[#0e2219]">
                      {loc.distinct_species}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-[#dce3dc]/70">
                    <dt className="text-[11px] text-[#55645c]">Surface Heat (LST)</dt>
                    <dd className="mt-0.5 text-[11px] text-[#1d2924]">
                      {loc.lst_celsius !== null ? `${loc.lst_celsius} °C` : "Not connected"}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-[#dce3dc]/70">
                    <dt className="text-[11px] text-[#55645c]">Air &amp; Park Access</dt>
                    <dd className="mt-0.5 text-[11px] text-[#1d2924]">
                      {loc.air_quality_status.includes("Not") ? "Pending feed" : loc.air_quality_status}
                    </dd>
                  </div>
                </dl>

                {loc.data_gaps.length > 0 && (
                  <div className="mt-3 text-[11px] text-[#55645c]">
                    <p className="font-semibold text-[#1d2924]">Data coverage gaps:</p>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5">
                      {loc.data_gaps.slice(0, 3).map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#dce3dc] flex items-center justify-between text-[11px]">
                <span className="font-mono text-[#55645c]">
                  Obs: {loc.observation_date || "Not recorded"}
                </span>
                <Link
                  href={`/app/greenpulse?locality=${encodeURIComponent(loc.locality)}`}
                  className="font-semibold text-[#2e6f40] hover:underline"
                >
                  Run GreenPulse →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
