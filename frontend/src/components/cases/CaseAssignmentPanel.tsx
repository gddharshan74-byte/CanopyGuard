"use client";

import React, { useId, useState } from "react";
import type { InspectorOption } from "@/types/cases";

interface CaseAssignmentPanelProps {
  inspectors: InspectorOption[];
  defaultJurisdiction?: string | null;
  onAssign: (payload: {
    inspector_id: string;
    inspection_type: string;
    due_at?: string | null;
    jurisdiction?: string;
    instructions?: string;
  }) => Promise<void>;
}

export function CaseAssignmentPanel({
  inspectors,
  defaultJurisdiction,
  onAssign,
}: CaseAssignmentPanelProps) {
  const [inspectorId, setInspectorId] = useState(inspectors[0]?.id || "");
  const [inspectionType, setInspectionType] = useState("field_arboricultural");
  const [dueDate, setDueDate] = useState("");
  const [jurisdiction, setJurisdiction] = useState(defaultJurisdiction || "");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const inspSelectId = useId();
  const typeId = useId();
  const dueId = useId();
  const jurId = useId();
  const instrId = useId();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetInspector = inspectorId || inspectors[0]?.id;
    if (!targetInspector) return;
    setSubmitting(true);
    try {
      await onAssign({
        inspector_id: targetInspector,
        inspection_type: inspectionType,
        due_at: dueDate ? new Date(dueDate).toISOString() : null,
        jurisdiction: jurisdiction || undefined,
        instructions: instructions || undefined,
      });
      setInstructions("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4"
    >
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
          Page 5 → Page 6 Dispatch
        </p>
        <h2 className="text-base font-semibold text-[#0e2219]">
          Assign Field Inspection
        </h2>
      </div>

      <div>
        <label htmlFor={inspSelectId} className="block text-xs font-medium mb-1">
          Inspector
        </label>
        <select
          id={inspSelectId}
          value={inspectorId || inspectors[0]?.id || ""}
          onChange={(e) => setInspectorId(e.target.value)}
          required
          className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
        >
          {inspectors.map((i) => (
            <option key={i.id} value={i.id}>
              {i.full_name} ({i.role}){i.ward_scope ? ` · ${i.ward_scope}` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={typeId} className="block text-xs font-medium mb-1">
            Inspection Type
          </label>
          <select
            id={typeId}
            value={inspectionType}
            onChange={(e) => setInspectionType(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
          >
            <option value="field_arboricultural">Field Arboricultural</option>
            <option value="structural_hazard">Structural Hazard</option>
            <option value="root_zone_audit">Root-Zone Audit</option>
            <option value="post_storm_check">Post-Storm Safety Check</option>
          </select>
        </div>

        <div>
          <label htmlFor={dueId} className="block text-xs font-medium mb-1">
            Target Due Date
          </label>
          <input
            id={dueId}
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div>
        <label htmlFor={jurId} className="block text-xs font-medium mb-1">
          Geographical Jurisdiction
        </label>
        <input
          id={jurId}
          type="text"
          value={jurisdiction}
          onChange={(e) => setJurisdiction(e.target.value)}
          placeholder="Ward / Division"
          className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
        />
      </div>

      <div>
        <label htmlFor={instrId} className="block text-xs font-medium mb-1">
          Assignment Instructions
        </label>
        <textarea
          id={instrId}
          rows={2}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Specific structural or site checks required..."
          className="w-full rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
        />
      </div>

      <button
        type="submit"
        disabled={submitting || inspectors.length === 0}
        className="w-full rounded-lg bg-[#0e2219] px-4 py-2 text-xs font-semibold text-white hover:bg-[#174b39] disabled:opacity-50"
      >
        {submitting ? "Assigning..." : "Create & Assign Inspection Task"}
      </button>
    </form>
  );
}
