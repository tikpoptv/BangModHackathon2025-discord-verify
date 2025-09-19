import { api } from './api';
import type { ApiResponse } from './api';

export interface Team {
  id: number;
  name: string;
  team_number: string;
  description: string;
  school_id: number;
  created_at: string;
  updated_at: string;
  school_name: string;
}

export interface TeamWithStudents extends Team {
  student_count: number;
}

export interface TeamListResponse {
  teams: Team[];
}

export interface TeamWithStudentsListResponse {
  teams: TeamWithStudents[];
}

export class TeamService {
  async getAllTeams(): Promise<ApiResponse<Team[]>> {
    return api.get<Team[]>('/teams');
  }

  async getTeamById(id: number): Promise<ApiResponse<Team>> {
    return api.get<Team>(`/teams/${id}`);
  }

  async getTeamsBySchool(schoolId: number): Promise<ApiResponse<TeamWithStudents[]>> {
    return api.get<TeamWithStudents[]>(`/teams/school/${schoolId}`);
  }

  async getTeamsWithStudents(): Promise<ApiResponse<TeamWithStudents[]>> {
    return api.get<TeamWithStudents[]>('/teams/with-students');
  }
}

export const teamService = new TeamService();
