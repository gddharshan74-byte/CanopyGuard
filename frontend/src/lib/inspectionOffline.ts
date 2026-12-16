import type { InspectionDraftValues } from "@/types/inspections";

export interface OfflineInspectionDraft {
  taskId: string;
  updatedAt: string;
  gpsLatitude?: number | null;
  gpsLongitude?: number | null;
  gpsAccuracyM?: number | null;
  gpsDiscrepancyReason?: string | null;
  treeId?: string | null;
  draft: InspectionDraftValues;
  pendingSync: boolean;
  idempotencyKey: string;
}

const DRAFT_PREFIX = "cg_insp_draft_v1_";

function makeIdempotencyKey(taskId: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `insp-${taskId.slice(0, 8)}-${Date.now()}-${rand}`;
}

export function loadOfflineDraft(taskId: string): OfflineInspectionDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${DRAFT_PREFIX}${taskId}`);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineInspectionDraft;
  } catch {
    return null;
  }
}

export function saveOfflineDraft(
  taskId: string,
  payload: Omit<OfflineInspectionDraft, "taskId" | "updatedAt" | "idempotencyKey"> & {
    idempotencyKey?: string;
  }
): OfflineInspectionDraft {
  const existing = loadOfflineDraft(taskId);
  const next: OfflineInspectionDraft = {
    taskId,
    updatedAt: new Date().toISOString(),
    gpsLatitude: payload.gpsLatitude ?? existing?.gpsLatitude ?? null,
    gpsLongitude: payload.gpsLongitude ?? existing?.gpsLongitude ?? null,
    gpsAccuracyM: payload.gpsAccuracyM ?? existing?.gpsAccuracyM ?? null,
    gpsDiscrepancyReason: payload.gpsDiscrepancyReason ?? existing?.gpsDiscrepancyReason ?? null,
    treeId: payload.treeId ?? existing?.treeId ?? null,
    draft: payload.draft,
    pendingSync: payload.pendingSync,
    idempotencyKey: payload.idempotencyKey || existing?.idempotencyKey || makeIdempotencyKey(taskId),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`${DRAFT_PREFIX}${taskId}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota warnings cleanly
    }
  }
  return next;
}

export function clearOfflineDraft(taskId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${DRAFT_PREFIX}${taskId}`);
  } catch {
    // ignore
  }
}
