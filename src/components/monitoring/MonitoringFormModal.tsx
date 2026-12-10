'use client';

import { useEffect, useMemo, useState } from 'react';
import { api, clinicalStatus, meanArterialPressure } from '@/lib/api';
import { Field, inputClass } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface Props {
  patientId: number;
  onClose: () => void;
  onSaved: () => void;
}

const SYMPTOMS = [
  'Pusing hebat',
  'Pandangan kabur',
  'Bengkak kaki/wajah',
  'Nyeri ulu hati',
  'Gerakan janin berkurang',
];

const TRIASE_STYLE = {
  danger: 'bg-rose-100 text-rose-700 border-rose-200',
  warn: 'bg-amber-100 text-amber-800 border-amber-200',
  normal: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

export default function MonitoringFormModal({ patientId, onClose, onSaved }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    visit_date: today,
    gestational_week: '',
    bp_systolic: '',
    bp_diastolic: '',
    heart_rate: '',
    temperature: '',
    respiratory_rate: '',
    spo2: '',
    djj: '',
    hb_level: '',
    uterine_height: '',
    notes: '',
  });
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Lock body scroll while the sheet is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const numeric = useMemo(
    () => ({
      bp_systolic: form.bp_systolic ? Number(form.bp_systolic) : null,
      bp_diastolic: form.bp_diastolic ? Number(form.bp_diastolic) : null,
      heart_rate: form.heart_rate ? Number(form.heart_rate) : null,
      temperature: form.temperature ? Number(form.temperature) : null,
      respiratory_rate: form.respiratory_rate ? Number(form.respiratory_rate) : null,
      spo2: form.spo2 ? Number(form.spo2) : null,
      djj: form.djj ? Number(form.djj) : null,
      hb_level: form.hb_level ? Number(form.hb_level) : null,
    }),
    [form]
  );

  const preview = clinicalStatus({
    ...numeric,
    symptoms: symptoms.join(', '),
  } as any);

  const map = meanArterialPressure(numeric.bp_systolic, numeric.bp_diastolic);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.visit_date) {
      setError('Tanggal kunjungan wajib diisi');
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        visit_date: form.visit_date,
        gestational_week: form.gestational_week ? Number(form.gestational_week) : 0,
        bp_systolic: numeric.bp_systolic ?? undefined,
        bp_diastolic: numeric.bp_diastolic ?? undefined,
        heart_rate: numeric.heart_rate ?? undefined,
        temperature: numeric.temperature ?? undefined,
        respiratory_rate: numeric.respiratory_rate ?? undefined,
        spo2: numeric.spo2 ?? undefined,
        djj: numeric.djj ?? undefined,
        hb_level: form.hb_level ? Number(form.hb_level) : undefined,
        uterine_height: form.uterine_height ? Number(form.uterine_height) : undefined,
        symptoms: symptoms.join(', '),
        notes: form.notes,
      };
      const res = await api.post(`/pasien/${patientId}/monitoring`, payload);
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan kunjungan');
        return;
      }
      onSaved();
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex flex-col justify-end sm:items-center sm:justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-2xl sm:rounded-3xl rounded-t-[28px] max-h-[92vh] sm:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab handle (mobile) */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden shrink-0">
          <div className="w-10 h-1.5 bg-slate-200 rounded-full" />
        </div>

        {/* Header with live triage */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/60">
          <div>
            <h3 className="text-base font-extrabold text-slate-800">Input Tanda-Tanda Vital</h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-[11px] text-slate-500">Estimasi status:</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TRIASE_STYLE[preview.tone]}`}>
                {preview.label}
              </span>
              {map > 0 && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  MAP {map.toFixed(0)} mmHg
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 transition"
            aria-label="Tutup"
          >
            <Icons.X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
              <Icons.AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Tanggal Kunjungan" required>
              <input type="date" required value={form.visit_date} onChange={(e) => set('visit_date', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Usia Kehamilan" hint="dalam minggu">
              <input type="number" min={0} max={45} value={form.gestational_week} onChange={(e) => set('gestational_week', e.target.value)} className={inputClass} placeholder="28" />
            </Field>
          </div>

          {/* Tekanan darah */}
          <div>
            <span className="block text-xs font-bold text-slate-700 mb-1.5">
              Tekanan Darah (mmHg) <span className="text-rose-500">*</span>
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type="number" min={40} max={260} value={form.bp_systolic}
                  onChange={(e) => set('bp_systolic', e.target.value)}
                  className={`${inputClass} pr-12`} placeholder="120"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 font-medium">Sis</span>
              </div>
              <div className="relative">
                <input
                  type="number" min={30} max={180} value={form.bp_diastolic}
                  onChange={(e) => set('bp_diastolic', e.target.value)}
                  className={`${inputClass} pr-12`} placeholder="80"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400 font-medium">Dia</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Nadi (bpm)">
              <input type="number" value={form.heart_rate} onChange={(e) => set('heart_rate', e.target.value)} className={inputClass} placeholder="84" />
            </Field>
            <Field label="Suhu (°C)">
              <input type="number" step="0.1" value={form.temperature} onChange={(e) => set('temperature', e.target.value)} className={inputClass} placeholder="36.6" />
            </Field>
            <Field label="Napas (x/mnt)">
              <input type="number" value={form.respiratory_rate} onChange={(e) => set('respiratory_rate', e.target.value)} className={inputClass} placeholder="20" />
            </Field>
            <Field label="SpO₂ (%)">
              <input type="number" min={50} max={100} value={form.spo2} onChange={(e) => set('spo2', e.target.value)} className={inputClass} placeholder="98" />
            </Field>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label="DJJ (bpm)" hint="Normal 110–160">
              <input type="number" value={form.djj} onChange={(e) => set('djj', e.target.value)} className={inputClass} placeholder="142" />
            </Field>
            <Field label="Hb (g/dL)">
              <input type="number" step="0.1" value={form.hb_level} onChange={(e) => set('hb_level', e.target.value)} className={inputClass} placeholder="11.5" />
            </Field>
            <Field label="TFU (cm)">
              <input type="number" step="0.1" value={form.uterine_height} onChange={(e) => set('uterine_height', e.target.value)} className={inputClass} placeholder="28" />
            </Field>
          </div>

          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">Keluhan Penyerta (opsional)</span>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((s) => {
                const active = symptoms.includes(s);
                return (
                  <button
                    type="button"
                    key={s}
                    onClick={() =>
                      setSymptoms((prev) => (active ? prev.filter((x) => x !== s) : [...prev, s]))
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                      active
                        ? 'bg-rose-100 text-rose-700 border-rose-300 font-bold'
                        : 'bg-slate-100 text-slate-600 border-transparent hover:bg-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Catatan">
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              className={inputClass}
              placeholder="Misal: istirahat cukup, gerakan janin aktif…"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 sm:sticky sm:bottom-0 bg-white">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold transition flex items-center gap-2"
            >
              {saving && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              {saving ? 'Menyimpan…' : 'Simpan Kunjungan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
