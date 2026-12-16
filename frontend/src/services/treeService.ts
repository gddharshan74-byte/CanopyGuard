import { apiFetch } from "@/lib/api";
import type {
  TreeCompareResponse,
  TreeDetail,
  TreeEnvironmentContext,
  TreeExplorerQueryParams,
  TreeExplorerResponse,
  TreeGalleryResponse,
  TreeHistoryResponse,
  TreeInspectionsResponse,
  TreeReportsResponse,
  TreeWorkOrdersResponse,
} from "@/types/trees";

export interface TreeRecord {
  id: string;
  dataset_release_id: string;
  external_tree_id: string | null;
  species_scientific: string | null;
  species_common: string | null;
  ward_name: string | null;
  locality: string | null;
  road_or_park: string | null;
  latitude: number;
  longitude: number;
  height_m: number | null;
  girth_cm: number | null;
  canopy_diameter_m: number | null;
  health_status: string | null;
  provenance_type: string;
  is_simulated: boolean;
}

function toExplorerQuery(params: TreeExplorerQueryParams): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "" && v !== "all") {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const treeService = {
  list: (params?: { ward_name?: string; species?: string; include_simulated?: boolean; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.ward_name) qs.set("ward_name", params.ward_name);
    if (params?.species) qs.set("species", params.species);
    if (params?.include_simulated !== undefined) qs.set("include_simulated", String(params.include_simulated));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    const q = qs.toString();
    return apiFetch<TreeRecord[]>(`/trees${q ? `?${q}` : ""}`);
  },
  explore: (params: TreeExplorerQueryParams) =>
    apiFetch<TreeExplorerResponse>(`/trees/explorer${toExplorerQuery(params)}`),
  compare: (ids: string[]) =>
    apiFetch<TreeCompareResponse>(`/trees/compare?ids=${encodeURIComponent(ids.join(","))}`),
  getExportUrl: (params: TreeExplorerQueryParams) => {
    const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    return `${base}/trees/export${toExplorerQuery(params)}`;
  },
  getById: (treeId: string) => apiFetch<TreeDetail>(`/trees/${treeId}`),
  getHistory: (treeId: string) => apiFetch<TreeHistoryResponse>(`/trees/${treeId}/history`),
  getReports: (treeId: string) => apiFetch<TreeReportsResponse>(`/trees/${treeId}/reports`),
  getInspections: (treeId: string) => apiFetch<TreeInspectionsResponse>(`/trees/${treeId}/inspections`),
  getWorkOrders: (treeId: string) => apiFetch<TreeWorkOrdersResponse>(`/trees/${treeId}/work-orders`),
  getEnvironment: (treeId: string) => apiFetch<TreeEnvironmentContext>(`/trees/${treeId}/environment`),
  getGallery: (treeId: string) => apiFetch<TreeGalleryResponse>(`/trees/${treeId}/gallery`),
};
