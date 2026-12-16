"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface WorkOrderDetail {
  id: string;
  title: string;
  action_type: string;
  instructions: string;
  status: string;
  completion_notes?: string;
  verified_at?: string;
}

function WorkOrderDetailContent() {
  const params = useParams<{ id: string }>();
  const [wo, setWo] = useState<WorkOrderDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!params?.id) return;
    try {
      const res = await apiFetch<WorkOrderDetail>(`/work-orders/${params.id}`);
      setWo(res);
      setNotes(res.completion_notes || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load work order");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.id]);

  async function handleVerify(approve: boolean) {
    if (!wo) return;
    try {
      await apiFetch(`/work-orders/${wo.id}/verify`, {
        method: "POST",
        body: JSON.stringify({ completion_notes: notes, approve }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    }
  }

  return (
    <AppShell title={wo ? wo.title : "Work Order"} subtitle="Completion evidence & supervisor verification">
      {error && <div className="mb-4 text-sm text-red-700">{error}</div>}
      {wo && (
        <div className="rounded-2xl border border-[#e2e0d8] bg-white p-6 space-y-5 max-w-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#52615a]">{wo.id}</span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase text-[#2e6f40]">
              {wo.status}
            </span>
          </div>
          <p className="text-sm text-[#52615a]">{wo.instructions}</p>

          <div>
            <label className="block text-xs font-medium">Completion & Verification Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Confirm pruning/remediation completed cleanly with debris cleared..."
              className="mt-1 w-full rounded-lg border border-[#d5d2c8] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => handleVerify(true)}
              className="rounded-lg bg-[#2e6f40] px-4 py-2 text-sm font-semibold text-white hover:bg-[#245932]"
            >
              Approve & Verify Completion
            </button>
            <button
              type="button"
              onClick={() => handleVerify(false)}
              className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Reject / Rework
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function WorkOrderDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f6f5f0] p-8 text-sm">Loading work order...</div>}>
      <WorkOrderDetailContent />
    </Suspense>
  );
}
