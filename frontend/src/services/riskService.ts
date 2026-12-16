import { apiFetch } from "@/lib/api";
import type {
  RiskAssessmentDetailResponse,
  RiskCalculateInput,
  RiskCalculationResult,
  RiskDashboardResponse,
} from "@/types/risk";

export interface RiskDashboardParams {
  locality?: string;
  tier?: string;
  review_status?: string;
  pending_only?: boolean;
  inspection_id?: string;
  tree_id?: string;
  report_id?: string;
  q?: string;
  sort_by?: "submitted_at" | "composite_risk_score" | "risk_tier" | "assessment_reference";
  sort_dir?: "asc" | "desc";
  page?: number;
  page_size?: number;
}

export const riskService = {
  getDashboard: (params: RiskDashboardParams = {}) => {
    const qs = new URLSearchParams();
    if (params.locality) qs.set("locality", params.locality);
    if (params.tier) qs.set("tier", params.tier);
    if (params.review_status) qs.set("review_status", params.review_status);
    if (params.pending_only) qs.set("pending_only", "true");
    if (params.inspection_id) qs.set("inspection_id", params.inspection_id);
    if (params.tree_id) qs.set("tree_id", params.tree_id);
    if (params.report_id) qs.set("report_id", params.report_id);
    if (params.q) qs.set("q", params.q);
    if (params.sort_by) qs.set("sort_by", params.sort_by);
    if (params.sort_dir) qs.set("sort_dir", params.sort_dir);
    if (params.page) qs.set("page", String(params.page));
    if (params.page_size) qs.set("page_size", String(params.page_size));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<RiskDashboardResponse>(`/risk-assessments${suffix}`);
  },

  getDetail: (assessmentOrInspectionId: string) =>
    apiFetch<RiskAssessmentDetailResponse>(`/risk-assessments/${assessmentOrInspectionId}`),

  createDraft: (inspectionId: string, methodologyVersion = "Bengaluru-Urban-Forest-Manual-v1") =>
    apiFetch<{ id: string; assessment_reference: string; status: string }>("/risk-assessments", {
      method: "POST",
      body: JSON.stringify({
        inspection_id: inspectionId,
        methodology_version: methodologyVersion,
      }),
    }),

  calculate: (assessmentOrInspectionId: string, payload: RiskCalculateInput) =>
    apiFetch<RiskCalculationResult>(`/risk-assessments/${assessmentOrInspectionId}/calculate`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  review: (
    assessmentId: string,
    payload: {
      decision: "approve" | "request_clarification" | "return_for_inspection";
      review_notes: string;
    }
  ) =>
    apiFetch<{ id: string; assessment_status: string; review_status: string; reviewed_at: string }>(
      `/risk-assessments/${assessmentId}/review`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),

  requestReinspection: (assessmentId: string, reason: string) =>
    apiFetch<{ id: string; assessment_status: string; review_status: string; reviewed_at: string }>(
      `/risk-assessments/${assessmentId}/request-reinspection`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      }
    ),

  createWorkOrder: (payload: {
    tree_id: string;
    report_id?: string | null;
    risk_assessment_id?: string | null;
    title: string;
    action_type: string;
    instructions: string;
  }) =>
    apiFetch<{ id: string }>("/work-orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
