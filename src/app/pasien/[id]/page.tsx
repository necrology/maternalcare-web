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
  meanArterialPressure,
  type Monitoring,
  type Patient,
} from '@/lib/api';
import { Card, ErrorNote, Spinner, Button } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';
import MonitoringFormModal from '@/components/monitoring/MonitoringFormModal';
import ResetPasswordModal from '@/components/pasien/ResetPasswordModal';

const STATUS_CARD: Record<string, { wrap: string; iconBox: string; title: string; desc: string }> = {
  Merah: {
    wrap: 'bg-rose-50 border-rose-200 text-rose-900',
    iconBox: 'bg-rose-600 text-white',
    title: 'BAHAYA / DARURAT',
    desc: 'Terdeteksi tanda bahaya kehamilan. Segera hubungi Bidan atau ke IGD terdekat.',
  },
  Kuning: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-900',
    iconBox: 'bg-amber-500 text-white',
    title: 'WASPADA (PANTAU)',
    desc: 'Ada parameter di luar rentang ideal. Istirahat cukup, ulangi pengukuran, konsultasikan dengan bidan.',
  },
  Hijau: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    iconBox: 'bg-emerald-600 text-white',
    title: 'NORMAL / STABIL',
    desc: 'Seluruh tanda-tanda vital ibu dan denyut jantung janin dalam batas normal.',
  },
};

const TRIMESTER_LABEL = (w: number) => (w <= 13 ? 'Trimester 1' : w <= 26 ? 'Trimester 2' : 'Trimester 3');
const initialsOf = (name: string) =>
  name.replace(/^(Ny\.|Ibu)\s+/i, '').split(' ').map((w) => w.charAt(0)).join('').substring(0, 2).toUpperCase();

