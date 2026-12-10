'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  api,
  formatDate,
  clinicalStatus,
  type DashboardStats,
  type Patient,
  type Monitoring,
  type Paginated,
} from '@/lib/api';
import {
  Badge,
  Card,
  ErrorNote,
  PageHeader,
  Spinner,
  StatCard,
} from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [visits, setVisits] = useState<Monitoring[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, p] = await Promise.all([
        api.get<DashboardStats>('/dashboard/stats'),
        api.get<Paginated<Patient>>('/pasien?page=1&limit=5'),
      ]);
      if (s.success) setStats(s.data ?? null);
      if (p.success && p.data) {
        setPatients(p.data.items);
        // Gather latest visits for the listed patients (bounded fan-out).
        const lists = await Promise.all(
          p.data.items.slice(0, 4).map((pt) =>
            api.get<Monitoring[]>(`/pasien/${pt.id}/monitoring`)
          )
        );
        const all: Monitoring[] = [];
        lists.forEach((r) => {
          if (r.success && Array.isArray(r.data) && r.data.length > 0) all.push(r.data[0]);
        });
        setVisits(all);
      } else if (!p.success) {
        setError(p.error || 'Gagal memuat data pasien');
      }
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const alerts = useMemo(
    () => visits.filter((m) => clinicalStatus(m).tone !== 'normal').length,
    [visits]
  );

  return (
    <DashboardLayout>
      <PageHeader
        title="Dashboard"
        subtitle="Ringkasan pemantauan ibu hamil"
        action={
          <Link
            href="/pasien"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition"
          >
            <Icons.Plus size={14} /> Pasien Baru
          </Link>
        }
      />

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard
              label="Total Pasien Aktif"
              value={stats?.total_active_patients ?? patients.length}
              hint="ibu hamil"
              active
            />
            <StatCard
              label="Normal"
              value={Math.max(0, visits.length - alerts)}
              hint="dari sampel terkini"
              tone="normal"
            />
            <StatCard
              label="Waspada / Bahaya"
              value={alerts}
              hint="perlu tindak lanjut"
              tone={alerts > 0 ? 'danger' : 'neutral'}
            />
            <StatCard
              label="Kepatuhan ANC"
              value={`${Math.round(stats?.avg_visit_compliance_rate ?? 0)}%`}
              hint="rata-rata"
              tone="normal"
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-800">Pasien Terbaru</h2>
                <Link href="/pasien" className="text-xs font-bold text-teal-700 hover:text-teal-800">
                  Lihat semua →
                </Link>
              </div>

              {patients.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Belum ada pasien terdaftar.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {patients.map((p) => {
                    const tri = p.trimester ?? 1;
                    return (
                      <Link
                        key={p.id}
                        href={`/pasien/${p.id}`}
                        className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 text-teal-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                          {p.full_name.split(' ').slice(0, 2).map((w) => w.charAt(0)).join('')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-800 truncate">{p.full_name}</p>
                          <p className="text-[11px] text-slate-500">
                            NIK {p.nik} · {p.phone || 'tanpa telepon'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <Badge tone="normal">Trimester {tri}</Badge>
                          <p className="text-[10px] text-slate-400 mt-1">
                            HPL {formatDate(p.hpl)}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-800">Status TTV Terkini</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">Berdasarkan kunjungan terakhir</p>
              </div>
              {visits.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Belum ada data kunjungan.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {visits.map((v) => {
                    const st = clinicalStatus(v);
                    return (
                      <li key={v.id} className="px-5 py-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">
                            Pasien #{v.patient_id}
                          </span>
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {v.bp_systolic ?? '-'}/{v.bp_diastolic ?? '-'} mmHg · Suhu{' '}
                          {v.temperature ?? '-'}°C · SpO₂ {v.spo2 ?? '-'}%
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
