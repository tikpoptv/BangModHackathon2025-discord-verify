import { api } from './api';
import type { ApiResponse } from './api';
import type { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, AdminListResponse } from '../types/admin';

// Verification Queue Types
export interface VerificationQueueItem {
  verification_id: number;
  status: string;
  created_at: string;
  updated_at: string;
  verified_at: string | null;
  approved_by: number | null;
  user_id: number;
  discord_id: string;
  discord_username: string;
  discord_display_name: string;
  student_id: number;
  first_name: string;
  last_name: string;
  school_id: number;
  school_name: string;
  team_id: number;
  team_name: string;
  approved_by_username: string | null;
}

export interface VerificationQueuePagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface VerificationQueueResponse {
  verifications: VerificationQueueItem[];
  pagination: VerificationQueuePagination;
}

export interface VerificationQueueFilters {
  status?: string;
  school?: string;
  team?: string;
  search?: string;
  page?: number;
  limit?: number;
}

// Admin Service (ตรงกับ Backend API)
export class AdminService {
  // POST /api/admin/login
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return api.post<LoginResponse>('/admin/login', credentials);
  }

  // POST /api/admin/register
  async register(userData: RegisterRequest): Promise<ApiResponse<RegisterResponse>> {
    return api.post<RegisterResponse>('/admin/register', userData);
  }

  // GET /api/admin/list
  async getAdmins(): Promise<ApiResponse<AdminListResponse>> {
    return api.get<AdminListResponse>('/admin/list');
  }

  // GET /api/admin/verification-queue
  async getVerificationQueue(filters?: VerificationQueueFilters): Promise<ApiResponse<VerificationQueueResponse>> {
    // Convert filters to query parameters
    const params: Record<string, string> = {};
    
    if (filters?.status) params.status = filters.status;
    if (filters?.school) params.school = filters.school;
    if (filters?.team) params.team = filters.team;
    if (filters?.search) params.search = filters.search;
    if (filters?.page) params.page = filters.page.toString();
    if (filters?.limit) params.limit = filters.limit.toString();

    return api.get<VerificationQueueResponse>('/admin/verification-queue', params);
  }

  // POST /api/admin/verification/:userId/approve
  async approveVerification(userId: number): Promise<ApiResponse<{ message: string }>> {
    return api.post<{ message: string }>(`/admin/verification/${userId}/approve`);
  }

  // POST /api/admin/verification/:userId/reject
  async rejectVerification(userId: number): Promise<ApiResponse<{ message: string }>> {
    return api.post<{ message: string }>(`/admin/verification/${userId}/reject`);
  }
}

// Create admin service instance
export const adminService = new AdminService();
