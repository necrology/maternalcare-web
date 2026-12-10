const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8090/api/v1';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface Patient {
  id: number;
  nik: string;
  full_name: string;
  birth_date: string;
  phone: string;
  address: string;
  emergency_contact: string;
  emergency_phone: string;
  gravida: number;
  para: number;
  has_hypertension: boolean;
  has_diabetes: boolean;
  blood_type: string;
  lmp_date?: string | null;
  hpl?: string | null;
  trimester?: number | null;
  pregnancy_days?: number | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Monitoring {
  id: number;
  patient_id: number;
  visit_date: string;
  gestational_week: number;
  uterine_height: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  heart_rate: number | null;
  temperature: number | null;
  respiratory_rate: number | null;
  spo2: number | null;
  djj: number | null;
  hb_level: number | null;
  rbu: string;
  vaccination_tt: boolean;
  symptoms: string;
  complications: string;
  recommendation: string;
  notes: string;
  created_at: string;
}

export interface DashboardStats {
  total_active_patients: number;
  pregnant_this_month: number;
  high_risk_patients: number;
  pending_referrals: number;
  avg_visit_compliance_rate: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total_count: number;
  total_pages: number;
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

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...restConfig,
      headers,
      cache: 'no-store',
    });
  } catch {
    return { success: false, error: 'Tidak dapat terhubung ke server' };
  }

  const body: ApiResponse<T> = await response
    .json()
    .catch(() => ({ success: false, error: 'Respons tidak valid' }));

  if (!response.ok) {
    if (response.status === 401 && requireAuth) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        if (!window.location.pathname.startsWith('/auth')) {
          window.location.href = '/auth/login';
        }
      }
    }
    return {
      success: false,
      error: body.error || body.message || `HTTP ${response.status}`,
    };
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
  delete: <T = unknown>(endpoint: string, config?: RequestConfig) =>
    request<T>(endpoint, { method: 'DELETE', ...config }),
};

export function formatDate(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 1900) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Clinical status from the latest TTV values. */
export function clinicalStatus(m?: Partial<Monitoring> | null): {
  label: string;
  tone: 'normal' | 'warn' | 'danger';
} {
  if (!m) return { label: 'Belum ada data', tone: 'normal' };
  const sys = m.bp_systolic ?? 0;
  const dia = m.bp_diastolic ?? 0;
  const temp = m.temperature ?? 0;
  const spo2 = m.spo2 ?? 100;
  const djj = m.djj ?? 0;

  if (sys >= 160 || dia >= 110 || spo2 < 95) {
    return { label: 'Bahaya', tone: 'danger' };
  }
  if (
    sys >= 140 ||
    dia >= 90 ||
    temp >= 38 ||
    (djj > 0 && (djj < 110 || djj > 160))
  ) {
    return { label: 'Waspada', tone: 'warn' };
  }
  return { label: 'Normal', tone: 'normal' };
}
