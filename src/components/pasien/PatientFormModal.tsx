'use client';

import { useState } from 'react';
import { api, type Patient } from '@/lib/api';
import { Field, inputClass } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface Props {
  patient?: Patient;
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
    <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-start justify-center overflow-y-auto p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              {editing ? 'Ubah Data Pasien' : 'Tambah Pasien Baru'}
            </h2>
            <p className="text-[11px] text-slate-500">Data ibu hamil</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <Icons.X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="NIK" required>
              <input required maxLength={16} value={form.nik} onChange={(e) => set('nik', e.target.value)} className={inputClass} placeholder="3201..." />
            </Field>
            <Field label="Nama Lengkap" required>
              <input required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} className={inputClass} placeholder="Ny. Dewi Kartika" />
            </Field>
            <Field label="Tanggal Lahir">
              <input type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} className={inputClass} />
            </Field>
            <Field label="No. Telepon">
              <input value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputClass} placeholder="08..." />
            </Field>
          </div>

          <Field label="Alamat">
            <textarea value={form.address} onChange={(e) => set('address', e.target.value)} rows={2} className={inputClass} placeholder="Alamat domisili" />
          </Field>

          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Kontak Darurat">
              <input value={form.emergency_contact} onChange={(e) => set('emergency_contact', e.target.value)} className={inputClass} placeholder="Suami / keluarga" />
            </Field>
            <Field label="Telepon Darurat">
              <input value={form.emergency_phone} onChange={(e) => set('emergency_phone', e.target.value)} className={inputClass} placeholder="08..." />
            </Field>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Gravida">
              <input type="number" min={0} value={form.gravida} onChange={(e) => set('gravida', Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label="Para">
              <input type="number" min={0} value={form.para} onChange={(e) => set('para', Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label="Gol. Darah">
              <input value={form.blood_type} onChange={(e) => set('blood_type', e.target.value)} className={inputClass} placeholder="O" />
            </Field>
            <Field label="HPHT" hint="Hari pertama haid terakhir">
              <input type="date" value={form.lmp_date} onChange={(e) => set('lmp_date', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={form.has_hypertension} onChange={(e) => set('has_hypertension', e.target.checked)} className="w-4 h-4 accent-teal-600 rounded" />
              Riwayat Hipertensi
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={form.has_diabetes} onChange={(e) => set('has_diabetes', e.target.checked)} className="w-4 h-4 accent-teal-600 rounded" />
              Riwayat Diabetes
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">
              Batal
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold transition">
              {saving ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Simpan Pasien'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
