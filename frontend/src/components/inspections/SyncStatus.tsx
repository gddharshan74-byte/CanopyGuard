"use client";

import React from "react";
import { CloudOff, RefreshCw, Wifi } from "lucide-react";

interface SyncStatusProps {
  isOnline: boolean;
  hasPendingOfflineSync: boolean;
  lastSavedAt: string | null;
  isSavingDraft: boolean;
  onSyncNow: () => void;
}

export function SyncStatus({
  isOnline,
  hasPendingOfflineSync,
  lastSavedAt,
  isSavingDraft,
  onSyncNow,
}: SyncStatusProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
        !isOnline
          ? "border-amber-300 bg-amber-50 text-amber-900"
          : hasPendingOfflineSync
          ? "border-sky-200 bg-sky-50 text-sky-900"
          : "border-[#dce3dc] bg-[#f8faf7] text-[#3f4e46]"
      }`}
    >
      <div className="flex items-center gap-2">
        {isOnline ? (
          <Wifi className="h-3.5 w-3.5 text-[#2e6f40]" aria-hidden="true" />
        ) : (
          <CloudOff className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
        )}
        <span className="font-medium">
          {!isOnline
            ? "Offline field mode — observations are saved locally on this device."
            : hasPendingOfflineSync
            ? "Connection restored — pending local observations ready to sync."
            : isSavingDraft
            ? "Saving draft to CanopyGuard..."
            : "Connected — field observations sync to draft."}
        </span>
        {lastSavedAt && (
          <span className="text-[11px] opacity-80">
            Last saved {new Date(lastSavedAt).toLocaleTimeString()}
          </span>
        )}
      </div>

      {isOnline && (
        <button
          type="button"
          onClick={onSyncNow}
          disabled={isSavingDraft}
          className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-white px-2.5 py-1 text-[11px] font-semibold hover:bg-[#f1f6f1] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isSavingDraft ? "animate-spin" : ""}`} aria-hidden="true" />
          Sync Draft
        </button>
      )}
    </div>
  );
}
