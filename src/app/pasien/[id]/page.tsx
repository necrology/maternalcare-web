'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import {
  api,
  formatDate,
  formatDateTime,
  clinicalStatus,
  type Monitoring,
  type Patient,
} from '@/lib/api';
import {
  Badge,
  Card,
  ErrorNote,
  Spinner,
  Button,
} from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';
import MonitoringFormModal from '@/components/monitoring/MonitoringFormModal';

export default function PatientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [visits, setVisits] = useState<Monitoring[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [p, m] = await Promise.all([
        api.get<Patient>(`/pasien/${id}`),
        api.get<Monitoring[]>(`/pasien/${id}/monitoring`),
      ]);
      if (!p.success || !p.data) {
        setError(p.error || 'Pasien tidak ditemukan');
      } else {
        setPatient(p.data);
      }
      if (m.success && Array.isArray(m.data)) setVisits(m.data);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function handleDelete() {
    if (!confirm('Yakin ingin menghapus data pasien ini? Tindakan ini tidak dapat dibatalkan.')) return;
    const res = await api.delete(`/pasien/${id}`);
    if (res.success) router.replace('/pasien');
    else setError(res.error || 'Gagal menghapus pasien');
  }

  const latest = visits[0];
  const st = clinicalStatus(latest);

  return (
    <DashboardLayout>
      <div className="flex items-center gap-2 mb-4">
        <Link href="/pasien" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-teal-700">
          <Icons.ArrowLeft size={14} /> Kembali
        </Link>
      </div>

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : !patient ? null : (
        <div className="space-y-5">
          {/* Profile header */}
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-teal-600 text-white text-xl font-extrabold flex items-center justify-center shadow-md shadow-teal-600/20">
                  {patient.full_name.split(' ').slice(0, 2).map((w) => w.charAt(0)).join('')}
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">{patient.full_name}</h1>
                  <p className="text-xs text-slate-500">
                    NIK {patient.nik} · {patient.phone || 'no telepon'}
                  </p>
                  <div className="flex gap-1.5 mt-2">
                    <Badge tone={patient.status === 'aktif' ? 'normal' : 'neutral'}>{patient.status}</Badge>
                    <Badge tone={st.tone}>{st.label}</Badge>
                    {patient.has_hypertension && <Badge tone="danger">Hipertensi</Badge>}
                    {patient.has_diabetes && <Badge tone="warn">Diabetes</Badge>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setShowForm(true)}>
                  <Icons.Plus size={14} /> Kunjungan ANC
                </Button>
                <Button variant="ghost" onClick={handleDelete}>
                  <Icons.Trash size={14} /> Hapus
                </Button>
              </div>
            </div>

            {/* Pregnancy progress */}
            {patient.pregnancy_days != null && (
              <div className="mt-5 bg-teal-50/70 rounded-2xl p-3.5 border border-teal-100">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-bold text-teal-900">Progres Kehamilan</span>
                  <span className="font-extrabold text-teal-700">
                    {Math.floor((patient.pregnancy_days || 0) / 7)} minggu
                  </span>
                </div>
                <div className="w-full bg-teal-200/60 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-600 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, ((patient.pregnancy_days || 0) / 280) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-teal-800/80 mt-2 font-medium">
                  <span>Trimester {patient.trimester ?? '-'}</span>
                  <span>HPL: <strong>{formatDate(patient.hpl)}</strong></span>
                </div>
              </div>
            )}
          </Card>

          {/* Biodata + visits */}
          <div className="grid lg:grid-cols-3 gap-5">
            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-slate-800 mb-1">Data Obstetri</h2>
              {[
                ['Gravida', String(patient.gravida)],
                ['Para', String(patient.para)],
                ['Golongan Darah', patient.blood_type || '-'],
                ['Tanggal Lahir', formatDate(patient.birth_date)],
                ['HPHT', formatDate(patient.lmp_date)],
                ['HPL', formatDate(patient.hpl)],
                ['Alamat', patient.address || '-'],
                ['Kontak Darurat', `${patient.emergency_contact || '-'}${patient.emergency_phone ? ` · ${patient.emergency_phone}` : ''}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 text-xs border-b border-slate-50 pb-2 last:border-0">
                  <span className="text-slate-500 font-medium">{k}</span>
                  <span className="text-slate-800 font-bold text-right">{v}</span>
                </div>
              ))}
            </Card>

            <Card className="lg:col-span-2 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800">Riwayat Kunjungan ANC</h2>
                  <p className="text-[11px] text-slate-500">{visits.length} kunjungan tercatat</p>
                </div>
              </div>

              {visits.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Belum ada kunjungan. Tambahkan kunjungan ANC pertama.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {visits.map((v) => {
                    const s = clinicalStatus(v);
                    return (
                      <div key={v.id} className="px-5 py-3.5">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-slate-800">
                            {formatDate(v.visit_date)} · UK {v.gestational_week} minggu
                          </span>
                          <Badge tone={s.tone}>{s.label}</Badge>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-[11px]">
                          <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                            <span className="text-slate-400 block text-[10px]">Tekanan Darah</span>
                            <span className="font-bold text-slate-700">{v.bp_systolic ?? '-'}/{v.bp_diastolic ?? '-'} mmHg</span>
                          </div>
                          <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                            <span className="text-slate-400 block text-[10px]">Nadi</span>
                            <span className="font-bold text-slate-700">{v.heart_rate ?? '-'} bpm</span>
                          </div>
                          <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                            <span className="text-slate-400 block text-[10px]">Suhu / SpO₂</span>
                            <span className="font-bold text-slate-700">{v.temperature ?? '-'}°C / {v.spo2 ?? '-'}%</span>
                          </div>
                          <div className="bg-slate-50 rounded-lg px-2 py-1.5">
                            <span className="text-slate-400 block text-[10px]">DJJ</span>
                            <span className="font-bold text-slate-700">{v.djj ?? '-'} bpm</span>
                          </div>
                        </div>
                        {v.symptoms && (
                          <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1 mt-2">
                            Keluhan: {v.symptoms}
                          </p>
                        )}
                        {v.notes && (
                          <p className="text-[11px] text-slate-500 mt-1">Catatan: {v.notes}</p>
                        )}
                        <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(v.created_at)}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {showForm && patient && (
        <MonitoringFormModal
          patientId={patient.id}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }}
        />
      )}
    </DashboardLayout>
  );
}
