'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { api, formatDate, type Patient, type Paginated } from '@/lib/api';
import { Button, Card, EmptyState, ErrorNote, PageHeader, Spinner } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';
import PatientFormModal from '@/components/pasien/PatientFormModal';

type ViewMode = 'card' | 'table';

const initialsOf = (name: string) =>
  name.replace(/^(Ny\.|Ibu)\s+/i, '').split(' ').slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();

const trimesterOf = (p: Patient) => p.trimester ?? (p.pregnancy_days != null ? Math.min(3, Math.floor(p.pregnancy_days / 70) + 1) : null);

export default function PasienPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [trimester, setTrimester] = useState('Semua');
  const [view, setView] = useState<ViewMode>('card');
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await api.get<Paginated<Patient>>('/pasien?page=1&limit=100');
    if (res.success && res.data) setPatients(res.data.items);
    else setError(res.error || 'Gagal memuat data pasien');
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      if (trimester !== 'Semua' && String(trimesterOf(p) ?? '') !== trimester) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.nik.includes(q) ||
        (p.phone || '').includes(q)
      );
    });
  }, [patients, query, trimester]);

  const hasFilter = query !== '' || trimester !== 'Semua';

  return (
    <DashboardLayout>
      <PageHeader
        title="Data Pasien"
        subtitle={`${patients.length} pasien terdaftar`}
        action={
          <Button onClick={() => setShowForm(true)}>
            <Icons.Plus size={14} /> Tambah Pasien
          </Button>
        }
      />

      {error && <ErrorNote message={error} />}

      {/* Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Icons.Search size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, NIK, atau telepon…"
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <select
            value={trimester}
            onChange={(e) => setTrimester(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="Semua">Semua Trimester</option>
            <option value="1">Trimester 1</option>
            <option value="2">Trimester 2</option>
            <option value="3">Trimester 3</option>
          </select>

          {hasFilter && (
            <button
              onClick={() => {
                setQuery('');
                setTrimester('Semua');
              }}
              className="text-xs font-bold text-teal-600 hover:text-teal-700 px-2 py-1"
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="mc-segment self-start md:self-auto">
          <button
            onClick={() => setView('card')}
            className={`mc-segment__btn flex items-center gap-1.5 ${view === 'card' ? 'mc-segment__btn--active' : ''}`}
          >
            <Icons.BarChart size={14} /> Kartu
          </button>
          <button
            onClick={() => setView('table')}
            className={`mc-segment__btn flex items-center gap-1.5 ${view === 'table' ? 'mc-segment__btn--active' : ''}`}
          >
            <Icons.Dashboard size={14} /> Tabel
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title={hasFilter ? 'Pasien tidak ditemukan' : 'Belum ada pasien'}
            subtitle={
              hasFilter
                ? 'Tidak ada data yang sesuai filter.'
                : 'Tambahkan pasien ibu hamil untuk mulai memantau tanda vital.'
            }
            action={
              <Button onClick={() => setShowForm(true)}>
                <Icons.Plus size={14} /> Tambah Pasien
              </Button>
            }
          />
        </Card>
      ) : view === 'card' ? (
        /* ---- CARD GRID ---- */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const weeks = p.pregnancy_days != null ? Math.floor(p.pregnancy_days / 7) : 0;
            const tri = trimesterOf(p);
            const highRisk = p.has_hypertension || p.has_diabetes;
            return (
              <Link
                key={p.id}
                href={`/pasien/${p.id}`}
                className={`bg-white rounded-2xl p-4 border-2 shadow-sm hover:shadow-md transition flex flex-col ${
                  highRisk ? 'border-rose-200' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
                  <div className={`w-11 h-11 rounded-full font-extrabold text-sm flex items-center justify-center shrink-0 border ${
                    highRisk ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-teal-50 border-teal-100 text-teal-700'
                  }`}>
                    {initialsOf(p.full_name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">{p.full_name}</h3>
                    <p className="text-[11px] text-slate-500 truncate">{p.nik}</p>
                  </div>
                  {highRisk && (
                    <span className="mc-triase mc-triase--danger shrink-0">
                      <Icons.AlertTriangle size={10} /> Risiko
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 my-3 text-center">
                  <div className="bg-slate-50 rounded-xl p-2">
                    <span className="block text-[10px] text-slate-400 font-semibold">Usia Hamil</span>
                    <span className="text-sm font-extrabold text-slate-800">{weeks}<span className="text-[10px] font-medium text-slate-400"> mgg</span></span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2">
                    <span className="block text-[10px] text-slate-400 font-semibold">Trimester</span>
                    <span className="text-sm font-extrabold text-slate-800">{tri ?? '-'}</span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2">
                    <span className="block text-[10px] text-slate-400 font-semibold">Gol. Darah</span>
                    <span className="text-sm font-extrabold text-slate-800">{p.blood_type || '-'}</span>
                  </div>
                </div>

                <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">HPL {formatDate(p.hpl)}</span>
                  <span className="font-bold text-teal-600">Detail →</span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        /* ---- TABLE VIEW ---- */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Pasien</th>
                  <th>NIK</th>
                  <th>Usia Hamil</th>
                  <th>HPL</th>
                  <th>Status</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const weeks = p.pregnancy_days != null ? Math.floor(p.pregnancy_days / 7) : 0;
                  const tri = trimesterOf(p);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-100 text-teal-700 font-extrabold text-[11px] flex items-center justify-center shrink-0">
                            {initialsOf(p.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-800 truncate">{p.full_name}</p>
                            <p className="text-[11px] text-slate-500">{p.phone || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono text-slate-600">{p.nik}</td>
                      <td>
                        <span className="font-semibold text-slate-700">{weeks} minggu</span>
                        {tri && <span className="mc-triase mc-triase--ok ml-2">TM {tri}</span>}
                      </td>
                      <td className="text-slate-600">{formatDate(p.hpl)}</td>
                      <td>
                        <span className={`mc-triase ${p.status === 'aktif' ? 'mc-triase--ok' : ''}`}>
                          {p.status}
                        </span>
                        {p.has_hypertension && <span className="mc-triase mc-triase--danger ml-1">HT</span>}
                        {p.has_diabetes && <span className="mc-triase mc-triase--warn ml-1">DM</span>}
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/pasien/${p.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-teal-500 hover:text-teal-700 transition"
                        >
                          <Icons.Eye size={14} /> Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <PatientFormModal
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
    </DashboardLayout>
  );
}
