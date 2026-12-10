'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  api,
  clinicalStatus,
  formatDate,
  meanArterialPressure,
  type Monitoring,
  type MonitoringOverviewRow,
  type Patient,
  type TriaseLabel,
} from '@/lib/api';
import { Card, ErrorNote, Spinner } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

// ============================================================
// Dashboard Monitoring — 1:1 with monitoring.html
// 4 KPI filter cards · urgent banner · toolbar · tabel/wallboard
// ============================================================

type Filter = 'Semua' | TriaseLabel;
type ViewMode = 'table' | 'board';

const TRIASE_META: Record<
  TriaseLabel,
  { label: string; dot: string; badge: string; row: string; card: string; pulse: boolean }
> = {
  Merah: {
    label: 'MERAH • Bahaya',
    dot: 'mc-dot--danger',
    badge: 'mc-triase mc-triase--danger',
    row: 'mc-row--danger',
    card: 'border-rose-300 ring-1 ring-rose-100',
    pulse: true,
  },
  Kuning: {
    label: 'KUNING • Waspada',
    dot: 'mc-dot--warn',
    badge: 'mc-triase mc-triase--warn',
    row: 'mc-row--warn',
    card: 'border-amber-300',
    pulse: false,
  },
  Hijau: {
    label: 'HIJAU • Normal',
    dot: 'mc-dot--ok',
    badge: 'mc-triase mc-triase--ok',
    row: '',
    card: 'border-slate-200',
    pulse: false,
  },
};

const DOT_BG: Record<TriaseLabel, string> = {
  Merah: 'bg-rose-600',
  Kuning: 'bg-amber-500',
  Hijau: 'bg-emerald-500',
};

const PRIORITY: Record<string, number> = { Merah: 1, Kuning: 2, Hijau: 3, '': 4 };

const trimesterNum = (weeks: number): string => (weeks <= 13 ? '1' : weeks <= 26 ? '2' : '3');
const weeksOf = (p: Patient): number =>
  p.pregnancy_days != null ? Math.floor(p.pregnancy_days / 7) : p.trimester ? (p.trimester - 1) * 14 : 0;
const initialsOf = (name: string) =>
  name
    .replace(/^(Ny\.|Ibu)\s+/i, '')
    .split(' ')
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase();
const symOf = (m: Monitoring | null | undefined): string[] =>
  (m?.symptoms || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/** Live clock for the header, WIB. */
function useWibClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return { time: '--:--', date: '—' };
  const time = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
  const date = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
  return { time: `${time} WIB`, date };
}

