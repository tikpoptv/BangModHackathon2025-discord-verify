// Admin Types (ตรงกับ Backend)

export interface AdminUser {
  id: number;
  username: string;
  email: string | null;
  role: 'admin' | 'super_admin';
  is_active: boolean;
  last_login: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  admin: AdminUser;
  token: string;
}

export interface RegisterRequest {
  username: string;
  email?: string;
  password: string;
  role?: 'admin' | 'super_admin';
}

export interface RegisterResponse {
  message: string;
  user: AdminUser;
}

export interface AdminListResponse {
  admins: AdminUser[];
  count: number;
}
