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
  user_id?: number | null;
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
  /** Server-computed obstetric triage (MonitoringView in the Go API). */
  status?: TriaseLabel;
  reasons?: string[];
  map?: number;
}

/** One row of GET /monitoring/overview — patient + latest triage. */
export interface MonitoringOverviewRow {
  patient: Patient;
  latest: Monitoring | null;
  status: TriaseLabel | '';
  visit_count: number;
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

/** Red-flag symptoms from monitoring.html that escalate to Bahaya. */
const RED_FLAGS = [
  'Pusing hebat',
  'Pandangan kabur',
  'Nyeri ulu hati',
  'Gerakan janin berkurang',
];

export type TriaseLabel = 'Merah' | 'Kuning' | 'Hijau';

/**
 * Three-tier obstetric triage, mirroring internal/clinical/triage.go in the
 * Go API. The server also sends a computed `status`; this client copy keeps
 * the live preview in the input form instant and works on cached data.
 *
 *   MAP = DBP + (SBP − DBP) / 3
 *   Merah  — hipertensi berat, preeklampsia berat, gawat janin, demam tinggi,
 *            hipoksemia, anemia berat.
 *   Kuning — hipertensi, hipotensi, subfebris, taki/bradikardia, hipoksemia
 *            ringan, laju napas abnormal, anemia kehamilan, keluhan apa pun.
 *   Hijau  — seluruh parameter dalam rentang normal kehamilan.
 */
export function clinicalStatus(m?: Partial<Monitoring> | null): {
  label: TriaseLabel;
  tone: 'normal' | 'warn' | 'danger';
  text: string;
} {
  if (!m) {
    return { label: 'Hijau', tone: 'normal', text: 'Belum ada data' };
  }

  const sys = m.bp_systolic ?? 0;
  const dia = m.bp_diastolic ?? 0;
  const hr = m.heart_rate ?? 0;
  const temp = m.temperature ?? 0;
  const spo2 = m.spo2 ?? 100;
  const rr = m.respiratory_rate ?? 0;
  const djj = m.djj ?? 0;
  const hb = m.hb_level ?? 0;

  const map = sys > 0 && dia > 0 ? dia + (sys - dia) / 3 : 0;

  const symptoms = (m.symptoms || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const hasRedFlag = symptoms.some((s) => RED_FLAGS.includes(s));

  // ---- MERAH -------------------------------------------------
  if (
    sys >= 160 ||
    dia >= 110 ||
    ((sys >= 140 || dia >= 90) && hasRedFlag) ||
    temp >= 38.5 ||
    spo2 < 94 ||
    djj < 110 ||
    djj > 160 ||
    (hb > 0 && hb < 7) ||
    symptoms.includes('Gerakan janin berkurang')
  ) {
    return { label: 'Merah', tone: 'danger', text: 'Bahaya' };
  }

  // ---- KUNING ------------------------------------------------
  if (
    (sys >= 140 && sys < 160) ||
    (dia >= 90 && dia < 110) ||
    (sys > 0 && sys < 90) ||
    (dia > 0 && dia < 60) ||
    temp >= 37.6 ||
    (hr > 0 && (hr > 100 || hr < 60)) ||
    (spo2 >= 94 && spo2 < 96) ||
    (rr > 0 && (rr > 24 || rr < 12)) ||
    map >= 105 ||
    (map > 0 && map < 65) ||
    (hb > 0 && hb < 11) ||
    symptoms.length > 0
  ) {
    return { label: 'Kuning', tone: 'warn', text: 'Waspada' };
  }

  // ---- HIJAU -------------------------------------------------
  return { label: 'Hijau', tone: 'normal', text: 'Normal' };
}

/** MAP: DBP + (SBP − DBP) / 3 */
export function meanArterialPressure(sys?: number | null, dia?: number | null): number {
  if (!sys || !dia) return 0;
  return dia + (sys - dia) / 3;
}