export default function DashboardPage() {
  const [rows, setRows] = useState<MonitoringOverviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('Semua');
  const [trimester, setTrimester] = useState('Semua');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>('table');
  const [selected, setSelected] = useState<MonitoringOverviewRow | null>(null);
  const clock = useWibClock();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<MonitoringOverviewRow[]>('/monitoring/overview');
      if (!res.success || !Array.isArray(res.data)) {
        setError(res.error || 'Gagal memuat data monitoring');
        return;
      }
      setRows(res.data);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Attach a client-side triage label (server value wins). */
  const scored = useMemo(
    () =>
      rows.map((r) => ({
        ...r,
        status: (r.status || clinicalStatus(r.latest).label) as TriaseLabel,
        triase: clinicalStatus(r.latest),
      })),
    [rows]
  );

  const counts = useMemo(() => {
    const c: Record<TriaseLabel, number> = { Merah: 0, Kuning: 0, Hijau: 0 };
    scored.forEach((r) => {
      if (r.latest) c[r.status] += 1;
    });
    return c;
  }, [scored]);

  const merah = useMemo(() => scored.filter((r) => r.status === 'Merah' && r.latest), [scored]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scored
      .filter(({ patient, latest, status }) => {
        if (filter !== 'Semua' && status !== filter) return false;
        if (trimester !== 'Semua' && trimesterNum(weeksOf(patient)) !== trimester) return false;
        if (!q) return true;
        return (
          patient.full_name.toLowerCase().includes(q) ||
          patient.nik.toLowerCase().includes(q) ||
          (patient.address || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => PRIORITY[a.status] - PRIORITY[b.status]);
  }, [scored, filter, trimester, query]);

  const hasFilter = filter !== 'Semua' || trimester !== 'Semua' || query !== '';

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* ---- Header bar 1:1 with monitoring.html ---- */}
        <div className="bg-white border border-slate-200 rounded-2xl px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Icons.HeartPulse size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight">
                  MaternalCare Monitor
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Dashboard Pemantauan Tanda Vital Ibu Hamil
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex flex-col items-end mr-2 text-right">
              <span className="text-xs font-bold text-slate-700">{clock.time}</span>
              <span className="text-[11px] text-slate-400">{clock.date}</span>
            </div>
            <button
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold transition"
            >
              <Icons.Activity size={14} />
              <span className="hidden sm:inline">{loading ? 'Memuat…' : 'Muat Ulang'}</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3 py-2 rounded-xl text-xs font-bold transition"
            >
              <Icons.Printer size={14} />
              <span className="hidden sm:inline">Cetak</span>
            </button>
          </div>
        </div>

        {error && <ErrorNote message={error} />}

        {loading ? (
          <Spinner />
        ) : (
          <>
            {/* ---- Urgent Red Alert Banner ---- */}
            {merah.length > 0 && (
              <div className="bg-rose-600 text-white rounded-2xl p-4 shadow-md shadow-rose-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <Icons.AlertTriangle size={22} />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold">
                      Perhatian: {merah.length} Pasien dalam Status MERAH (Bahaya)
                    </h2>
                    <p className="text-xs text-rose-100 mt-0.5">
                      Pasien prioritas: {merah.slice(0, 3).map((m) => m.patient.full_name).join(', ')}
                      {merah.length > 3 ? ` dan ${merah.length - 3} lainnya` : ''}. Segera
                      konfirmasi &amp; tindak lanjuti.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setFilter('Merah')}
                  className="bg-white text-rose-700 hover:bg-rose-50 px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition"
                >
                  Tampilkan Pasien Merah
                </button>
              </div>
            )}

            {/* ---- 4 KPI Filter Cards ---- */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <button
                onClick={() => setFilter('Semua')}
                className={`text-left bg-white p-4 rounded-2xl shadow-sm transition-all ${
                  filter === 'Semua'
                    ? 'border-2 border-teal-500'
                    : 'border border-slate-200 hover:border-teal-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Total Terpantau</span>
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                    <Icons.Users size={16} />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-slate-900">
                    {scored.filter((r) => r.latest).length}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">ibu hamil</span>
                </div>
              </button>

              <button
                onClick={() => setFilter('Merah')}
                className={`text-left bg-white p-4 rounded-2xl shadow-sm transition-all ${
                  filter === 'Merah'
                    ? 'border-2 border-rose-500'
                    : 'border border-slate-200 hover:border-rose-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-600 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> MERAH (Bahaya)
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <Icons.AlertTriangle size={16} />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-rose-600">{counts.Merah}</span>
                  <span className="text-xs text-rose-500/80 font-medium">butuh tindakan segera</span>
                </div>
              </button>

              <button
                onClick={() => setFilter('Kuning')}
                className={`text-left bg-white p-4 rounded-2xl shadow-sm transition-all ${
                  filter === 'Kuning'
                    ? 'border-2 border-amber-500'
                    : 'border border-slate-200 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-600 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> KUNING (Waspada)
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Icons.Clock size={16} />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-amber-600">{counts.Kuning}</span>
                  <span className="text-xs text-amber-600/80 font-medium">pantau berkala</span>
                </div>
              </button>

              <button
                onClick={() => setFilter('Hijau')}
                className={`text-left bg-white p-4 rounded-2xl shadow-sm transition-all ${
                  filter === 'Hijau'
                    ? 'border-2 border-emerald-500'
                    : 'border border-slate-200 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> HIJAU (Normal)
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Icons.Check size={16} />
                  </div>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-emerald-600">{counts.Hijau}</span>
                  <span className="text-xs text-emerald-600/80 font-medium">kondisi stabil</span>
                </div>
              </button>
            </div>

            {/* ---- Filter & Control Toolbar ---- */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Icons.Search size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama pasien, No. RM, atau alamat…"
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <select
                  value={trimester}
                  onChange={(e) => setTrimester(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="Semua">Semua Trimester</option>
                  <option value="1">Trimester 1 (1-13 mgg)</option>
                  <option value="2">Trimester 2 (14-26 mgg)</option>
                  <option value="3">Trimester 3 (27-42 mgg)</option>
                </select>

                {hasFilter && (
                  <button
                    onClick={() => {
                      setQuery('');
                      setTrimester('Semua');
                      setFilter('Semua');
                    }}
                    className="text-xs font-bold text-teal-600 hover:text-teal-700 px-2 py-1"
                  >
                    Reset Filter
                  </button>
                )}
              </div>

              <div className="mc-segment self-start md:self-auto">
                <button
                  onClick={() => setView('table')}
                  className={`mc-segment__btn flex items-center gap-1.5 ${view === 'table' ? 'mc-segment__btn--active' : ''}`}
                >
                  <Icons.Dashboard size={14} /> Tabel
                </button>
                <button
                  onClick={() => setView('board')}
                  className={`mc-segment__btn flex items-center gap-1.5 ${view === 'board' ? 'mc-segment__btn--active' : ''}`}
                >
                  <Icons.BarChart size={14} /> Wallboard
                </button>
              </div>
            </div>

            {visible.length === 0 ? (
              <Card>
                <div className="py-14 px-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <Icons.Users size={26} />
                  </div>
                  <p className="text-sm font-bold text-slate-700">Tidak ada pasien yang sesuai filter</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Ubah kata kunci atau reset filter untuk melihat semua pasien.
                  </p>
                </div>
              </Card>
            ) : view === 'table' ? (
              /* ---- TABLE VIEW ---- */
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="mc-table">
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Pasien &amp; Wilayah</th>
                        <th>Kehamilan</th>
                        <th>TD (mmHg)</th>
                        <th>DJJ / Nadi</th>
                        <th>Suhu / SpO₂</th>
                        <th>Keluhan &amp; Update</th>
                        <th className="text-right no-print">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map(({ patient: p, latest, status }) => {
                        const meta = TRIASE_META[status];
                        const sys = latest?.bp_systolic ?? 0;
                        const dia = latest?.bp_diastolic ?? 0;
                        const djj = latest?.djj ?? 0;
                        const temp = latest?.temperature ?? 0;
                        const symptoms = symOf(latest);
                        const bpWarn = sys >= 140 || dia >= 90 || (sys > 0 && sys < 90);
                        const djjWarn = djj > 0 && (djj < 110 || djj > 160);
                        const tempWarn = temp >= 37.6;

                        return (
                          <tr
                            key={p.id}
                            onClick={() => setSelected({ patient: p, latest, status, visit_count: 0 })}
                            className={`cursor-pointer transition ${meta.row}`}
                          >
                            <td className="whitespace-nowrap">
                              <span className={meta.badge}>
                                <span className="relative flex h-2 w-2">
                                  {meta.pulse && (
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
                                  )}
                                  <span className={`relative inline-flex rounded-full h-2 w-2 ${meta.dot}`} />
                                </span>
                                {status.toUpperCase()}
                              </span>
                            </td>
                            <td>
                              <div className="font-bold text-slate-900">{p.full_name}</div>
                              <div className="text-[11px] text-slate-500">
                                RM-{String(p.id).padStart(4, '0')} • {ageOf(p.birth_date)} thn •{' '}
                                {kecamatanOf(p.address)}
                              </div>
                            </td>
                            <td className="whitespace-nowrap">
                              <div className="font-bold text-slate-800">{weeksOf(p)} Minggu</div>
                              <div className="text-[11px] text-slate-500">
                                G{p.gravida}P{p.para} (TM {trimesterNum(weeksOf(p))})
                              </div>
                            </td>
                            <td className="whitespace-nowrap">
                              {latest?.bp_systolic != null ? (
                                <span className={`text-sm font-extrabold ${bpWarn ? 'text-rose-600' : 'text-slate-800'}`}>
                                  {sys}/{dia}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">Belum ada</span>
                              )}
                            </td>
                            <td className="whitespace-nowrap">
                              <div className={`font-bold ${djjWarn ? 'text-rose-600' : 'text-slate-800'}`}>
                                DJJ: {djj || '-'} <span className="font-normal text-slate-400">bpm</span>
                              </div>
                              <div className="text-[11px] text-slate-500">Nadi: {latest?.heart_rate ?? '-'} bpm</div>
                            </td>
                            <td className="whitespace-nowrap">
                              <div className={`font-bold ${tempWarn ? 'text-amber-600' : 'text-slate-800'}`}>
                                {latest?.temperature != null ? `${latest.temperature}°C` : '-'}
                              </div>
                              <div className="text-[11px] text-slate-500">SpO₂: {latest?.spo2 ?? '-'}%</div>
                            </td>
                            <td className="max-w-[220px]">
                              {symptoms.length > 0 ? (
                                <div className="flex flex-wrap gap-1 mb-1">
                                  {symptoms.map((s) => (
                                    <span
                                      key={s}
                                      className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[10px] font-bold"
                                    >
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Tanpa keluhan</span>
                              )}
                              <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                                <Icons.Clock size={11} />
                                {latest ? formatDate(latest.visit_date) : 'Belum ada kunjungan'}
                              </div>
                            </td>
                            <td className="text-right whitespace-nowrap no-print">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelected({ patient: p, latest, status, visit_count: 0 });
                                }}
                                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-teal-500 hover:text-teal-700 text-xs font-bold text-slate-700 transition"
                              >
                                Detail
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* ---- WALLBOARD VIEW ---- */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visible.map(({ patient: p, latest, status }) => {
                  const meta = TRIASE_META[status];
                  const symptoms = symOf(latest);
                  const sys = latest?.bp_systolic ?? 0;
                  const djj = latest?.djj ?? 0;
                  const temp = latest?.temperature ?? 0;

                  return (
                    <button
                      key={p.id}
                      onClick={() => setSelected({ patient: p, latest, status, visit_count: 0 })}
                      className={`text-left bg-white rounded-2xl p-4 border-2 ${meta.card} shadow-sm hover:shadow-md transition flex flex-col justify-between`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-slate-900 truncate">{p.full_name}</h3>
                            <p className="text-[11px] text-slate-500">
                              {weeksOf(p)} Mgg (G{p.gravida}P{p.para}) • {ageOf(p.birth_date)} thn
                            </p>
                          </div>
                          <span className={`${meta.badge} shrink-0`}>
                            <span className={`mc-dot ${meta.dot} ${meta.pulse ? 'animate-pulse' : ''}`} />
                            {status.toUpperCase()}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 my-3 text-center">
                          <div className="bg-slate-50 rounded-xl p-2">
                            <span className="block text-[10px] text-slate-400 font-semibold">TD</span>
                            <span
                              className={`text-sm font-extrabold ${
                                sys >= 140 || (sys > 0 && sys < 90) ? 'text-rose-600' : 'text-slate-800'
                              }`}
                            >
                              {latest?.bp_systolic != null ? `${sys}/${latest.bp_diastolic}` : '-'}
                            </span>
                          </div>
                          <div className="bg-slate-50 rounded-xl p-2">
                            <span className="block text-[10px] text-slate-400 font-semibold">DJJ</span>
                            <span
                              className={`text-sm font-extrabold ${
                                djj > 0 && (djj < 110 || djj > 160) ? 'text-rose-600' : 'text-slate-800'
                              }`}
                            >
                              {djj || '-'}
                            </span>
                          </div>
                          <div className="bg-slate-50 rounded-xl p-2">
                            <span className="block text-[10px] text-slate-400 font-semibold">Suhu</span>
                            <span
                              className={`text-sm font-extrabold ${
                                temp >= 37.6 ? 'text-amber-600' : 'text-slate-800'
                              }`}
                            >
                              {latest?.temperature != null ? `${temp}°C` : '-'}
                            </span>
                          </div>
                        </div>

                        {symptoms.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {symptoms.map((s) => (
                              <span
                                key={s}
                                className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-md text-[10px] font-bold"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}
                        {latest?.notes && (
                          <p className="text-[11px] text-slate-500 italic line-clamp-2">"{latest.notes}"</p>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Update: {latest ? formatDate(latest.visit_date) : '—'}</span>
                        <span className="font-bold text-teal-600">Tindak Lanjut →</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <PatientDetailModal
          key={selected.patient.id}
          row={selected}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setSelected(null);
            load();
          }}
        />
      )}
    </DashboardLayout>
  );
}

// ---------- helpers ----------

function skipPrefix(name: string): boolean {
  return /^(Ny\.|Ibu)\s+/i.test(name);
}
void skipPrefix;

/** Last comma-separated address part that looks like a kecamatan. */
function kecamatanOf(address?: string | null): string {
  if (!address) return '—';
  const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
  const kec = [...parts].reverse().find((s) => /^Kec\./i.test(s)) ?? parts[parts.length - 1];
  return kec ? kec.replace(/^Kec\.\s*/i, '') : '—';
}

function ageOf(birth?: string | null): number | string {
  if (!birth) return '—';
  const b = new Date(birth);
  if (Number.isNaN(b.getTime()) || b.getFullYear() < 1900) return '—';
  const age = Math.floor((Date.now() - b.getTime()) / (365.25 * 24 * 3600 * 1000));
  return age > 0 && age < 120 ? age : '—';
}

// ============================================================
// Patient detail & follow-up modal — mirrors monitoring.html
// ============================================================
function PatientDetailModal({
  row,
  onClose,
  onSaved,
}: {
  row: MonitoringOverviewRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const p = row.patient;
  const latest = row.latest;
  const triase = clinicalStatus(latest);
  const meta = TRIASE_META[triase.label];

  const [history, setHistory] = useState<Monitoring[]>([]);
  const [histLoading, setHistLoading] = useState(true);
  const [form, setForm] = useState({
    sys: latest?.bp_systolic?.toString() ?? '',
    dia: latest?.bp_diastolic?.toString() ?? '',
    djj: latest?.djj?.toString() ?? '',
    hr: latest?.heart_rate?.toString() ?? '',
    temp: latest?.temperature?.toString() ?? '',
    spo2: latest?.spo2?.toString() ?? '',
    rr: latest?.respiratory_rate?.toString() ?? '',
    note: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .get<Monitoring[]>(`/pasien/${p.id}/monitoring`)
      .then((res) => {
        if (alive && res.success && Array.isArray(res.data)) setHistory(res.data.slice(0, 5));
      })
      .finally(() => alive && setHistLoading(false));
    return () => {
      alive = false;
    };
  }, [p.id]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const preview = clinicalStatus({
    bp_systolic: Number(form.sys) || null,
    bp_diastolic: Number(form.dia) || null,
    djj: Number(form.djj) || null,
    heart_rate: Number(form.hr) || null,
    temperature: Number(form.temp) || null,
    spo2: Number(form.spo2) || null,
    respiratory_rate: Number(form.rr) || null,
    symptoms: latest?.symptoms ?? '',
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.post(`/pasien/${p.id}/monitoring`, {
        visit_date: new Date().toISOString().slice(0, 10),
        gestational_week: weeksOf(p),
        bp_systolic: Number(form.sys) || undefined,
        bp_diastolic: Number(form.dia) || undefined,
        djj: Number(form.djj) || undefined,
        heart_rate: Number(form.hr) || undefined,
        temperature: Number(form.temp) || undefined,
        spo2: Number(form.spo2) || undefined,
        respiratory_rate: Number(form.rr) || undefined,
        symptoms: latest?.symptoms ?? '',
        notes: form.note || 'Pengukuran ulang oleh petugas.',
      });
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan tindak lanjut');
        return;
      }
      onSaved();
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setSaving(false);
    }
  }

  const map = meanArterialPressure(latest?.bp_systolic, latest?.bp_diastolic);

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-50 flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-3.5 h-3.5 rounded-full shrink-0 ${DOT_BG[triase.label]}`} />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-slate-900 truncate">{p.full_name}</h3>
              <p className="text-xs text-slate-500">
                RM-{String(p.id).padStart(4, '0')} • {ageOf(p.birth_date)} Tahun • Kehamilan{' '}
                {weeksOf(p)} Minggu (G{p.gravida}P{p.para})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 shrink-0"
            aria-label="Tutup"
          >
            <Icons.X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Contact bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs">
            <div className="flex items-start gap-2.5">
              <Icons.Users size={16} className="text-teal-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Alamat</span>
                <p className="font-semibold text-slate-700">{p.address || '—'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Icons.Bell size={16} className="text-rose-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Kontak Darurat</span>
                <p className="font-semibold text-slate-700">
                  {p.emergency_contact || '—'}
                  {p.emergency_phone ? ` · ${p.emergency_phone}` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Latest vitals summary */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Tanda Vital Terakhir
              </h4>
              <span className={meta.badge}>{meta.label}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 text-center">
              {[
                { k: 'TD', v: latest?.bp_systolic != null ? `${latest.bp_systolic}/${latest.bp_diastolic}` : '-' },
                { k: 'MAP', v: map > 0 ? map.toFixed(0) : '-' },
                { k: 'DJJ', v: latest?.djj ?? '-' },
                { k: 'Nadi', v: latest?.heart_rate ?? '-' },
                { k: 'Suhu', v: latest?.temperature != null ? `${latest.temperature}°` : '-' },
                { k: 'SpO₂', v: latest?.spo2 != null ? `${latest.spo2}%` : '-' },
                { k: 'RR', v: latest?.respiratory_rate != null ? `${latest.respiratory_rate}x` : '-' },
              ].map((c) => (
                <div key={c.k} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="block text-[10px] text-slate-400">{c.k}</span>
                  <strong className="text-sm text-slate-800">{c.v}</strong>
                </div>
              ))}
            </div>
            <div className="mt-2.5">
              {symOf(latest).length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-slate-500">Keluhan:</span>
                  {symOf(latest).map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded-md font-bold text-[11px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Tidak ada keluhan red-flag tercatat.</p>
              )}
            </div>
          </div>

          {/* Quick follow-up form */}
          <div className="border border-teal-100 bg-teal-50/40 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h4 className="text-xs font-extrabold text-teal-900 flex items-center gap-1.5">
                <Icons.Activity size={14} className="text-teal-600" />
                Input Pengukuran Ulang / Tindak Lanjut Bidan
              </h4>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  preview.tone === 'danger'
                    ? 'bg-rose-100 text-rose-700 border-rose-200'
                    : preview.tone === 'warn'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-emerald-100 text-emerald-700 border-emerald-200'
                }`}
              >
                ESTIMASI: {preview.label.toUpperCase()}
              </span>
            </div>

            {error && (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                <Icons.AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {(
                  [
                    ['sys', 'Sistolik'],
                    ['dia', 'Diastolik'],
                    ['djj', 'DJJ'],
                    ['hr', 'Nadi'],
                    ['temp', 'Suhu'],
                    ['spo2', 'SpO₂'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1">{label}</label>
                    <input
                      type="number"
                      required
                      step={key === 'temp' ? '0.1' : undefined}
                      value={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  value={form.note}
                  onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="Catatan tindak lanjut (misal: Sudah diterapi, tensi membaik, keluhan hilang)…"
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-2 justify-center"
                >
                  {saving && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  {saving ? 'Menyimpan…' : 'Simpan & Evaluasi Status'}
                </button>
              </div>
            </form>
          </div>

          {/* Mini history */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Riwayat Pemantauan Terakhir
            </h4>
            {histLoading ? (
              <p className="text-xs text-slate-400">Memuat riwayat…</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada riwayat pemantauan.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {history.map((h) => {
                  const st = clinicalStatus(h);
                  const hm = TRIASE_META[st.label];
                  const hs = symOf(h);
                  return (
                    <div
                      key={h.id}
                      className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-700">{formatDate(h.visit_date)}</span>
                        <span className="text-slate-400 mx-1.5">•</span>
                        <span className="font-semibold text-slate-800">
                          TD {h.bp_systolic ?? '-'}/{h.bp_diastolic ?? '-'} | DJJ {h.djj ?? '-'}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {h.notes || (hs.length ? hs.join(', ') : 'Tanpa catatan')}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${hm.badge}`}>
                        {st.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
