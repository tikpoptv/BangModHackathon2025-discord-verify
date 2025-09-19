import { api } from './api';
import type { ApiResponse } from './api';

export interface VerificationUser {
  id: number;
  discord_id: string;
  discord_username: string;
  discord_display_name: string;
  created_at: string;
}

export interface VerificationCheckResponse {
  token: string;
  status: string;
  verified_at: string | null;
  user: VerificationUser;
}

export interface Team {
  team_id: number;
  team_name: string;
}

export interface School {
  school_id: number;
  teams: Team[];
}

export interface SchoolsAndTeamsResponse {
  [schoolName: string]: School;
}

export interface SubmitVerificationData {
  school: string;
  team: string;
  firstName: string;
  lastName: string;
}

export interface SubmitVerificationResponse {
  user_id: number;
  student_id: number;
  verification_status: string;
  student_info: {
    first_name: string;
    last_name: string;
    school_name: string;
    team_name: string;
  };
}

export class VerificationService {
  async checkVerificationToken(token: string): Promise<ApiResponse<VerificationCheckResponse>> {
    return api.get<VerificationCheckResponse>(`/verification/check/${token}`);
  }

  async getSchoolsAndTeams(token: string): Promise<ApiResponse<SchoolsAndTeamsResponse>> {
    return api.get<SchoolsAndTeamsResponse>(`/verification/schools-teams/${token}`);
  }

  async submitVerificationData(token: string, data: SubmitVerificationData): Promise<ApiResponse<SubmitVerificationResponse>> {
    return api.post<SubmitVerificationResponse>(`/verification/submit/${token}`, data);
  }
}

export const verificationService = new VerificationService();
