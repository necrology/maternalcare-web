'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  api,
  formatDate,
  type Patient,
  type Paginated,
} from '@/lib/api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  PageHeader,
  Spinner,
  inputClass,
} from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';
import PatientFormModal from '@/components/pasien/PatientFormModal';

export default function PasienPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await api.get<Paginated<Patient>>('/pasien?page=1&limit=100');
    if (res.success && res.data) {
      setPatients(res.data.items);
    } else {
      setError(res.error || 'Gagal memuat data pasien');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.nik.includes(q) ||
        (p.phone || '').includes(q)
    );
  }, [patients, query]);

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

      <Card className="mb-4 p-3">
        <div className="relative">
          <Icons.Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, NIK, atau nomor telepon…"
            className={`${inputClass} pl-9`}
          />
        </div>
      </Card>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            title={query ? 'Pasien tidak ditemukan' : 'Belum ada pasien'}
            subtitle={
              query
                ? `Tidak ada hasil untuk "${query}".`
                : 'Tambahkan pasien ibu hamil untuk mulai memantau tanda-tanda vital.'
            }
            action={<Button onClick={() => setShowForm(true)}><Icons.Plus size={14} /> Tambah Pasien</Button>}
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-bold">Pasien</th>
                  <th className="px-5 py-3 font-bold">NIK</th>
                  <th className="px-5 py-3 font-bold">Usia Hamil</th>
                  <th className="px-5 py-3 font-bold">HPL</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-teal-50 border border-teal-100 text-teal-700 font-extrabold text-[11px] flex items-center justify-center shrink-0">
                          {p.full_name.split(' ').slice(0, 2).map((w) => w.charAt(0)).join('')}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">{p.full_name}</p>
                          <p className="text-[11px] text-slate-500">{p.phone || '-'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 font-mono">{p.nik}</td>
                    <td className="px-5 py-3.5">
                      {p.pregnancy_days != null ? (
                        <span className="text-xs font-semibold text-slate-700">
                          {Math.floor(p.pregnancy_days / 7)} minggu
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                      {p.trimester && (
                        <Badge tone="normal">T{p.trimester}</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{formatDate(p.hpl)}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={p.status === 'aktif' ? 'normal' : 'neutral'}>{p.status}</Badge>
                      {p.has_hypertension && <Badge tone="danger">HT</Badge>}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/pasien/${p.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Icons.Eye size={14} /> Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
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
