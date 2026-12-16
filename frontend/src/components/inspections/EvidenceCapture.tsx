"use client";

import React, { useState } from "react";
import { Camera, Trash2, Upload } from "lucide-react";
import type { InspectionEvidenceCategory, InspectionEvidenceItem } from "@/types/inspections";
import { compressEvidenceImage } from "@/services/evidenceService";

interface EvidenceCaptureProps {
  evidenceItems: InspectionEvidenceItem[];
  readOnly: boolean;
  isUploading: boolean;
  onUploadEvidence: (payload: {
    category: InspectionEvidenceCategory;
    data_url_or_ref: string;
    caption?: string;
  }) => Promise<void>;
  onRemoveEvidence: (evidenceId: string) => void;
}

const CATEGORIES: Array<{ value: InspectionEvidenceCategory; label: string }> = [
  { value: "overall", label: "Overall Tree Habit" },
  { value: "trunk", label: "Trunk / Fissure / Cavity" },
  { value: "crown", label: "Crown & Foliage" },
  { value: "root_zone", label: "Root Plate & Soil Pit" },
  { value: "defects", label: "Pest / Fungal Defect" },
  { value: "target", label: "Surrounding Target Area" },
  { value: "additional", label: "Additional Evidence" },
];

export function EvidenceCapture({
  evidenceItems,
  readOnly,
  isUploading,
  onUploadEvidence,
  onRemoveEvidence,
}: EvidenceCaptureProps) {
  const [category, setCategory] = useState<InspectionEvidenceCategory>("overall");
  const [caption, setCaption] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      setUploadError(null);
      const compressed = await compressEvidenceImage(file, 1280, 0.78);
      await onUploadEvidence({
        category,
        data_url_or_ref: compressed,
        caption: caption.trim() || undefined,
      });
      setCaption("");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to stage field photograph");
    }
  };

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0e2219]">6. Photographic Field Evidence</h2>
          <p className="text-xs text-[#55645c]">
            Stage timestamped photographs by structural category. Images are compressed prior to
            sync.
          </p>
        </div>
        <span className="font-mono text-xs text-[#55645c] tabular-nums">
          {evidenceItems.length} photo{evidenceItems.length === 1 ? "" : "s"} attached
        </span>
      </div>

      {!readOnly && (
        <div className="rounded-xl border border-[#e2e8e0] bg-[#f8faf7] p-4 grid gap-3 sm:grid-cols-3 items-end">
          <div>
            <label
              htmlFor="ev-category"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
            >
              Evidence Category
            </label>
            <select
              id="ev-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as InspectionEvidenceCategory)}
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white px-3 py-2 text-xs text-[#0e2219]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ev-caption"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#55645c]"
            >
              Field Caption (optional)
            </label>
            <input
              id="ev-caption"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="e.g., East side basal crack"
              className="mt-1 w-full rounded-lg border border-[#dce3dc] bg-white px-3 py-2 text-xs text-[#0e2219]"
            />
          </div>

          <div>
            <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1b5039] min-h-[38px]">
              {isUploading ? (
                <span>Compressing & Uploading...</span>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Capture / Upload Photo</span>
                  <Upload className="h-3 w-3 opacity-80" aria-hidden="true" />
                </>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                disabled={isUploading}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      )}

      {uploadError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {uploadError}
        </p>
      )}

      {evidenceItems.length === 0 ? (
        <p className="text-xs text-[#6b7b72] italic">
          No field inspection photographs recorded yet.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {evidenceItems.map((item) => (
            <figure
              key={item.id}
              className="rounded-xl border border-[#dce3dc] bg-[#fafcf9] overflow-hidden flex flex-col"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.caption || `${item.category} inspection photo`}
                loading="lazy"
                className="h-40 w-full object-cover bg-[#e8ede7]"
              />
              <figcaption className="p-3 flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="inline-block rounded bg-[#eaf3eb] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#143d2c]">
                    {item.category.replaceAll("_", " ")}
                  </span>
                  {item.caption && (
                    <p className="mt-1 font-medium text-[#0e2219] truncate">{item.caption}</p>
                  )}
                  <p className="mt-0.5 text-[11px] text-[#6b7b72]">
                    {new Date(item.captured_at).toLocaleString()} · {item.verification_status.replaceAll("_", " ")}
                  </p>
                </div>

                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => onRemoveEvidence(item.id)}
                    aria-label="Remove staged photo"
                    className="rounded p-1.5 text-[#7a3131] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
