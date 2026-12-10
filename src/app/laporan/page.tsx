'use client';

import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { api, formatDate, type DashboardStats, type Patient, type Paginated } from '@/lib/api';
import { Card, ErrorNote, PageHeader, Spinner } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

export default function LaporanPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, p] = await Promise.all([
        api.get<DashboardStats>('/dashboard/stats'),
        api.get<Paginated<Patient>>('/pasien?page=1&limit=100'),
      ]);
      if (s.success) setStats(s.data ?? null);
      if (p.success && p.data) setPatients(p.data.items);
      else setError(p.error || 'Gagal memuat laporan');
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const trimesterCount = {
    1: patients.filter((p) => p.trimester === 1).length,
    2: patients.filter((p) => p.trimester === 2).length,
    3: patients.filter((p) => p.trimester === 3).length,
  };
  const totalTri = trimesterCount[1] + trimesterCount[2] + trimesterCount[3];
  const ht = patients.filter((p) => p.has_hypertension).length;
  const dm = patients.filter((p) => p.has_diabetes).length;

  return (
    <DashboardLayout>
      <div className="no-print">
        <PageHeader
          title="Laporan"
          subtitle="Rekap data pasien dan kehamilan"
          action={
            <button
              onClick={() => window.print()}
              className="mc-btn mc-btn--ghost"
            >
              <Icons.Printer size={14} /> Cetak
            </button>
          }
        />
      </div>

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          {/* Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: 'Total Pasien', value: stats?.total_active_patients ?? patients.length, icon: <Icons.Users size={16} />, tone: 'teal' },
              { label: 'Hamil Bulan Ini', value: stats?.pregnant_this_month ?? 0, icon: <Icons.Pregnant size={16} />, tone: 'emerald' },
              { label: 'Risiko Tinggi', value: stats?.high_risk_patients ?? 0, icon: <Icons.AlertTriangle size={16} />, tone: 'rose' },
              { label: 'Kepatuhan ANC', value: `${Math.round(stats?.avg_visit_compliance_rate ?? 0)}%`, icon: <Icons.Activity size={16} />, tone: 'amber' },
            ].map((k) => {
              const toneMap: Record<string, string> = {
                teal: 'bg-teal-50 text-teal-600',
                emerald: 'bg-emerald-50 text-emerald-600',
                rose: 'bg-rose-50 text-rose-600',
                amber: 'bg-amber-50 text-amber-600',
              };
              return (
                <div key={k.label} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">{k.label}</span>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${toneMap[k.tone]}`}>
                      {k.icon}
                    </div>
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900 mt-2">{k.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Trimester distribution */}
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-slate-800 mb-4">Distribusi Trimester</h2>
              <div className="space-y-4">
                {([1, 2, 3] as const).map((t) => {
                  const n = trimesterCount[t];
                  const pct = totalTri ? Math.round((n / totalTri) * 100) : 0;
                  const colors = ['bg-teal-600', 'bg-emerald-500', 'bg-sky-500'];
                  return (
                    <div key={t}>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                        <span>Trimester {t}</span>
                        <span>{n} pasien ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div className={`${colors[t - 1]} h-full rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Risk breakdown */}
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-slate-800 mb-4">Risiko &amp; Komorbid</h2>
              <div className="space-y-2.5">
                {[
                  { label: 'Hipertensi', value: ht, tone: 'mc-triase--danger', icon: <Icons.AlertTriangle size={13} /> },
                  { label: 'Diabetes', value: dm, tone: 'mc-triase--warn', icon: <Icons.Activity size={13} /> },
                  { label: 'Total Risiko Tinggi', value: stats?.high_risk_patients ?? 0, tone: 'mc-triase--danger', icon: <Icons.Bell size={13} /> },
                ].map((r, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <span className="text-xs text-slate-600 font-medium flex items-center gap-2">
                      {r.icon} {r.label}
                    </span>
                    <span className={`mc-triase ${r.tone}`}>{r.value}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Patient table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-800">Daftar Pasien</h2>
              <span className="text-[11px] text-slate-400">{patients.length} data</span>
            </div>
            <div className="overflow-x-auto">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>NIK</th>
                    <th>Usia Hamil</th>
                    <th>HPL</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => {
                    const weeks = p.pregnancy_days != null ? Math.floor(p.pregnancy_days / 7) : 0;
                    return (
                      <tr key={p.id}>
                        <td className="font-bold text-slate-800">{p.full_name}</td>
                        <td className="font-mono text-slate-600">{p.nik}</td>
                        <td className="text-slate-600">{weeks} mgg</td>
                        <td className="text-slate-600">{formatDate(p.hpl)}</td>
                        <td>
                          <span className={`mc-triase ${p.status === 'aktif' ? 'mc-triase--ok' : ''}`}>{p.status}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
