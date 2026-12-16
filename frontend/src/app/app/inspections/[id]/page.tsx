"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { InspectionHeader } from "@/components/inspections/InspectionHeader";
import { TreeIdentityCard } from "@/components/inspections/TreeIdentityCard";
import { LocationCapture } from "@/components/inspections/LocationCapture";
import { TrunkAssessment } from "@/components/inspections/TrunkAssessment";
import { CrownAssessment } from "@/components/inspections/CrownAssessment";
import { RootAssessment } from "@/components/inspections/RootAssessment";
import { EnvironmentAssessment } from "@/components/inspections/EnvironmentAssessment";
import { TreeMeasurements } from "@/components/inspections/TreeMeasurements";
import { EvidenceCapture } from "@/components/inspections/EvidenceCapture";
import { InspectionNotes } from "@/components/inspections/InspectionNotes";
import { InspectionReview } from "@/components/inspections/InspectionReview";
import { SyncStatus } from "@/components/inspections/SyncStatus";
import {
  CardSkeleton,
  SectionErrorState,
  SectionRestrictedState,
  formatUtcDate,
} from "@/components/dashboard/DashboardShared";
import { useAuthSession } from "@/lib/auth";
import { clearOfflineDraft, loadOfflineDraft, saveOfflineDraft } from "@/lib/inspectionOffline";
import { evidenceService } from "@/services/evidenceService";
import { inspectionService } from "@/services/inspectionService";
import type {
  InspectionDetailRecord,
  InspectionDraftValues,
  InspectionEvidenceCategory,
} from "@/types/inspections";

function buildInitialDraft(record: InspectionDetailRecord): InspectionDraftValues {
  const local = loadOfflineDraft(record.id);
  const serverDraft = record.draft_data ?? {};

  if (record.record_type === "field_inspection") {
    return {
      trunk_condition: record.trunk_condition as InspectionDraftValues["trunk_condition"],
      root_zone_condition: record.root_zone_condition as InspectionDraftValues["root_zone_condition"],
      canopy_dieback_pct: record.canopy_dieback_pct ?? null,
      lean_angle_deg: record.lean_angle_deg ?? null,
      pest_or_disease_signs: Boolean(record.pest_or_disease_signs),
      target_occupancy: record.target_occupancy as InspectionDraftValues["target_occupancy"],
      inspection_notes: record.inspection_notes ?? "",
      declaration_confirmed: true,
    };
  }

  return {
    ...serverDraft,
    ...(local?.draft ?? {}),
  };
}

function makeFallbackKey(taskId: string): string {
  return `insp-${taskId.slice(0, 8)}-${Date.now()}`;
}

