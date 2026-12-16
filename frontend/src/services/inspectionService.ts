import { apiFetch } from "@/lib/api";
import type {
  InspectionDashboardResponse,
  InspectionDetailRecord,
  InspectionHistoryEvent,
  InspectionRiskReadiness,
  InspectionSubmitInput,
} from "@/types/inspections";

export interface FieldInspectionDTO {
  id: string;
  tree_id: string;
  report_id: string | null;
  trunk_condition: string;
  root_zone_condition: string;
  canopy_dieback_pct: number;
  lean_angle_deg: number;
  pest_or_disease_signs: boolean;
  target_occupancy: string;
  inspection_notes: string;
  inspected_at: string;
  risk_tier: string | null;
  composite_risk_score: number | null;
}

export interface InspectionDashboardParams {
  assigned_to_me?: boolean;
  locality?: string;
  status_filter?: string;
  date_range?: "all" | "7d" | "30d" | "90d";
  q?: string;
  sort_by?: "created_at" | "due_at" | "status" | "task_reference";
  sort_dir?: "asc" | "desc";
  page?: number;
  page_size?: number;
}

export const inspectionService = {
  // Legacy list preserved for backward compatibility
  list: () => apiFetch<FieldInspectionDTO[]>("/inspections"),

  getDashboard: (params: InspectionDashboardParams = {}) => {
    const qs = new URLSearchParams();
    if (params.assigned_to_me) qs.set("assigned_to_me", "true");
    if (params.locality) qs.set("locality", params.locality);
    if (params.status_filter) qs.set("status_filter", params.status_filter);
    if (params.date_range && params.date_range !== "all") qs.set("date_range", params.date_range);
    if (params.q) qs.set("q", params.q);
    if (params.sort_by) qs.set("sort_by", params.sort_by);
    if (params.sort_dir) qs.set("sort_dir", params.sort_dir);
    if (params.page) qs.set("page", String(params.page));
    if (params.page_size) qs.set("page_size", String(params.page_size));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<InspectionDashboardResponse>(`/inspections/dashboard${suffix}`);
  },

  getById: (id: string) => apiFetch<InspectionDetailRecord>(`/inspections/${id}`),

  acceptTask: (taskId: string) =>
    apiFetch<{ id: string; status: string; accepted_at: string }>(`/inspections/${taskId}/accept`, {
      method: "POST",
    }),

  startTask: (
    taskId: string,
    payload: {
      latitude?: number;
      longitude?: number;
      accuracy_m?: number;
      discrepancy_reason?: string;
    }
  ) =>
    apiFetch<{
      id: string;
      status: string;
      started_at: string;
      gps_discrepancy_m: number | null;
      discrepancy_warning: boolean;
    }>(`/inspections/${taskId}/start`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  saveDraft: (
    taskId: string,
    payload: {
      tree_id?: string | null;
      gps_latitude?: number | null;
      gps_longitude?: number | null;
      gps_accuracy_m?: number | null;
      gps_discrepancy_reason?: string | null;
      draft_data: Record<string, unknown>;
    }
  ) =>
    apiFetch<{
      id: string;
      status: string;
      gps_discrepancy_m: number | null;
      updated_at: string;
    }>(`/inspections/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  submitTask: (taskId: string, payload: InspectionSubmitInput) =>
    apiFetch<{
      idempotent_replay: boolean;
      task_id: string;
      field_inspection_id: string;
      status: string;
      handoff_url: string;
    }>(`/inspections/${taskId}/submit`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getRiskReadiness: (id: string) => apiFetch<InspectionRiskReadiness>(`/inspections/${id}/risk-readiness`),

  getHistory: (id: string) => apiFetch<InspectionHistoryEvent[]>(`/inspections/${id}/history`),

  createStandalone: (payload: {
    tree_id: string;
    report_id?: string;
    trunk_condition: string;
    root_zone_condition: string;
    canopy_dieback_pct: number;
    lean_angle_deg: number;
    pest_or_disease_signs: boolean;
    target_occupancy: string;
    inspection_notes: string;
  }) =>
    apiFetch<FieldInspectionDTO>("/inspections", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
