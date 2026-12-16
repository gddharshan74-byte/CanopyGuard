import { apiFetch } from "@/lib/api";
import type {
  CaseActivityItem,
  CaseAnalyticsOverview,
  CaseDetail,
  CaseNoteItem,
  CaseQueryParams,
  CaseQueueResponse,
  InspectorOption,
} from "@/types/cases";

function buildCaseQuery(params: CaseQueryParams): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "" && v !== "all" && v !== false) {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const caseService = {
  getOverview: (locality?: string, dateRange = "all") => {
    const qs = new URLSearchParams();
    if (locality && locality !== "all") qs.set("locality", locality);
    if (dateRange !== "all") qs.set("date_range", dateRange);
    const q = qs.toString();
    return apiFetch<CaseAnalyticsOverview>(`/cases/analytics/overview${q ? `?${q}` : ""}`);
  },
  listQueue: (params: CaseQueryParams) =>
    apiFetch<CaseQueueResponse>(`/cases${buildCaseQuery(params)}`),
  listInspectors: () => apiFetch<InspectorOption[]>("/cases/inspectors"),
  getDetail: (reportId: string) => apiFetch<CaseDetail>(`/reports/${reportId}`),
  getActivity: (reportId: string) => apiFetch<CaseActivityItem[]>(`/reports/${reportId}/activity`),
  updateStatus: (reportId: string, internalStatus: string, reason?: string) =>
    apiFetch<{ id: string; internal_status: string; public_status: string }>(
      `/reports/${reportId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ internal_status: internalStatus, reason: reason || null }),
      }
    ),
  addNote: (reportId: string, content: string) =>
    apiFetch<CaseNoteItem>(`/reports/${reportId}/notes`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  requestInfo: (reportId: string, message: string) =>
    apiFetch(`/reports/${reportId}/request-information`, {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
  linkTree: (reportId: string, treeId: string) =>
    apiFetch(`/reports/${reportId}/link-tree`, {
      method: "POST",
      body: JSON.stringify({ tree_id: treeId }),
    }),
  reviewDuplicate: (
    reportId: string,
    targetReportId: string,
    action: "mark_related" | "confirm_duplicate",
    reason?: string
  ) =>
    apiFetch(`/reports/${reportId}/duplicate`, {
      method: "POST",
      body: JSON.stringify({ target_report_id: targetReportId, action, reason }),
    }),
  assignInspection: (
    reportId: string,
    payload: {
      inspector_id: string;
      inspection_type: string;
      due_at?: string | null;
      jurisdiction?: string;
      instructions?: string;
    }
  ) =>
    apiFetch<{
      inspection_task_id: string;
      task_reference: string;
      report_id: string;
      tree_id: string | null;
      status: string;
    }>(`/reports/${reportId}/assign`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  recordDecision: (
    reportId: string,
    payload: {
      decision_outcome: string;
      approved_intervention?: string;
      reasoning: string;
      responsible_team?: string;
      create_work_order: boolean;
      work_order_title?: string;
      work_order_instructions?: string;
    }
  ) =>
    apiFetch<{ id: string; internal_status: string; public_status: string; work_order_id: string | null }>(
      `/reports/${reportId}/decision`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  getExportUrl: (tab = "all", locality = "all") => {
    const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    const qs = new URLSearchParams();
    if (tab !== "all") qs.set("tab", tab);
    if (locality !== "all") qs.set("locality", locality);
    const q = qs.toString();
    return `${base}/cases/export${q ? `?${q}` : ""}`;
  },
};
