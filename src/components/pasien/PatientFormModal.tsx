'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Field, inputClass } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface Props {
  patient?: import('@/lib/api').Patient;
  onClose: () => void;
  onSaved: () => void;
}

export default function PatientFormModal({ patient, onClose, onSaved }: Props) {
  const editing = !!patient;
  const [form, setForm] = useState({
    nik: patient?.nik ?? '',
    full_name: patient?.full_name ?? '',
    birth_date: patient?.birth_date?.slice(0, 10) ?? '',
    phone: patient?.phone ?? '',
    address: patient?.address ?? '',
    emergency_contact: patient?.emergency_contact ?? '',
    emergency_phone: patient?.emergency_phone ?? '',
    gravida: patient?.gravida ?? 1,
    para: patient?.para ?? 0,
    blood_type: patient?.blood_type ?? '',
    lmp_date: patient?.lmp_date?.slice(0, 10) ?? '',
    has_hypertension: patient?.has_hypertension ?? false,
    has_diabetes: patient?.has_diabetes ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.nik || !form.full_name) {
      setError('NIK dan nama wajib diisi');
      return;
    }
    if (form.nik.length !== 16) {
      setError('NIK harus 16 digit');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        birth_date: form.birth_date || undefined,
        lmp_date: form.lmp_date || undefined,
      };
      const res = editing
        ? await api.put(`/pasien/${patient!.id}`, payload)
        : await api.post('/pasien', payload);
      if (!res.success) {
        setError(res.error || 'Gagal menyimpan pasien');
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
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-start justify-center overflow-y-auto p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Icons.Users size={18} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {editing ? 'Ubah Data Pasien' : 'Tambah Pasien Baru'}
              </h2>
              <p className="text-[11px] text-slate-500">Data ibu hamil</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 transition"
            aria-label="Tutup"
          >
            <Icons.X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
              <Icons.AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <section>
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-3">Identitas</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="NIK" required hint="16 digit sesuai KTP">
                <input
                  required
                  inputMode="numeric"
                  maxLength={16}
                  value={form.nik}
                  onChange={(e) => set('nik', e.target.value.replace(/\D/g, ''))}
                  className={inputClass}
                  placeholder="3201xxxxxxxxxxxx"
                />
              </Field>
              <Field label="Nama Lengkap" required>
                <input required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} className={inputClass} placeholder="Ny. Dewi Kartika" />
              </Field>
              <Field label="Tanggal Lahir">
                <input type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} className={inputClass} />
              </Field>
              <Field label="No. Telepon">
                <input inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputClass} placeholder="08xxxxxxxxxx" />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Alamat">
                <textarea value={form.address} onChange={(e) => set('address', e.target.value)} rows={2} className={inputClass} placeholder="Alamat domisili lengkap" />
              </Field>
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-3">Kontak Darurat</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Nama Kontak">
                <input value={form.emergency_contact} onChange={(e) => set('emergency_contact', e.target.value)} className={inputClass} placeholder="Suami / keluarga" />
              </Field>
              <Field label="Telepon Kontak">
                <input inputMode="tel" value={form.emergency_phone} onChange={(e) => set('emergency_phone', e.target.value)} className={inputClass} placeholder="08xxxxxxxxxx" />
              </Field>
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-3">Data Obstetri</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Field label="Gravida">
                <input type="number" min={0} value={form.gravida} onChange={(e) => set('gravida', Number(e.target.value))} className={inputClass} />
              </Field>
              <Field label="Para">
                <input type="number" min={0} value={form.para} onChange={(e) => set('para', Number(e.target.value))} className={inputClass} />
              </Field>
              <Field label="Gol. Darah">
                <select value={form.blood_type} onChange={(e) => set('blood_type', e.target.value)} className={inputClass}>
                  <option value="">-</option>
                  {['A', 'B', 'AB', 'O', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </Field>
              <Field label="HPHT" hint="Haid pertama">
                <input type="date" value={form.lmp_date} onChange={(e) => set('lmp_date', e.target.value)} className={inputClass} />
              </Field>
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-3">Riwayat Risiko</h3>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => set('has_hypertension', !form.has_hypertension)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                  form.has_hypertension
                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {form.has_hypertension && <Icons.Check size={13} />}
                Hipertensi
              </button>
              <button
                type="button"
                onClick={() => set('has_diabetes', !form.has_diabetes)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                  form.has_diabetes
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {form.has_diabetes && <Icons.Check size={13} />}
                Diabetes
              </button>
            </div>
          </section>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold transition flex items-center gap-2"
            >
              {saving && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              {saving ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Simpan Pasien'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
