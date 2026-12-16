"use client";

import React from "react";
import { Camera } from "lucide-react";
import type { TreeGalleryResponse } from "@/types/trees";
import { SectionEmptyState, formatUtcDate } from "@/components/dashboard/DashboardShared";

export function TreeGallery({ data }: { data?: TreeGalleryResponse }) {
  const items = data?.items ?? [];

  return (
    <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Camera className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-[#0e2219]">
          Verified Photograph &amp; Evidence Gallery ({items.length})
        </h2>
      </div>

      {items.length === 0 ? (
        <SectionEmptyState
          title="No confirmed photographs attached to this tree"
          description="Only photographs explicitly linked to this tree via official records, field inspections, work orders, or permitted citizen reports are displayed."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <figure
              key={`${item.url}-${idx}`}
              className="overflow-hidden rounded-xl border border-[#dce3dc] bg-[#f6f7f2]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={`${item.evidence_type} for tree`}
                loading="lazy"
                className="h-44 w-full object-cover bg-[#e7ece7]"
              />
              <figcaption className="p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#0e2219]">{item.evidence_type}</span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] uppercase text-[#174b39]">
                    {item.verification_status}
                  </span>
                </div>
                <p className="text-[11px] text-[#55645c]">
                  Role: {item.uploader_role} · {formatUtcDate(item.uploaded_at)}
                </p>
                {item.caption && <p className="text-[11px] text-[#1d2924]">{item.caption}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
