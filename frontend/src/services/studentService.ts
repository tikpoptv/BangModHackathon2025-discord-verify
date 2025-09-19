import { api } from './api';
import type { ApiResponse } from './api';

// Student Types
export interface Student {
  id: number;
  first_name: string;
  last_name: string;
  school_id: number;
  team_id: number;
  user_id: number | null;
  created_at: string;
  updated_at: string;
  school_name: string;
  team_name: string;
}

export interface StudentListResponse {
  students: Student[];
}

export interface StudentPaginationResponse {
  students: Student[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class StudentService {
  async getAllStudents(): Promise<ApiResponse<Student[]>> {
    return api.get<Student[]>('/students');
  }

  async getStudentById(id: number): Promise<ApiResponse<Student>> {
    return api.get<Student>(`/students/${id}`);
  }

  async getStudentsBySchool(schoolId: number): Promise<ApiResponse<Student[]>> {
    return api.get<Student[]>(`/students/school/${schoolId}`);
  }

  async getStudentsByTeam(teamId: number): Promise<ApiResponse<Student[]>> {
    return api.get<Student[]>(`/students/team/${teamId}`);
  }

  async getStudentsWithPagination(page: number = 1, limit: number = 10): Promise<ApiResponse<StudentPaginationResponse>> {
    return api.get<StudentPaginationResponse>('/students', {
      page: page.toString(),
      limit: limit.toString()
    });
  }
}

export const studentService = new StudentService();
