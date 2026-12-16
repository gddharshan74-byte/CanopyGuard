import { apiFetch } from "@/lib/api";
import type { InspectionEvidenceCategory, InspectionEvidenceItem } from "@/types/inspections";

/**
 * Compresses an image file client-side into a lightweight JPEG data URL
 * suitable for staged field inspection evidence uploads over variable cellular links.
 */
export async function compressEvidenceImage(file: File, maxDimension = 1280, quality = 0.78): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files are supported as field photograph evidence");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image file"));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context unavailable for image compression");
    }
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const evidenceService = {
  uploadForTask: (
    taskId: string,
    payload: {
      category: InspectionEvidenceCategory;
      data_url_or_ref: string;
      caption?: string;
    }
  ) =>
    apiFetch<InspectionEvidenceItem>(`/inspections/${taskId}/evidence`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  removeFromTask: (taskId: string, evidenceId: string) =>
    apiFetch<{ removed: string; remaining: number }>(`/inspections/${taskId}/evidence/${evidenceId}`, {
      method: "DELETE",
    }),
};
