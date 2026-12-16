import { apiFetch } from "@/lib/api";
import type { TreeObservation, TreeObservationCreatePayload } from "@/types/trees";

export const observationService = {
  listByTree: (treeId: string) =>
    apiFetch<TreeObservation[]>(`/trees/${treeId}/observations`),
  createForTree: (treeId: string, payload: TreeObservationCreatePayload) =>
    apiFetch<TreeObservation>(`/trees/${treeId}/observations`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
