"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface AuditEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details?: Record<string, unknown>;
  created_at: string;
}

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AuditEntry[]>("/audit")
      .then(setLogs)
      .catch((err) => setError(err instanceof Error ? err.message : "Coordinator/Admin access required"));
  }, []);

  return (
    <AppShell title="System Audit Trail" subtitle="Immutable log of reports, triage, inspections, and dataset ingestions">
      {error && <div className="mb-4 text-sm text-amber-900">{error}</div>}
      <div className="space-y-3">
        {logs.map((l) => (
          <div key={l.id} className="rounded-xl border border-[#e2e0d8] bg-white p-4 flex flex-wrap justify-between gap-2 text-xs">
            <div>
              <span className="font-mono font-semibold text-[#2e6f40]">{l.action}</span>
              <span className="ml-2 text-[#52615a]">{l.entity_type} · {l.entity_id}</span>
            </div>
            <span className="font-mono text-[#52615a]">{new Date(l.created_at).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
