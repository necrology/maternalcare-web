const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface RequestConfig extends RequestInit {
  requireAuth?: boolean;
}

async function getToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
}

async function request<T>(
  endpoint: string,
  config: RequestConfig = {}
): Promise<ApiResponse<T>> {
  const { requireAuth = true, ...restConfig } = config;
  const token = requireAuth ? await getToken() : null;

  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    baseHeaders['Authorization'] = `Bearer ${token}`;
  }
  const extraHeadersObj: Record<string, string> | undefined = (config as any)?.headers;
  const headers: Record<string, string> = extraHeadersObj ? { ...baseHeaders, ...extraHeadersObj } : baseHeaders;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...restConfig,
    headers,
  });

  const body: ApiResponse<T> = await response.json().catch(() => ({
    success: false,
    error: 'Invalid JSON response',
  }));

  if (!response.ok) {
    if (response.status === 401 && requireAuth) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        window.location.href = '/auth/login';
      }
    }
    return { success: false, error: body.error || body.message || `HTTP ${response.status}` };
  }

  return body;
}

export const api = {
  get: <T = unknown>(endpoint: string, config?: RequestConfig) =>
    request<T>(endpoint, { method: 'GET', ...config }),
  post: <T = unknown, B = unknown>(endpoint: string, body?: B, config?: RequestConfig) =>
    request<T>(endpoint, { method: 'POST', body: JSON.stringify(body), ...config }),
  put: <T = unknown, B = unknown>(endpoint: string, body?: B, config?: RequestConfig) =>
    request<T>(endpoint, { method: 'PUT', body: JSON.stringify(body), ...config }),
  patch: <T = unknown, B = unknown>(endpoint: string, body?: B, config?: RequestConfig) =>
    request<T>(endpoint, { method: 'PATCH', body: JSON.stringify(body), ...config }),
  delete: <T = unknown>(endpoint: string, config?: RequestConfig) =>
    request<T>(endpoint, { method: 'DELETE', ...config }),
};