export default function PatientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [visits, setVisits] = useState<Monitoring[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [tab, setTab] = useState<'beranda' | 'riwayat' | 'profil'>('beranda');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [p, m] = await Promise.all([
        api.get<Patient>(`/pasien/${id}`),
        api.get<Monitoring[]>(`/pasien/${id}/monitoring`),
      ]);
      if (!p.success || !p.data) setError(p.error || 'Pasien tidak ditemukan');
      else setPatient(p.data);
      if (m.success && Array.isArray(m.data)) setVisits(m.data);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete() {
    if (!confirm('Yakin ingin menghapus data pasien ini?')) return;
    const res = await api.delete(`/pasien/${id}`);
    if (res.success) router.replace('/pasien');
    else setError(res.error || 'Gagal menghapus pasien');
  }

  const latest = visits[0];
  const st = clinicalStatus(latest);
  const cfg = STATUS_CARD[st.label];
  const map = meanArterialPressure(latest?.bp_systolic, latest?.bp_diastolic);

  const weeks = patient?.pregnancy_days != null ? Math.floor(patient.pregnancy_days / 7) : 0;

  return (
    <DashboardLayout>
      <div className="no-print flex items-center gap-2 mb-4">
        <Link href="/pasien" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-teal-700">
          <Icons.ArrowLeft size={14} /> Kembali
        </Link>
      </div>

      {error && <ErrorNote message={error} />}

      {loading ? (
        <Spinner />
      ) : !patient ? null : (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Patient quick banner */}
          <button
            onClick={() => setTab('profil')}
            className="w-full bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between text-left transition hover:shadow"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 font-extrabold text-sm">
                {initialsOf(patient.full_name)}
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">{patient.full_name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  NIK {patient.nik} • Kehamilan <span className="font-bold text-teal-700">{weeks} Minggu</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-teal-600 bg-teal-50 px-2.5 py-1 rounded-full">
              Profil <Icons.ChevronRight size={14} />
            </div>
          </button>

          {/* Tabs */}
          <div className="mc-segment w-full">
            {(['beranda', 'riwayat', 'profil'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`mc-segment__btn flex-1 capitalize ${tab === t ? 'mc-segment__btn--active' : ''}`}
              >
                {t === 'riwayat' ? 'Riwayat' : t === 'profil' ? 'Data Diri' : 'Beranda'}
              </button>
            ))}
          </div>

          {/* ---------- BERANDA ---------- */}
          {tab === 'beranda' && (
            <div className="space-y-4">
              {/* Dynamic clinical status card */}
              <div className={`rounded-3xl p-4 border shadow-sm transition-all ${cfg.wrap}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                      Status Kondisi Terkini
                    </span>
                    <h3 className="text-lg font-extrabold mt-0.5">{cfg.title}</h3>
                    <p className="text-xs mt-1.5 leading-relaxed opacity-90">{cfg.desc}</p>
                  </div>
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${cfg.iconBox}`}>
                    {st.label === 'Merah' ? <Icons.AlertTriangle size={22} /> : st.label === 'Kuning' ? <Icons.Clock size={22} /> : <Icons.Check size={22} />}
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-black/5 flex items-center justify-between gap-2 text-[11px] font-medium opacity-80">
                  <span>Update: {latest ? formatDate(latest.visit_date) : '-'}</span>
                  <span className="font-semibold truncate max-w-[60%] text-right">
                    {map > 0 && `MAP ${map.toFixed(0)} · `}
                    {(latest?.symptoms || '').trim() ? `Keluhan: ${latest!.symptoms}` : 'Tanpa keluhan'}
                  </span>
                </div>
              </div>

              {/* Latest vitals grid */}
              <div>
                <div className="flex items-center justify-between mb-2 px-1">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tanda Vital Terakhir</h3>
                  <span className="text-[10px] text-slate-400 font-medium">Kunjungan terbaru</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Tekanan Darah', val: `${latest?.bp_systolic ?? '-'}/${latest?.bp_diastolic ?? '-'}`, unit: 'mmHg', warn: (latest?.bp_systolic ?? 0) >= 140 || (latest?.bp_systolic ?? 0) < 90 },
                    { label: 'DJJ (Janin)', val: latest?.djj ?? '-', unit: 'bpm', warn: (latest?.djj ?? 0) > 0 && ((latest?.djj ?? 0) < 110 || (latest?.djj ?? 0) > 160) },
                    { label: 'Nadi Ibu', val: latest?.heart_rate ?? '-', unit: 'bpm', warn: (latest?.heart_rate ?? 0) > 100 || (latest?.heart_rate ?? 0) < 60 },
                    { label: 'Suhu Tubuh', val: latest?.temperature ?? '-', unit: '°C', warn: (latest?.temperature ?? 0) >= 37.6 },
                    { label: 'SpO₂', val: latest?.spo2 ?? '-', unit: '%', warn: (latest?.spo2 ?? 100) < 96 },
                    { label: 'Laju Napas', val: latest?.respiratory_rate ?? '-', unit: 'x/mnt', warn: (latest?.respiratory_rate ?? 0) > 24 || (latest?.respiratory_rate ?? 0) < 12 },
                  ].map((c) => (
                    <div key={c.label} className={`bg-white p-3.5 rounded-2xl border shadow-sm ${c.warn ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-100'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-semibold text-slate-500">{c.label}</span>
                        <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${c.warn ? 'bg-rose-50 text-rose-500' : 'bg-teal-50 text-teal-600'}`}>
                          <Icons.Activity size={13} />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className={`text-lg font-extrabold ${c.warn ? 'text-rose-600' : 'text-slate-800'}`}>{c.val}</span>
                        <span className="text-[11px] font-medium text-slate-400">{c.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="no-print flex gap-2">
                <Button onClick={() => setShowForm(true)}>
                  <Icons.Plus size={14} /> Input TTV
                </Button>
                <Button variant="ghost" onClick={() => setShowReset(true)}>
                  <Icons.Key size={14} /> Atur Sandi
                </Button>
                <Button variant="ghost" onClick={handleDelete}>
                  <Icons.Trash size={14} /> Hapus
                </Button>
              </div>
            </div>
          )}

          {/* ---------- RIWAYAT ---------- */}
          {tab === 'riwayat' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-semibold text-slate-500">
                  Menampilkan {visits.length} catatan
                </p>
                <span className="text-[10px] text-teal-600 font-semibold">Ketuk kartu untuk detail</span>
              </div>

              {visits.length === 0 ? (
                <Card>
                  <div className="py-12 text-center text-xs text-slate-500">
                    Belum ada riwayat kunjungan.
                  </div>
                </Card>
              ) : (
                visits.map((v) => {
                  const s = clinicalStatus(v);
                  const symptoms = (v.symptoms || '').split(',').map((x) => x.trim()).filter(Boolean);
                  return (
                    <div key={v.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                      <div className="flex items-center justify-between pb-2.5 border-b border-slate-50">
                        <div className="flex items-center gap-2">
                          <Icons.Clock size={14} className="text-slate-400" />
                          <span className="text-xs font-bold text-slate-700">
                            {formatDate(v.visit_date)} • UK {v.gestational_week} mgg
                          </span>
                        </div>
                        <span className={`mc-triase ${s.tone === 'danger' ? 'mc-triase--danger' : s.tone === 'warn' ? 'mc-triase--warn' : 'mc-triase--ok'}`}>
                          {s.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                        <div className="bg-slate-50 rounded-xl p-2">
                          <p className="text-[10px] text-slate-400 font-medium">TD (mmHg)</p>
                          <p className="text-xs font-extrabold text-slate-800 mt-0.5">{v.bp_systolic ?? '-'}/{v.bp_diastolic ?? '-'}</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2">
                          <p className="text-[10px] text-slate-400 font-medium">DJJ (bpm)</p>
                          <p className="text-xs font-extrabold text-slate-800 mt-0.5">{v.djj ?? '-'}</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2">
                          <p className="text-[10px] text-slate-400 font-medium">Nadi / Suhu</p>
                          <p className="text-xs font-extrabold text-slate-800 mt-0.5">{v.heart_rate ?? '-'} / {v.temperature ?? '-'}°</p>
                        </div>
                      </div>

                      {symptoms.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {symptoms.map((x) => (
                            <span key={x} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 border border-rose-100">
                              {x}
                            </span>
                          ))}
                        </div>
                      )}
                      {v.notes && <p className="text-[11px] text-slate-500 mt-2 italic line-clamp-2">"{v.notes}"</p>}
                      <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(v.created_at)}</p>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ---------- PROFIL ---------- */}
          {tab === 'profil' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm text-center">
                <div className="w-20 h-20 rounded-full bg-linear-to-br from-teal-500 to-emerald-600 text-white text-2xl font-extrabold flex items-center justify-center mx-auto shadow-md">
                  {initialsOf(patient.full_name)}
                </div>
                <h2 className="text-lg font-extrabold text-slate-800 mt-3">{patient.full_name}</h2>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  Kehamilan G{patient.gravida}P{patient.para} • Gol. Darah {patient.blood_type || '-'}
                </p>

                <div className="mt-4 bg-teal-50/80 rounded-2xl p-3.5 text-left border border-teal-100">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-bold text-teal-900">Progres Kehamilan</span>
                    <span className="font-extrabold text-teal-700">{weeks} / 40 Minggu</span>
                  </div>
                  <div className="w-full bg-teal-200/60 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-teal-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.round((weeks / 40) * 100))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-teal-800/80 mt-2 font-medium">
                    <span>{TRIMESTER_LABEL(weeks)}</span>
                    <span>HPL: <strong>{formatDate(patient.hpl)}</strong></span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100">
                {[
                  { icon: <Icons.Users size={16} />, label: 'Nama Lengkap', value: patient.full_name },
                  { icon: <Icons.Calendar size={16} />, label: 'Tanggal Lahir', value: formatDate(patient.birth_date) },
                  { icon: <Icons.Dashboard size={16} />, label: 'Alamat Domisili', value: patient.address || '-' },
                  { icon: <Icons.Bell size={16} />, label: 'Kontak Darurat', value: `${patient.emergency_contact || '-'}${patient.emergency_phone ? ` · ${patient.emergency_phone}` : ''}` },
                ].map((row, i) => (
                  <div key={i} className="p-3.5 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-teal-600 shrink-0">
                      {row.icon}
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 font-medium">{row.label}</p>
                      <p className="text-sm font-bold text-slate-800 leading-snug">{row.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100">
                {[
                  ['Gravida', patient.gravida],
                  ['Para', patient.para],
                  ['HPHT', formatDate(patient.lmp_date)],
                  ['HPL', formatDate(patient.hpl)],
                  ['Status', patient.status],
                ].map(([k, v], i) => (
                  <div key={i} className="px-4 py-2.5 flex justify-between text-xs">
                    <span className="text-slate-500 font-medium">{k}</span>
                    <span className="text-slate-800 font-bold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showForm && patient && (
        <MonitoringFormModal
          patientId={patient.id}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            setTab('riwayat');
            load();
          }}
        />
      )}

      {showReset && patient && (
        <ResetPasswordModal
          patientId={patient.id}
          patientName={patient.full_name}
          onClose={() => setShowReset(false)}
        />
      )}
    </DashboardLayout>
  );
}
