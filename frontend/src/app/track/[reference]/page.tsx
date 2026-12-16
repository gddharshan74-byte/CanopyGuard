"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { apiFetch } from "@/lib/api";

interface TrackedReport {
  id: string;
  reference_code: string;
  tree_id?: string | null;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  ward_name?: string;
  status: string;
  priority: string;
  created_at: string;
}

const STAGES = [
  "submitted",
  "triaged",
  "inspected",
  "work_order_created",
  "verified",
];

function TrackReferenceContent() {
  const params = useParams<{ reference: string }>();
  const reference = params?.reference || "";
  const [report, setReport] = useState<TrackedReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) return;
    apiFetch<TrackedReport>(`/track/${encodeURIComponent(reference)}`)
      .then(setReport)
      .catch((err) => setError(err instanceof Error ? err.message : "Report not found"));
  }, [reference]);

  const currentIdx = report ? Math.max(0, STAGES.indexOf(report.status)) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f5f0] text-[#141c18]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 pt-28 pb-16 sm:px-6">
        <Link href="/track" className="text-xs font-medium text-[#2e6f40] hover:underline">
          ← Look up another reference
        </Link>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-white p-8">
            <h1 className="text-xl font-semibold text-red-900">Reference Not Found</h1>
            <p className="mt-2 text-sm text-[#52615a]">{error}</p>
          </div>
        )}

        {report && (
          <div className="mt-6 rounded-2xl border border-[#e2e0d8] bg-white p-7 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6f40]">
                  Case Reference
                </p>
                <h1 className="mt-1 font-mono text-2xl font-semibold">
                  {report.reference_code}
                </h1>
              </div>
              <span className="rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-semibold uppercase text-[#2e6f40]">
                {report.status.replaceAll("_", " ")}
              </span>
            </div>

            <div className="mt-8 grid grid-cols-5 gap-2">
              {STAGES.map((stage, idx) => (
                <div key={stage} className="text-center">
                  <div
                    className={`h-2 rounded-full ${
                      idx <= currentIdx ? "bg-[#2e6f40]" : "bg-[#e2e0d8]"
                    }`}
                  />
                  <p className="mt-2 text-[11px] font-medium capitalize text-[#52615a]">
                    {stage.replaceAll("_", " ")}
                  </p>
                </div>
              ))}
            </div>

            <dl className="mt-8 grid gap-4 border-t border-[#e2e0d8] pt-6 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-[#52615a]">Category</dt>
                <dd className="mt-0.5 font-medium capitalize">
                  {report.category.replaceAll("_", " ")}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52615a]">Ward / Priority</dt>
                <dd className="mt-0.5 font-medium">
                  {report.ward_name || "Bengaluru"} · {report.priority}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#52615a]">Citizen Observation</dt>
                <dd className="mt-1 text-[#141c18]">{report.description}</dd>
              </div>
              {report.tree_id && (
                <div className="sm:col-span-2 pt-2 border-t border-[#e2e0d8]">
                  <Link
                    href={`/trees/${report.tree_id}`}
                    className="text-xs font-semibold text-[#2e6f40] hover:underline"
                  >
                    Open Matched Tree Profile →
                  </Link>
                </div>
              )}
            </dl>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function TrackReferencePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f6f5f0] p-8 text-sm">Loading report status...</div>}>
      <TrackReferenceContent />
    </Suspense>
  );
}
