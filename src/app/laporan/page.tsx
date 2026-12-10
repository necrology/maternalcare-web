'use client';

import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { api, formatDate, type DashboardStats, type Patient, type Paginated } from '@/lib/api';
import { Badge, Card, ErrorNote, PageHeader, Spinner } from '@/components/common/ui';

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

  useEffect(() => { load(); }, [load]);

  function print() {
    window.print();
  }

  const trimesterCount = {
    1: patients.filter((p) => p.trimester === 1).length,
    2: patients.filter((p) => p.trimester === 2).length,
    3: patients.filter((p) => p.trimester === 3).length,
  };

  return (
    <DashboardLayout>
      <div className="print:hidden">
        <PageHeader
          title="Laporan"
          subtitle="Rekap data pasien dan kehamilan"
          action={
            <button onClick={print} className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition">
              Cetak
            </button>
          }
        />
      </div>

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              ['Total Pasien', stats?.total_active_patients ?? patients.length],
              ['Hamil Bulan Ini', stats?.pregnant_this_month ?? 0],
              ['Risiko Tinggi', stats?.high_risk_patients ?? 0],
              ['Kepatuhan ANC', `${Math.round(stats?.avg_visit_compliance_rate ?? 0)}%`],
            ].map(([label, value]) => (
              <Card key={String(label)} className="p-4">
                <p className="text-xs font-bold text-slate-500">{label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{value}</p>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-slate-800 mb-4">Distribusi Trimester</h2>
              <div className="space-y-3">
                {([1, 2, 3] as const).map((t) => {
                  const n = trimesterCount[t];
                  const pct = patients.length ? Math.round((n / patients.length) * 100) : 0;
                  return (
                    <div key={t}>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                        <span>Trimester {t}</span>
                        <span>{n} pasien ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div className="bg-teal-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-slate-800 mb-4">Risiko &amp; Komorbid</h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-slate-500 font-medium">Hipertensi</span>
                  <span className="font-bold text-slate-800">{patients.filter((p) => p.has_hypertension).length}</span>
                </div>
                <div className="flex justify-between border-b border-slate-50 pb-2">
                  <span className="text-slate-500 font-medium">Diabetes</span>
                  <span className="font-bold text-slate-800">{patients.filter((p) => p.has_diabetes).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Total Risiko Tinggi</span>
                  <span className="font-bold text-rose-600">{stats?.high_risk_patients ?? 0}</span>
                </div>
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-800">Daftar Pasien</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3 font-bold">Nama</th>
                    <th className="px-5 py-3 font-bold">NIK</th>
                    <th className="px-5 py-3 font-bold">Usia Hamil</th>
                    <th className="px-5 py-3 font-bold">HPL</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 text-xs font-bold text-slate-800">{p.full_name}</td>
                      <td className="px-5 py-3 text-xs font-mono text-slate-600">{p.nik}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {p.pregnancy_days != null ? `${Math.floor(p.pregnancy_days / 7)} mgg` : '-'}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">{formatDate(p.hpl)}</td>
                      <td className="px-5 py-3"><Badge tone="normal">{p.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
