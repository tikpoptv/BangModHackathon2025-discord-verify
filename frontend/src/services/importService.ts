import { api } from './api';
import type { ApiResponse } from './api';

export interface ImportSummary {
  totalRows: number;
  schoolsCreated: number;
  teamsCreated: number;
  studentsCreated: number;
  errors: string[];
}

export interface ImportResponse {
  success: boolean;
  message: string;
  summary: ImportSummary;
}

export class ImportService {
  async importData(file: File): Promise<ApiResponse<ImportResponse>> {
    const formData = new FormData();
    formData.append('csvFile', file);

    return api.uploadFile<ImportResponse>('/import/data', formData);
  }
}

export const importService = new ImportService();
