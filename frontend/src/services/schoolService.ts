import { api } from './api';
import type { ApiResponse } from './api';

export interface School {
  id: number;
  name: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface SchoolWithTeams extends School {
  team_count: number;
}

export interface SchoolListResponse {
  schools: School[];
}

export interface SchoolWithTeamsListResponse {
  schools: SchoolWithTeams[];
}

export class SchoolService {
  async getAllSchools(): Promise<ApiResponse<School[]>> {
    return api.get<School[]>('/schools');
  }

  async getSchoolById(id: number): Promise<ApiResponse<School>> {
    return api.get<School>(`/schools/${id}`);
  }

  async getSchoolsWithTeams(): Promise<ApiResponse<SchoolWithTeams[]>> {
    return api.get<SchoolWithTeams[]>('/schools/with-teams');
  }
}

export const schoolService = new SchoolService();
