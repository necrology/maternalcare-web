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
  type TriaseLabel,
} from '@/lib/api';
import { Card, ErrorNote, PageHeader, Spinner } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface PatientCard {
  patient: Patient;
  latest?: Monitoring;
  status: TriaseLabel;
  tone: 'normal' | 'warn' | 'danger';
  visitCount: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [cards, setCards] = useState<PatientCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, p] = await Promise.all([
        api.get<DashboardStats>('/dashboard/stats'),
        api.get<Paginated<Patient>>('/pasien?page=1&limit=50'),
      ]);
      if (s.success) setStats(s.data ?? null);
      if (!p.success || !p.data) {
        setError(p.error || 'Gagal memuat data pasien');
        return;
      }

      const built = await Promise.all(
        p.data.items.map(async (pt): Promise<PatientCard> => {
          const m = await api.get<Monitoring[]>(`/pasien/${pt.id}/monitoring`);
          const visits = m.success && Array.isArray(m.data) ? m.data : [];
          const latest = visits[0];
          const st = clinicalStatus(latest);
          return {
            patient: pt,
            latest,
            status: st.label,
            tone: st.tone,
            visitCount: visits.length,
          };
        })
      );
      setCards(built);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { Merah: 0, Kuning: 0, Hijau: 0 } as Record<TriaseLabel, number>;
    cards.forEach((x) => {
      c[x.status] += 1;
    });
    return c;
  }, [cards]);

  const urgent = useMemo(() => cards.filter((x) => x.status === 'Merah'), [cards]);
  const recent = useMemo(
    () =>
      cards
        .filter((x) => x.latest)
        .sort(
          (a, b) =>
            new Date(b.latest!.visit_date).getTime() - new Date(a.latest!.visit_date).getTime()
        )
        .slice(0, 6),
    [cards]
  );

  return (
    <DashboardLayout>
      <PageHeader
        title="Dashboard"
        subtitle="Ringkasan pemantauan tanda vital ibu hamil"
        action={
          <Link
            href="/pasien"
            className="mc-btn mc-btn--primary no-print"
          >
            <Icons.Plus size={14} /> Kelola Pasien
          </Link>
        }
      />

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-5">
          {/* Urgent banner */}
          {urgent.length > 0 && (
            <Link
              href="/monitoring"
              className="block bg-rose-600 text-white rounded-2xl p-4 shadow-md shadow-rose-600/20 hover:bg-rose-700 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Icons.AlertTriangle size={22} />
                </div>
                <div className="flex-1">
                  <h2 className="text-sm font-extrabold">
                    {urgent.length} pasien dalam status MERAH (Bahaya)
                  </h2>
                  <p className="text-xs text-rose-100 mt-0.5">
                    {urgent.map((x) => x.patient.full_name).slice(0, 3).join(', ')}
                    {urgent.length > 3 ? ` dan ${urgent.length - 3} lainnya` : ''}
                  </p>
                </div>
                <Icons.ChevronRight size={18} className="shrink-0 opacity-80" />
              </div>
            </Link>
          )}

          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="text-left bg-white p-4 rounded-2xl border-2 border-teal-500 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">Total Pasien</span>
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <Icons.Users size={16} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-900">
                  {stats?.total_active_patients ?? cards.length}
                </span>
                <span className="text-xs text-slate-400 font-medium">ibu hamil aktif</span>
              </div>
            </div>

            <div className="text-left bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-600 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> MERAH
                </span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Icons.AlertTriangle size={16} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-rose-600">{counts.Merah}</span>
                <span className="text-xs text-rose-500/80 font-medium">bahaya</span>
              </div>
            </div>

            <div className="text-left bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-600 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> KUNING
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Icons.Clock size={16} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-amber-600">{counts.Kuning}</span>
                <span className="text-xs text-amber-600/80 font-medium">waspada</span>
              </div>
            </div>

            <div className="text-left bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> HIJAU
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Icons.Check size={16} />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-emerald-600">{counts.Hijau}</span>
                <span className="text-xs text-emerald-600/80 font-medium">normal</span>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-5 gap-5">
            {/* Patient cards */}
            <Card className="lg:col-span-3 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800">Pemantauan Pasien</h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">Status berdasarkan kunjungan terakhir</p>
                </div>
                <Link href="/pasien" className="text-xs font-bold text-teal-700 hover:text-teal-800">
                  Lihat semua →
                </Link>
              </div>

              {cards.length === 0 ? (
                <div className="py-14 text-center">
                  <p className="text-sm font-bold text-slate-700">Belum ada pasien</p>
                  <p className="text-xs text-slate-500 mt-1">Tambahkan pasien untuk mulai memantau.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {cards.map(({ patient: p, latest, status, tone, visitCount }) => {
                    const weeks = p.pregnancy_days != null ? Math.floor(p.pregnancy_days / 7) : 0;
                    const bpWarn = (latest?.bp_systolic ?? 0) >= 140 || ((latest?.bp_systolic ?? 0) > 0 && (latest?.bp_systolic ?? 0) < 90);
                    const djjWarn = (latest?.djj ?? 0) > 0 && ((latest?.djj ?? 0) < 110 || (latest?.djj ?? 0) > 160);

                    return (
                      <Link
                        key={p.id}
                        href={`/pasien/${p.id}`}
                        className="block px-5 py-3.5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-10 h-10 rounded-full font-extrabold text-xs flex items-center justify-center shrink-0 border ${
                            tone === 'danger'
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : tone === 'warn'
                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                              : 'bg-teal-50 border-teal-100 text-teal-700'
                          }`}>
                            {p.full_name.replace(/^(Ny\.|Ibu)\s+/i, '').split(' ').slice(0, 2).map((w) => w.charAt(0)).join('')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-800 truncate">{p.full_name}</p>
                            <p className="text-[11px] text-slate-500">
                              {weeks} mgg · TM {p.trimester ?? '-'} · {visitCount} kunjungan
                            </p>
                          </div>
                          <span className={`mc-triase shrink-0 ${
                            tone === 'danger' ? 'mc-triase--danger' : tone === 'warn' ? 'mc-triase--warn' : 'mc-triase--ok'
                          }`}>
                            <span className={`mc-dot ${tone === 'danger' ? 'mc-dot--danger' : tone === 'warn' ? 'mc-dot--warn' : 'mc-dot--ok'}`} />
                            {status.toUpperCase()}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 ml-[52px] text-center">
                          <div className="bg-slate-50 rounded-lg py-1.5">
                            <span className="block text-[9px] text-slate-400 font-semibold">TD</span>
                            <span className={`text-[11px] font-extrabold ${bpWarn ? 'text-rose-600' : 'text-slate-700'}`}>
                              {latest?.bp_systolic ?? '-'}/{latest?.bp_diastolic ?? '-'}
                            </span>
                          </div>
                          <div className="bg-slate-50 rounded-lg py-1.5">
                            <span className="block text-[9px] text-slate-400 font-semibold">DJJ</span>
                            <span className={`text-[11px] font-extrabold ${djjWarn ? 'text-rose-600' : 'text-slate-700'}`}>
                              {latest?.djj ?? '-'}
                            </span>
                          </div>
                          <div className="bg-slate-50 rounded-lg py-1.5">
                            <span className="block text-[9px] text-slate-400 font-semibold">Suhu</span>
                            <span className={`text-[11px] font-extrabold ${(latest?.temperature ?? 0) >= 37.6 ? 'text-amber-600' : 'text-slate-700'}`}>
                              {latest?.temperature ?? '-'}°
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Recent visits */}
            <Card className="lg:col-span-2 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-extrabold text-slate-800">Kunjungan Terbaru</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">Aktivitas pemantauan terkini</p>
              </div>
              {recent.length === 0 ? (
                <div className="py-14 text-center text-xs text-slate-500">Belum ada kunjungan.</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recent.map(({ patient: p, latest }) => {
                    const st = clinicalStatus(latest);
                    return (
                      <li key={`${p.id}-${latest!.id}`} className="px-5 py-3">
                        <Link href={`/pasien/${p.id}`} className="block hover:opacity-80 transition">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700 truncate">{p.full_name}</span>
                            <span className={`mc-triase shrink-0 ${
                              st.tone === 'danger' ? 'mc-triase--danger' : st.tone === 'warn' ? 'mc-triase--warn' : 'mc-triase--ok'
                            }`}>
                              {st.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {formatDate(latest!.visit_date)} · {latest!.gestational_week} mgg
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            TD {latest!.bp_systolic ?? '-'}/{latest!.bp_diastolic ?? '-'} · DJJ {latest!.djj ?? '-'}
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          {/* Quick actions */}
          <div className="no-print grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { href: '/pasien', label: 'Data Pasien', icon: <Icons.Users size={18} /> },
              { href: '/monitoring', label: 'Monitoring ANC', icon: <Icons.Activity size={18} /> },
              { href: '/laporan', label: 'Laporan', icon: <Icons.BarChart size={18} /> },
              { href: '/profile', label: 'Pengaturan', icon: <Icons.Settings size={18} /> },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex items-center gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:shadow-sm transition"
              >
                <span className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  {a.icon}
                </span>
                <span className="text-xs font-bold text-slate-700">{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
