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
} from '@/lib/api';
import { Badge, Card, EmptyState, ErrorNote, PageHeader, Spinner, StatCard } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

type Filter = 'Semua' | 'Normal' | 'Waspada' | 'Bahaya';

interface Row extends Monitoring {
  patientName: string;
}

export default function MonitoringPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('Semua');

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
          if (m.success && Array.isArray(m.data)) {
            return m.data.map((v) => ({ ...v, patientName: pt.full_name }));
          }
          return [];
        })
      );
      const merged = lists.flat().sort(
        (a, b) => new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime()
      );
      setRows(merged);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { Normal: 0, Waspada: 0, Bahaya: 0 };
    rows.forEach((r) => {
      const s = clinicalStatus(r);
      if (s.tone === 'danger') c.Bahaya++;
      else if (s.tone === 'warn') c.Waspada++;
      else c.Normal++;
    });
    return c;
  }, [rows]);

  const filtered = useMemo(
    () => (filter === 'Semua' ? rows : rows.filter((r) => clinicalStatus(r).label === filter)),
    [rows, filter]
  );

  return (
    <DashboardLayout>
      <PageHeader
        title="Monitoring ANC"
        subtitle="Seluruh catatan kunjungan tanda-tanda vital"
      />

      {error && <ErrorNote message={error} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <StatCard label="Total Kunjungan" value={rows.length} active={filter === 'Semua'} onClick={() => setFilter('Semua')} />
        <StatCard label="Normal" value={counts.Normal} tone="normal" active={filter === 'Normal'} onClick={() => setFilter('Normal')} />
        <StatCard label="Waspada" value={counts.Waspada} tone="warn" active={filter === 'Waspada'} onClick={() => setFilter('Waspada')} />
        <StatCard label="Bahaya" value={counts.Bahaya} tone="danger" active={filter === 'Bahaya'} onClick={() => setFilter('Bahaya')} />
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="Tidak ada kunjungan"
            subtitle={filter === 'Semua' ? 'Belum ada kunjungan ANC tercatat.' : `Tidak ada kunjungan berstatus ${filter}.`}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-bold">Tanggal</th>
                  <th className="px-5 py-3 font-bold">Pasien</th>
                  <th className="px-5 py-3 font-bold">UK</th>
                  <th className="px-5 py-3 font-bold">TD</th>
                  <th className="px-5 py-3 font-bold">Nadi</th>
                  <th className="px-5 py-3 font-bold">Suhu/SpO₂</th>
                  <th className="px-5 py-3 font-bold">DJJ</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const s = clinicalStatus(r);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 text-xs font-semibold text-slate-700">{formatDate(r.visit_date)}</td>
                      <td className="px-5 py-3 text-xs text-slate-700">{r.patientName}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.gestational_week} mgg</td>
                      <td className="px-5 py-3 text-xs font-mono text-slate-700">{r.bp_systolic ?? '-'}/{r.bp_diastolic ?? '-'}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.heart_rate ?? '-'}</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.temperature ?? '-'}° / {r.spo2 ?? '-'}%</td>
                      <td className="px-5 py-3 text-xs text-slate-600">{r.djj ?? '-'}</td>
                      <td className="px-5 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/pasien/${r.patient_id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <Icons.Eye size={14} /> Pasien
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </DashboardLayout>
  );
}
