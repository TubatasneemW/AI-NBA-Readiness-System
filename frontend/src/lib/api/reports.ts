import { apiClient } from "./client";

/**
 * Download formatted PDF readiness report.
 */
export async function downloadPdfReportApi(params: {
  department: string;
  academic_year_id?: string;
  criterion_code?: string;
}): Promise<Blob> {
  const response = await apiClient.get("/reports/pdf", {
    params,
    responseType: "blob",
  });
  return response.data;
}

/**
 * Download formatted Excel readiness workbook (.xlsx).
 */
export async function downloadExcelReportApi(params: {
  department: string;
  academic_year_id?: string;
}): Promise<Blob> {
  const response = await apiClient.get("/reports/excel", {
    params,
    responseType: "blob",
  });
  return response.data;
}

/**
 * Helper to trigger browser download of a received blob.
 */
export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.parentNode?.removeChild(link);
  window.URL.revokeObjectURL(url);
}