function InspectionWorkspaceBody({ record }: { record: InspectionDetailRecord }) {
  const queryClient = useQueryClient();
  const initialOffline = loadOfflineDraft(record.id);

  const [draft, setDraft] = useState<InspectionDraftValues>(() => buildInitialDraft(record));
  const [gpsLat, setGpsLat] = useState<number | null>(
    initialOffline?.gpsLatitude ?? record.gps_latitude ?? null
  );
  const [gpsLng, setGpsLng] = useState<number | null>(
    initialOffline?.gpsLongitude ?? record.gps_longitude ?? null
  );
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(
    initialOffline?.gpsAccuracyM ?? record.gps_accuracy_m ?? null
  );
  const [gpsDiscrepancyM, setGpsDiscrepancyM] = useState<number | null>(
    record.gps_discrepancy_m ?? null
  );
  const [gpsReason, setGpsReason] = useState<string>(
    initialOffline?.gpsDiscrepancyReason ?? record.gps_discrepancy_reason ?? ""
  );
  const [hasPendingOfflineSync, setHasPendingOfflineSync] = useState<boolean>(
    Boolean(initialOffline?.pendingSync)
  );
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(initialOffline?.updatedAt ?? null);
  const [idempotencyKey] = useState<string>(
    () => initialOffline?.idempotencyKey ?? makeFallbackKey(record.id)
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  const readOnly =
    record.record_type === "field_inspection" ||
    ["submitted", "awaiting_risk_assessment", "assessment_completed"].includes(record.status);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const historyQuery = useQuery({
    queryKey: ["inspection-history", record.id],
    queryFn: () => inspectionService.getHistory(record.id),
  });

  const acceptMutation = useMutation({
    mutationFn: () => inspectionService.acceptTask(record.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspection-detail", record.id] });
      queryClient.invalidateQueries({ queryKey: ["inspection-dashboard"] });
    },
  });

  const startMutation = useMutation({
    mutationFn: (coords?: { latitude?: number; longitude?: number; accuracyM?: number }) =>
      inspectionService.startTask(record.id, {
        latitude: coords?.latitude ?? gpsLat ?? undefined,
        longitude: coords?.longitude ?? gpsLng ?? undefined,
        accuracy_m: coords?.accuracyM ?? gpsAccuracy ?? undefined,
        discrepancy_reason: gpsReason || undefined,
      }),
    onSuccess: (res) => {
      setGpsDiscrepancyM(res.gps_discrepancy_m);
      queryClient.invalidateQueries({ queryKey: ["inspection-detail", record.id] });
      queryClient.invalidateQueries({ queryKey: ["inspection-dashboard"] });
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: () =>
      inspectionService.saveDraft(record.id, {
        tree_id: record.tree_id ?? null,
        gps_latitude: gpsLat,
        gps_longitude: gpsLng,
        gps_accuracy_m: gpsAccuracy,
        gps_discrepancy_reason: gpsReason || null,
        draft_data: draft as Record<string, unknown>,
      }),
    onSuccess: (res) => {
      setGpsDiscrepancyM(res.gps_discrepancy_m);
      setHasPendingOfflineSync(false);
      const saved = saveOfflineDraft(record.id, {
        gpsLatitude: gpsLat,
        gpsLongitude: gpsLng,
        gpsAccuracyM: gpsAccuracy,
        gpsDiscrepancyReason: gpsReason,
        treeId: record.tree_id,
        draft,
        pendingSync: false,
        idempotencyKey,
      });
      setLastSavedAt(saved.updatedAt);
    },
    onError: () => {
      saveOfflineDraft(record.id, {
        gpsLatitude: gpsLat,
        gpsLongitude: gpsLng,
        gpsAccuracyM: gpsAccuracy,
        gpsDiscrepancyReason: gpsReason,
        treeId: record.tree_id,
        draft,
        pendingSync: true,
        idempotencyKey,
      });
      setHasPendingOfflineSync(true);
    },
  });

  const evidenceUploadMutation = useMutation({
    mutationFn: (payload: {
      category: InspectionEvidenceCategory;
      data_url_or_ref: string;
      caption?: string;
    }) => evidenceService.uploadForTask(record.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspection-detail", record.id] });
    },
  });

  const evidenceRemoveMutation = useMutation({
    mutationFn: (evidenceId: string) => evidenceService.removeFromTask(record.id, evidenceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspection-detail", record.id] });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      // Flush latest GPS coordinates and discrepancy reason before final submit
      await inspectionService.saveDraft(record.id, {
        tree_id: record.tree_id ?? null,
        gps_latitude: gpsLat,
        gps_longitude: gpsLng,
        gps_accuracy_m: gpsAccuracy,
        gps_discrepancy_reason: gpsReason || null,
        draft_data: draft as Record<string, unknown>,
      });

      return inspectionService.submitTask(record.id, {
        idempotency_key: idempotencyKey,
        declaration_confirmed: Boolean(draft.declaration_confirmed),
        tree_id: record.tree_id,
        trunk_condition: draft.trunk_condition!,
        root_zone_condition: draft.root_zone_condition!,
        canopy_dieback_pct: Number(draft.canopy_dieback_pct ?? 0),
        lean_angle_deg: Number(draft.lean_angle_deg ?? 0),
        pest_or_disease_signs: Boolean(draft.pest_or_disease_signs),
        target_occupancy: draft.target_occupancy!,
        inspection_notes: (draft.inspection_notes ?? "").trim(),
        height_m: draft.height_m ?? null,
        girth_cm: draft.girth_cm ?? null,
        canopy_diameter_m: draft.canopy_diameter_m ?? null,
        draft_data: draft as Record<string, unknown>,
      });
    },
    onSuccess: () => {
      clearOfflineDraft(record.id);
      setHasPendingOfflineSync(false);
      queryClient.invalidateQueries({ queryKey: ["inspection-detail", record.id] });
      queryClient.invalidateQueries({ queryKey: ["inspection-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["inspection-history", record.id] });
    },
  });

  const updateDraft = useCallback(
    (patch: Partial<InspectionDraftValues>) => {
      setDraft((prev) => {
        const next = { ...prev, ...patch };
        const saved = saveOfflineDraft(record.id, {
          gpsLatitude: gpsLat,
          gpsLongitude: gpsLng,
          gpsAccuracyM: gpsAccuracy,
          gpsDiscrepancyReason: gpsReason,
          treeId: record.tree_id,
          draft: next,
          pendingSync: true,
          idempotencyKey,
        });
        setLastSavedAt(saved.updatedAt);
        setHasPendingOfflineSync(true);
        return next;
      });
    },
    [gpsAccuracy, gpsLat, gpsLng, gpsReason, idempotencyKey, record.id, record.tree_id]
  );

  const handleCaptureGps = (coords: { latitude: number; longitude: number; accuracyM?: number }) => {
    setGpsLat(coords.latitude);
    setGpsLng(coords.longitude);
    if (coords.accuracyM != null) setGpsAccuracy(coords.accuracyM);
    saveOfflineDraft(record.id, {
      gpsLatitude: coords.latitude,
      gpsLongitude: coords.longitude,
      gpsAccuracyM: coords.accuracyM ?? null,
      gpsDiscrepancyReason: gpsReason,
      treeId: record.tree_id,
      draft,
      pendingSync: true,
      idempotencyKey,
    });
    if (isOnline && record.record_type === "inspection_task" && !readOnly) {
      startMutation.mutate(coords);
    }
  };

  const thresholdM = record.gps_discrepancy_threshold_m ?? 50;
  const discrepancyNeedsReason =
    gpsDiscrepancyM != null && gpsDiscrepancyM > thresholdM && !gpsReason.trim();

  return (
    <div className="space-y-5 pb-12">
      <InspectionHeader
        record={record}
        isAccepting={acceptMutation.isPending}
        isStarting={startMutation.isPending}
        onAccept={() => acceptMutation.mutate()}
        onStartInspection={() => startMutation.mutate(undefined)}
      />

      {!readOnly && record.record_type === "inspection_task" && (
        <SyncStatus
          isOnline={isOnline}
          hasPendingOfflineSync={hasPendingOfflineSync}
          lastSavedAt={lastSavedAt}
          isSavingDraft={saveDraftMutation.isPending}
          onSyncNow={() => saveDraftMutation.mutate()}
        />
      )}

      <TreeIdentityCard tree={record.tree} draft={draft} readOnly={readOnly} onChange={updateDraft} />

      <LocationCapture
        treeLatitude={record.tree?.latitude}
        treeLongitude={record.tree?.longitude}
        gpsLatitude={gpsLat}
        gpsLongitude={gpsLng}
        gpsAccuracyM={gpsAccuracy}
        gpsDiscrepancyM={gpsDiscrepancyM}
        gpsDiscrepancyReason={gpsReason}
        thresholdM={thresholdM}
        readOnly={readOnly}
        onCaptureGps={handleCaptureGps}
        onDiscrepancyReasonChange={(reason) => {
          setGpsReason(reason);
          setHasPendingOfflineSync(true);
        }}
      />

      <TrunkAssessment draft={draft} readOnly={readOnly} onChange={updateDraft} />
      <CrownAssessment draft={draft} readOnly={readOnly} onChange={updateDraft} />
      <RootAssessment draft={draft} readOnly={readOnly} onChange={updateDraft} />
      <EnvironmentAssessment draft={draft} readOnly={readOnly} onChange={updateDraft} />
      <TreeMeasurements draft={draft} readOnly={readOnly} onChange={updateDraft} />

      {record.record_type === "inspection_task" && (
        <EvidenceCapture
          evidenceItems={record.evidence_items ?? []}
          readOnly={readOnly}
          isUploading={evidenceUploadMutation.isPending}
          onUploadEvidence={async (payload) => {
            await evidenceUploadMutation.mutateAsync(payload);
          }}
          onRemoveEvidence={(evId) => evidenceRemoveMutation.mutate(evId)}
        />
      )}

      <InspectionNotes draft={draft} readOnly={readOnly} onChange={updateDraft} />

      <InspectionReview
        draft={draft}
        hasTreeId={Boolean(record.tree_id)}
        discrepancyNeedsReason={discrepancyNeedsReason}
        readOnly={readOnly}
        isSubmitting={submitMutation.isPending}
        submitError={submitMutation.error ? submitMutation.error.message : null}
        submittedFieldInspectionId={record.field_inspection_id}
        onDeclarationChange={(confirmed) => updateDraft({ declaration_confirmed: confirmed })}
        onSaveDraft={() => saveDraftMutation.mutate()}
        onSubmit={() => submitMutation.mutate()}
      />

      {/* Inspection Audit Log */}
      <section className="rounded-2xl border border-[#dce3dc] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#2e6f40]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#0e2219]">Inspection Activity & Audit Log</h2>
        </div>
        {historyQuery.isLoading ? (
          <CardSkeleton heightClass="h-16" />
        ) : (historyQuery.data ?? []).length === 0 ? (
          <p className="text-xs text-[#6b7b72]">No inspection audit entries recorded yet.</p>
        ) : (
          <ul className="divide-y divide-[#edf1ec] text-xs">
            {(historyQuery.data ?? []).map((evt) => (
              <li key={evt.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium capitalize text-[#0e2219]">
                  {evt.action.replaceAll("_", " ")}
                </span>
                <span className="text-[#6b7b72] tabular-nums">{formatUtcDate(evt.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function InspectionDetailContent() {
  const params = useParams();
  const id = String(params?.id ?? "");
  const { token, userRole } = useAuthSession();

  const normalizedRole = (userRole ?? "").toLowerCase();
  const isAuthorised =
    !token || ["inspector", "coordinator", "admin"].includes(normalizedRole);

  const detailQuery = useQuery({
    queryKey: ["inspection-detail", id],
    queryFn: () => inspectionService.getById(id),
    enabled: Boolean(id && token && isAuthorised),
  });

  return (
    <AppShell
      breadcrumbs={[
        { label: "CanopyGuard", href: "/app/overview" },
        { label: "Field Inspections", href: "/app/inspections" },
        { label: detailQuery.data?.task_reference ?? "Workspace" },
      ]}
    >
      {!token ? (
        <section className="rounded-2xl border border-[#dce3dc] bg-white p-6 text-center space-y-3">
          <ShieldAlert className="mx-auto h-8 w-8 text-[#2e6f40]" aria-hidden="true" />
          <h1 className="text-lg font-semibold text-[#0e2219]">Sign in Required</h1>
          <p className="text-sm text-[#55645c]">
            Field inspection records are accessible only to authorised inspectors, coordinators, and
            administrators.
          </p>
          <Link
            href="/login"
            className="inline-flex rounded-lg bg-[#143d2c] px-4 py-2 text-xs font-semibold text-white"
          >
            Sign in
          </Link>
        </section>
      ) : !isAuthorised ? (
        <SectionRestrictedState reason="This field inspection workspace requires Inspector, Coordinator, or Administrator privileges." />
      ) : detailQuery.isLoading ? (
        <div className="space-y-4">
          <CardSkeleton heightClass="h-36" />
          <CardSkeleton heightClass="h-44" />
        </div>
      ) : detailQuery.error || !detailQuery.data ? (
        <SectionErrorState
          message={detailQuery.error?.message || "Inspection workspace could not be loaded."}
          onRetry={() => detailQuery.refetch()}
        />
      ) : (
        <InspectionWorkspaceBody
          key={`${detailQuery.data.id}-${detailQuery.data.status}-${detailQuery.data.submitted_at ?? "open"}`}
          record={detailQuery.data}
        />
      )}
    </AppShell>
  );
}

export default function InspectionDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-6 space-y-4">
          <CardSkeleton heightClass="h-36" />
          <CardSkeleton heightClass="h-44" />
        </div>
      }
    >
      <InspectionDetailContent />
    </Suspense>
  );
}
