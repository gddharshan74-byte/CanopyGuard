"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface WorkOrderItem {
  id: string;
  title: string;
  action_type: string;
  status: string;
  instructions: string;
  created_at: string;
}

export default function WorkOrdersListPage() {
  const [orders, setOrders] = useState<WorkOrderItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<WorkOrderItem[]>("/work-orders")
      .then(setOrders)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load work orders"));
  }, []);

  return (
    <AppShell
      title="Maintenance Work Orders"
      subtitle="Track field execution, completion evidence, and supervisor verification."
    >
      {error && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {error}. <Link href="/login" className="font-semibold underline">Sign in</Link>
        </div>
      )}

      <div className="space-y-4">
        {orders.map((w) => (
          <div
            key={w.id}
            className="rounded-2xl border border-[#e2e0d8] bg-white p-5 flex items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-[#141c18]">
                  {w.status}
                </span>
                <span className="text-xs text-[#52615a] capitalize">
                  {w.action_type.replaceAll("_", " ")}
                </span>
              </div>
              <h2 className="mt-2 font-semibold">{w.title}</h2>
              <p className="mt-1 text-sm text-[#52615a]">{w.instructions}</p>
            </div>
            <Link
              href={`/app/work-orders/${w.id}`}
              className="shrink-0 rounded-lg bg-[#2e6f40] px-4 py-2 text-xs font-semibold text-white"
            >
              Verify / Inspect →
            </Link>
          </div>
        ))}
        {orders.length === 0 && !error && (
          <div className="rounded-2xl border border-[#e2e0d8] bg-white p-8 text-center text-sm text-[#52615a]">
            No work orders yet. Create one from a risk assessment in{" "}
            <Link href="/app/inspections" className="text-[#2e6f40] underline">Field Inspections</Link>.
          </div>
        )}
      </div>
    </AppShell>
  );
}
