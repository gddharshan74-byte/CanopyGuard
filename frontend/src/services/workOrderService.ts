import { apiFetch } from "@/lib/api";

export interface WorkOrderDTO {
  id: string;
  tree_id: string;
  report_id: string | null;
  risk_assessment_id: string | null;
  title: string;
  action_type: string;
  instructions: string;
  status: string;
  completion_notes: string | null;
  verified_at: string | null;
  created_at: string;
}

export const workOrderService = {
  list: () => apiFetch<WorkOrderDTO[]>("/work-orders"),
  getById: (id: string) => apiFetch<WorkOrderDTO>(`/work-orders/${id}`),
};
