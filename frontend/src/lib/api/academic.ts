import { apiClient } from "./client";
import { AcademicYear, Subject } from "@/types/academic";

export async function getAcademicYearsApi(): Promise<AcademicYear[]> {
  const response = await apiClient.get<AcademicYear[]>("/academic-years");
  return response.data;
}

export async function getSubjectsApi(params?: {
  academic_year_id?: string;
  department?: string;
}): Promise<Subject[]> {
  const response = await apiClient.get<Subject[]>("/subjects", { params });
  return response.data;
}

