'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  api,
  clinicalStatus,
  formatDate,
  type MonitoringOverviewRow,
  type TriaseLabel,
} from '@/lib/api';
import { Card, EmptyState, ErrorNote, PageHeader, Spinner } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

type Filter = 'Semua' | TriaseLabel;
type ViewMode = 'table' | 'board';

const TRIASE_META: Record<
  TriaseLabel,
  { label: string; dot: string; badge: string; row: string; card: string }
> = {
  Merah: {
    label: 'MERAH • Bahaya',
    dot: 'mc-dot--danger',
    badge: 'mc-triase mc-triase--danger',
    row: 'mc-row--danger',
    card: 'border-rose-300 ring-1 ring-rose-100',
  },
  Kuning: {
    label: 'KUNING • Waspada',
    dot: 'mc-dot--warn',
    badge: 'mc-triase mc-triase--warn',
    row: 'mc-row--warn',
    card: 'border-amber-300',
  },
  Hijau: {
    label: 'HIJAU • Normal',
    dot: 'mc-dot--ok',
    badge: 'mc-triase mc-triase--ok',
    row: '',
    card: 'border-slate-200',
  },
};

const PRIORITY: Record<string, number> = { Merah: 1, Kuning: 2, Hijau: 3, '': 4 };
const trimesterNum = (weeks: number): string => (weeks <= 13 ? '1' : weeks <= 26 ? '2' : '3');
const weeksOf = (p: MonitoringOverviewRow['patient']): number =>
  p.pregnancy_days != null ? Math.floor(p.pregnancy_days / 7) : 0;
const symOf = (s?: string): string[] =>
  (s || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

export default function MonitoringPage() {
  const [rows, setRows] = useState<MonitoringOverviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('Semua');
  const [trimester, setTrimester] = useState('Semua');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>('table');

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
  const merah = scored.filter((r) => r.status === 'Merah' && r.latest);

  return (
    <DashboardLayout>
      <div className="no-print">
        <PageHeader
          title="Monitoring ANC"
          subtitle="Triage obstetri Merah–Kuning–Hijau berdasarkan tanda vital terakhir"
        />
      </div>

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-4">
          {/* Urgent banner */}
          {merah.length > 0 && (
            <div className="no-print bg-rose-600 text-white rounded-2xl p-4 shadow-md shadow-rose-600/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Icons.AlertTriangle size={22} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">
                    Perhatian: {merah.length} pasien dalam status MERAH (Bahaya)
                  </h2>
                  <p className="text-xs text-rose-100 mt-0.5">
                    Segera konfirmasi via telepon atau koordinasi rujukan PONEK.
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

          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              onClick={() => setFilter('Semua')}
              className={`text-left bg-white p-4 rounded-2xl shadow-sm transition ${
                filter === 'Semua' ? 'border-2 border-teal-500' : 'border border-slate-200 hover:border-teal-300'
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
              className={`text-left bg-white p-4 rounded-2xl shadow-sm transition ${
                filter === 'Merah' ? 'border-2 border-rose-500' : 'border border-slate-200 hover:border-rose-400'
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
              className={`text-left bg-white p-4 rounded-2xl shadow-sm transition ${
                filter === 'Kuning' ? 'border-2 border-amber-500' : 'border border-slate-200 hover:border-amber-400'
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
              className={`text-left bg-white p-4 rounded-2xl shadow-sm transition ${
                filter === 'Hijau' ? 'border-2 border-emerald-500' : 'border border-slate-200 hover:border-emerald-400'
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

          {/* Toolbar */}
          <div className="no-print bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Icons.Search size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama pasien, NIK, atau alamat…"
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
              <EmptyState title="Tidak ada pasien" subtitle="Tidak ada data yang sesuai filter." />
            </Card>
          ) : view === 'table' ? (
            /* ---- TABLE VIEW ---- */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="mc-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Pasien</th>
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
                      const symptoms = symOf(latest?.symptoms);
                      const bpWarn = sys >= 140 || dia >= 90 || (sys > 0 && sys < 90);
                      const djjWarn = djj > 0 && (djj < 110 || djj > 160);
                      const tempWarn = temp >= 37.6;

                      return (
                        <tr key={p.id} className={meta.row}>
                          <td className="whitespace-nowrap">
                            <span className={meta.badge}>
                              <span className={`mc-dot ${meta.dot}`} />
                              {status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <Link href={`/pasien/${p.id}`} className="font-bold text-slate-900 hover:text-teal-700">
                              {p.full_name}
                            </Link>
                            <div className="text-[11px] text-slate-500">
                              {p.nik} · {latest ? formatDate(latest.visit_date) : 'Belum ada kunjungan'}
                            </div>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className="font-bold text-slate-800">{weeksOf(p)} Minggu</div>
                            <div className="text-[11px] text-slate-500">
                              G{p.gravida}P{p.para} · TM {trimesterNum(weeksOf(p))}
                            </div>
                          </td>
                          <td className="whitespace-nowrap">
                            <span className={`text-sm font-extrabold ${bpWarn ? 'text-rose-600' : 'text-slate-800'}`}>
                              {latest?.bp_systolic != null ? `${sys}/${dia}` : '-'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className={`font-bold ${djjWarn ? 'text-rose-600' : 'text-slate-800'}`}>
                              DJJ: {djj || '-'} <span className="font-normal text-slate-400">bpm</span>
                            </div>
                            <div className="text-[11px] text-slate-500">Nadi: {latest?.heart_rate ?? '-'} bpm</div>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className={`font-bold ${tempWarn ? 'text-amber-600' : 'text-slate-800'}`}>
                              {latest?.temperature != null ? `${temp}°C` : '-'}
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
                            <div className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                              {latest?.notes || '—'}
                            </div>
                          </td>
                          <td className="text-right whitespace-nowrap no-print">
                            <Link
                              href={`/pasien/${p.id}`}
                              className="inline-flex px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-teal-500 hover:text-teal-700 text-xs font-bold text-slate-700 transition"
                            >
                              Detail
                            </Link>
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
                const symptoms = symOf(latest?.symptoms);
                const sys = latest?.bp_systolic ?? 0;
                const djj = latest?.djj ?? 0;
                const temp = latest?.temperature ?? 0;

                return (
                  <Link
                    key={p.id}
                    href={`/pasien/${p.id}`}
                    className={`bg-white rounded-2xl p-4 border-2 ${meta.card} shadow-sm hover:shadow-md transition flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 truncate">{p.full_name}</h3>
                          <p className="text-[11px] text-slate-500">
                            {weeksOf(p)} Mgg · TM {trimesterNum(weeksOf(p))}
                          </p>
                        </div>
                        <span className={`${meta.badge} shrink-0`}>
                          <span className={`mc-dot ${meta.dot}`} />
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
                          <span className={`text-sm font-extrabold ${temp >= 37.6 ? 'text-amber-600' : 'text-slate-800'}`}>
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
                      <span className="font-bold text-teal-600">Detail →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
