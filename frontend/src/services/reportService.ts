import { apiFetch } from "@/lib/api";

export interface CitizenReportDTO {
  id: string;
  reference_code: string;
  tree_id: string | null;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  ward_name: string | null;
  status: string;
  priority: string;
  is_simulated: boolean;
  created_at: string;
}

export const reportService = {
  list: (statusFilter?: string) =>
    apiFetch<CitizenReportDTO[]>(
      `/reports${statusFilter ? `?status_filter=${encodeURIComponent(statusFilter)}` : ""}`
    ),
  trackByReference: (referenceCode: string) =>
    apiFetch<CitizenReportDTO>(`/track/${encodeURIComponent(referenceCode)}`),
};
