'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  api,
  clinicalStatus,
  formatDate,
  type Monitoring,
  type Patient,
  type Paginated,
  type TriaseLabel,
} from '@/lib/api';
import { Card, EmptyState, ErrorNote, PageHeader, Spinner } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface Row extends Monitoring {
  patientName: string;
  patientNik: string;
  trimester: number | null;
}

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

const PRIORITY: Record<TriaseLabel, number> = { Merah: 1, Kuning: 2, Hijau: 3 };

export default function MonitoringPage() {
  const [rows, setRows] = useState<Row[]>([]);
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
      const p = await api.get<Paginated<Patient>>('/pasien?page=1&limit=100');
      if (!p.success || !p.data) {
        setError(p.error || 'Gagal memuat pasien');
        return;
      }
      const lists = await Promise.all(
        p.data.items.map(async (pt) => {
          const m = await api.get<Monitoring[]>(`/pasien/${pt.id}/monitoring`);
          if (!m.success || !Array.isArray(m.data)) return [];
          return m.data.map<Row>((v) => ({
            ...v,
            patientName: pt.full_name,
            patientNik: pt.nik,
            trimester: pt.trimester ?? null,
          }));
        })
      );
      setRows(
        lists
          .flat()
          .sort((a, b) => new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime())
      );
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
    () => rows.map((r) => ({ row: r, st: clinicalStatus(r) })),
    [rows]
  );

  const counts = useMemo(() => {
    const c = { Merah: 0, Kuning: 0, Hijau: 0 } as Record<TriaseLabel, number>;
    scored.forEach(({ st }) => {
      c[st.label] += 1;
    });
    return c;
  }, [scored]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scored
      .filter(({ row, st }) => {
        if (filter !== 'Semua' && st.label !== filter) return false;
        if (trimester !== 'Semua' && String(row.trimester ?? '') !== trimester) return false;
        if (!q) return true;
        return (
          row.patientName.toLowerCase().includes(q) ||
          row.patientNik.includes(q)
        );
      })
      .sort((a, b) => PRIORITY[a.st.label] - PRIORITY[b.st.label]);
  }, [scored, filter, trimester, query]);

  const hasFilter = filter !== 'Semua' || trimester !== 'Semua' || query !== '';
  const merah = scored.filter(({ st }) => st.label === 'Merah');

  return (
    <DashboardLayout>
      <div className="no-print">
        <PageHeader
          title="Monitoring ANC"
          subtitle="Dashboard pemantauan tanda vital ibu hamil"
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
                <span className="text-2xl font-extrabold text-slate-900">{rows.length}</span>
                <span className="text-xs text-slate-400 font-medium">kunjungan</span>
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
                  placeholder="Cari nama pasien atau NIK…"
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
              <EmptyState title="Tidak ada kunjungan" subtitle="Tidak ada data yang sesuai filter." />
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
                    {visible.map(({ row: r, st }) => {
                      const meta = TRIASE_META[st.label];
                      const bpWarn = (r.bp_systolic ?? 0) >= 140 || (r.bp_systolic ?? 0) < 90;
                      const djjWarn = (r.djj ?? 0) > 0 && ((r.djj ?? 0) < 110 || (r.djj ?? 0) > 160);
                      const tempWarn = (r.temperature ?? 0) >= 37.6;
                      const symptoms = (r.symptoms || '').split(',').map((s) => s.trim()).filter(Boolean);

                      return (
                        <tr key={r.id} className={meta.row}>
                          <td className="whitespace-nowrap">
                            <span className={meta.badge}>
                              <span className={`mc-dot ${meta.dot}`} />
                              {st.label.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <Link href={`/pasien/${r.patient_id}`} className="font-bold text-slate-900 hover:text-teal-700">
                              {r.patientName}
                            </Link>
                            <div className="text-[11px] text-slate-500">
                              {r.patientNik} · {formatDate(r.visit_date)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className="font-bold text-slate-800">{r.gestational_week} Minggu</div>
                            <div className="text-[11px] text-slate-500">
                              TM {r.trimester ?? '-'}
                            </div>
                          </td>
                          <td className="whitespace-nowrap">
                            <span className={`text-sm font-extrabold ${bpWarn ? 'text-rose-600' : 'text-slate-800'}`}>
                              {r.bp_systolic ?? '-'}/{r.bp_diastolic ?? '-'}
                            </span>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className={`font-bold ${djjWarn ? 'text-rose-600' : 'text-slate-800'}`}>
                              DJJ: {r.djj ?? '-'} <span className="font-normal text-slate-400">bpm</span>
                            </div>
                            <div className="text-[11px] text-slate-500">Nadi: {r.heart_rate ?? '-'} bpm</div>
                          </td>
                          <td className="whitespace-nowrap">
                            <div className={`font-bold ${tempWarn ? 'text-amber-600' : 'text-slate-800'}`}>
                              {r.temperature ?? '-'}°C
                            </div>
                            <div className="text-[11px] text-slate-500">SpO₂: {r.spo2 ?? '-'}%</div>
                          </td>
                          <td className="max-w-[220px]">
                            {symptoms.length > 0 ? (
                              <div className="flex flex-wrap gap-1 mb-1">
                                {symptoms.map((s) => (
                                  <span key={s} className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[10px] font-bold">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">Tanpa keluhan</span>
                            )}
                            <div className="text-[10px] text-slate-400 font-medium mt-0.5">{r.notes || '—'}</div>
                          </td>
                          <td className="text-right whitespace-nowrap no-print">
                            <Link
                              href={`/pasien/${r.patient_id}`}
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
              {visible.map(({ row: r, st }) => {
                const meta = TRIASE_META[st.label];
                const symptoms = (r.symptoms || '').split(',').map((s) => s.trim()).filter(Boolean);
                const sys = r.bp_systolic ?? 0;
                const djj = r.djj ?? 0;
                const temp = r.temperature ?? 0;

                return (
                  <Link
                    key={r.id}
                    href={`/pasien/${r.patient_id}`}
                    className={`bg-white rounded-2xl p-4 border-2 ${meta.card} shadow-sm hover:shadow-md transition flex flex-col justify-between`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">{r.patientName}</h3>
                          <p className="text-[11px] text-slate-500">
                            {r.gestational_week} Mgg · TM {r.trimester ?? '-'} · {formatDate(r.visit_date)}
                          </p>
                        </div>
                        <span className={`${meta.badge} shrink-0`}>
                          <span className={`mc-dot ${meta.dot}`} />
                          {st.label.toUpperCase()}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 my-3 text-center">
                        <div className="bg-slate-50 rounded-xl p-2">
                          <span className="block text-[10px] text-slate-400 font-semibold">TD</span>
                          <span className={`text-sm font-extrabold ${sys >= 140 || (sys > 0 && sys < 90) ? 'text-rose-600' : 'text-slate-800'}`}>
                            {r.bp_systolic ?? '-'}/{r.bp_diastolic ?? '-'}
                          </span>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2">
                          <span className="block text-[10px] text-slate-400 font-semibold">DJJ</span>
                          <span className={`text-sm font-extrabold ${djj > 0 && (djj < 110 || djj > 160) ? 'text-rose-600' : 'text-slate-800'}`}>
                            {r.djj ?? '-'}
                          </span>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2">
                          <span className="block text-[10px] text-slate-400 font-semibold">Suhu</span>
                          <span className={`text-sm font-extrabold ${temp >= 37.6 ? 'text-amber-600' : 'text-slate-800'}`}>
                            {r.temperature ?? '-'}°C
                          </span>
                        </div>
                      </div>

                      {symptoms.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {symptoms.map((s) => (
                            <span key={s} className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-100 rounded-md text-[10px] font-bold">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                      {r.notes && (
                        <p className="text-[11px] text-slate-500 italic line-clamp-2">"{r.notes}"</p>
                      )}
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Update: {formatDate(r.visit_date)}</span>
                      <span className="font-bold text-teal-600">Tindak Lanjut →</span>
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
