const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  retryAfter?: number;
}
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface RequestOptions {
  method: HttpMethod;
  headers?: Record<string, string>;
  body?: unknown;
  params?: Record<string, string>;
  timeout?: number;
}
class ApiClient {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions
  ): Promise<ApiResponse<T>> {
    let timeoutId: number | null = null;
    
    try {
      const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      const cleanBaseURL = this.baseURL.endsWith('/') ? this.baseURL.slice(0, -1) : this.baseURL;
      const url = new URL(cleanBaseURL + cleanEndpoint);
      
      if (options.params) {
        Object.entries(options.params).forEach(([key, value]) => {
          url.searchParams.append(key, value);
        });
      }

      const token = localStorage.getItem('admin_token');
      const timeout = options.timeout || 300000;
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const config: RequestInit = {
        method: options.method,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...options.headers,
        },
        signal: controller.signal,
      };

      if (options.body && options.method !== 'GET') {
        config.body = JSON.stringify(options.body);
      }

      const response = await fetch(url.toString(), config);
      
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {
          success: false,
          error: `Invalid response format. Expected JSON but got ${contentType || 'unknown'}. Check if backend is running.`,
        };
      }

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          return {
            success: false,
            error: 'คำขอมากเกินไป',
            message: data.message || `กรุณารอ ${data.retryAfter || 60} วินาทีก่อนลองใหม่`,
            retryAfter: data.retryAfter || 60,
          };
        }
        
        return {
          success: false,
          error: data.error || `HTTP ${response.status}: ${response.statusText}`,
          message: data.message,
        };
      }

      return {
        success: true,
        data: data.data || data,
        message: data.message,
      };
    } catch (error) {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: `Request timeout after ${(options.timeout || 300000) / 1000} seconds`,
        };
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  async get<T>(endpoint: string, params?: Record<string, string>, timeout?: number): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'GET',
      params,
      timeout,
    });
  }

  async post<T>(endpoint: string, body?: unknown, timeout?: number): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body,
      timeout,
    });
  }

  async put<T>(endpoint: string, body?: unknown, timeout?: number): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body,
      timeout,
    });
  }

  async delete<T>(endpoint: string, timeout?: number): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'DELETE',
      timeout,
    });
  }

  async patch<T>(endpoint: string, body?: unknown, timeout?: number): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body,
      timeout,
    });
  }

  async uploadFile<T>(endpoint: string, formData: FormData, timeout?: number): Promise<ApiResponse<T>> {
    let timeoutId: number | null = null;
    
    try {
      const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      const cleanBaseURL = this.baseURL.endsWith('/') ? this.baseURL.slice(0, -1) : this.baseURL;
      const url = new URL(cleanBaseURL + cleanEndpoint);

      const token = localStorage.getItem('admin_token');
      const requestTimeout = timeout || 600000;
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), requestTimeout);
      
      const config: RequestInit = {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
        signal: controller.signal,
      };

      const response = await fetch(url.toString(), config);
      
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        return {
          success: false,
          error: `Invalid response format. Expected JSON but got ${contentType || 'unknown'}. Check if backend is running.`,
        };
      }

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 429) {
          return {
            success: false,
            error: 'คำขอมากเกินไป',
            message: data.message || `กรุณารอ ${data.retryAfter || 60} วินาทีก่อนลองใหม่`,
            retryAfter: data.retryAfter || 60,
          };
        }
        
        return {
          success: false,
          error: data.error || `HTTP ${response.status}: ${response.statusText}`,
          message: data.message,
        };
      }

      return {
        success: true,
        data: data.data || data,
        message: data.message,
      };
    } catch (error) {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: `Request timeout after ${(timeout || 600000) / 1000} seconds`,
        };
      }
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }
}

export const api = new ApiClient();

export const { get, post, put, delete: del, patch } = api;