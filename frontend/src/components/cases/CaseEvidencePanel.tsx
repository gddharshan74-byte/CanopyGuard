"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CopyCheck, Lock, MapPin, TreePine } from "lucide-react";
import type { CaseDetail } from "@/types/cases";
import { formatUtcDate } from "@/components/dashboard/DashboardShared";

interface CaseEvidencePanelProps {
  detail: CaseDetail;
  canCoordinate: boolean;
  onAddNote: (content: string) => Promise<void>;
  onRequestInfo: (message: string) => Promise<void>;
  onLinkTree: (treeId: string) => Promise<void>;
  onDuplicateAction: (targetId: string, action: "mark_related" | "confirm_duplicate") => Promise<void>;
}

export function CaseEvidencePanel({
  detail,
  canCoordinate,
  onAddNote,
  onRequestInfo,
  onLinkTree,
  onDuplicateAction,
}: CaseEvidencePanelProps) {
  const [noteText, setNoteText] = useState("");
  const [infoText, setInfoText] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setBusy(true);
    try {
      await onAddNote(noteText);
      setNoteText("");
    } finally {
      setBusy(false);
    }
  }

  async function submitInfoRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!infoText.trim()) return;
    setBusy(true);
    try {
      await onRequestInfo(infoText);
      setInfoText("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Citizen Evidence vs Verified Findings */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#2e6f40]">
              Citizen Submission (Unverified Input)
            </p>
            <h2 className="text-lg font-semibold text-[#0e2219]">
              Reported Description &amp; Evidence
            </h2>
          </div>
          <span className="font-mono text-xs text-[#55645c]">
            {detail.latitude.toFixed(5)}, {detail.longitude.toFixed(5)} · {detail.ward_name || "Bengaluru"}
          </span>
        </div>

        <p className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-4 text-sm text-[#1d2924] leading-relaxed">
          {detail.description}
        </p>

        {detail.evidence_urls.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {detail.evidence_urls.map((url, idx) => (
              <a
                key={idx}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="block overflow-hidden rounded-xl border border-[#dce3dc] bg-[#f6f7f2]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Citizen evidence ${idx + 1}`} loading="lazy" className="h-36 w-full object-cover" />
              </a>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#55645c]">No photographic attachments submitted with this report.</p>
        )}
      </section>

      {/* Matched Tree or Nearby Candidate Matching */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <TreePine className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#0e2219]">
            Tree &amp; Geographical Linkage
          </h2>
        </div>

        {detail.tree_id ? (
          <div className="rounded-xl border border-[#2e6f40]/30 bg-[#f6f7f2] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-mono font-semibold text-[#0e2219]">
                {detail.external_tree_id || detail.tree_id.slice(0, 8)}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#1d2924]">
                {detail.tree_species_common || "Urban Tree"}{" "}
                {detail.tree_species_scientific ? (
                  <span className="italic font-normal text-[#55645c]">
                    ({detail.tree_species_scientific})
                  </span>
                ) : null}
              </p>
              <p className="text-[#55645c]">Ward: {detail.tree_ward || detail.ward_name || "Bengaluru"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/trees/${detail.tree_id}`}
                className="rounded-lg bg-[#0e2219] px-3 py-2 font-semibold text-white hover:bg-[#174b39]"
              >
                Open Tree Profile
              </Link>
              <Link
                href={`/explore?treeId=${encodeURIComponent(detail.tree_id)}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dce3dc] bg-white px-3 py-2 font-semibold text-[#174b39]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                View on GIS Map
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[#55645c]">
              This report is not yet linked to a canonical tree record. Confirm a match from nearby
              trees within 150 m (auto-linking is disabled to prevent false matches):
            </p>
            {detail.nearby_trees.length === 0 ? (
              <p className="text-xs text-[#55645c] italic">No inventoried trees found within 150 m.</p>
            ) : (
              <ul className="space-y-2">
                {detail.nearby_trees.map((nt) => (
                  <li
                    key={nt.tree_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce3dc] bg-[#f6f7f2] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#0e2219]">
                        {nt.external_tree_id || nt.tree_id.slice(0, 8)}
                      </span>{" "}
                      · {nt.species_common || "Urban Tree"} ({nt.distance_m} m away)
                    </div>
                    <button
                      type="button"
                      onClick={() => onLinkTree(nt.tree_id)}
                      className="rounded-lg bg-[#2e6f40] px-3 py-1 font-semibold text-white hover:bg-[#174b39]"
                    >
                      Confirm Tree Match
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Duplicate Detection & Human Review */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CopyCheck className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#0e2219]">
            Possible Duplicate Review ({detail.duplicate_candidates.length})
          </h2>
        </div>

        {detail.duplicate_of_report_id && (
          <p className="rounded-lg border border-[#b7791f]/40 bg-[#b7791f]/10 px-3 py-2 text-xs text-[#8a5812]">
            Marked as confirmed duplicate of report ID {detail.duplicate_of_report_id}. Source
            submission remains retained.
          </p>
        )}

        {detail.duplicate_candidates.length === 0 ? (
          <p className="text-xs text-[#55645c]">
            No nearby/similar duplicate candidates detected within 120 m and 30 days.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {detail.duplicate_candidates.map((cand) => (
              <li
                key={cand.report_id}
                className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3.5 text-xs flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <Link
                    href={`/app/reports/${cand.report_id}`}
                    className="font-mono font-semibold text-[#0e2219] hover:underline"
                  >
                    {cand.reference_code}
                  </Link>{" "}
                  · {cand.category.replaceAll("_", " ")} · {cand.distance_m} m away (score{" "}
                  {cand.match_score})
                  <p className="mt-0.5 text-[11px] text-[#55645c]">{cand.reasons.join(" · ")}</p>
                </div>
                {canCoordinate && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onDuplicateAction(cand.report_id, "mark_related")}
                      className="rounded-lg border border-[#dce3dc] bg-white px-2.5 py-1 font-medium hover:bg-[#e7ece7]"
                    >
                      Mark Related
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateAction(cand.report_id, "confirm_duplicate")}
                      className="rounded-lg bg-[#b7791f] px-2.5 py-1 font-semibold text-white hover:opacity-90"
                    >
                      Confirm Duplicate
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Private Officer Notes & Request Information */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#55645c]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#0e2219]">
            Private Investigation Notes ({detail.notes.length})
          </h2>
        </div>
        <p className="text-xs text-[#55645c]">
          Internal notes are strictly restricted to authorised officers and never exposed on citizen
          tracking pages.
        </p>

        <form onSubmit={submitNote} className="flex gap-2">
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add private officer note..."
            className="flex-1 rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busy || !noteText.trim()}
            className="rounded-lg bg-[#2e6f40] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Save Note
          </button>
        </form>

        {canCoordinate && (
          <form onSubmit={submitInfoRequest} className="flex gap-2 pt-2 border-t border-[#dce3dc]">
            <input
              type="text"
              value={infoText}
              onChange={(e) => setInfoText(e.target.value)}
              placeholder="Request additional citizen/site information..."
              className="flex-1 rounded-lg border border-[#dce3dc] bg-[#f6f7f2] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={busy || infoText.trim().length < 5}
              className="rounded-lg border border-[#dce3dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d2924] disabled:opacity-50"
            >
              Request Info
            </button>
          </form>
        )}

        {detail.notes.length > 0 && (
          <ul className="space-y-2 pt-2">
            {detail.notes.map((n) => (
              <li key={n.id} className="rounded-xl border border-[#dce3dc] bg-[#f6f7f2] p-3 text-xs">
                <div className="flex justify-between text-[11px] text-[#55645c]">
                  <span>
                    <strong className="text-[#0e2219]">{n.author_name || "Officer"}</strong> ({n.note_type})
                  </span>
                  <span>{formatUtcDate(n.created_at)}</span>
                </div>
                <p className="mt-1 text-[#1d2924]">{n.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
