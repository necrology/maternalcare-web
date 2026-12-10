'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Icons } from '@/components/common/SvgIcons';
import { Field, inputClass } from '@/components/common/ui';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');

    if (form.password.length < 8) {
      setError('Kata sandi minimal 8 karakter');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Konfirmasi kata sandi tidak cocok');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/register', {
        full_name: form.full_name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      }, { requireAuth: false });

      if (!res.success) {
        setError(res.error || 'Pendaftaran gagal');
        return;
      }
      setOk('Akun berhasil dibuat. Mengalihkan ke halaman masuk…');
      setTimeout(() => router.replace('/auth/login'), 1200);
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-teal-600 flex items-center justify-center shadow-md shadow-teal-600/20">
            <Icons.Heart size={26} className="text-white" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">Daftar Akun</h1>
          <p className="text-xs text-slate-500">Buat akun bidan atau administrator baru</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">{error}</div>
          )}
          {ok && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">{ok}</div>
          )}

          <Field label="Nama Lengkap" required>
            <input required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} className={inputClass} placeholder="Bidan Sari" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Username" required>
              <input required value={form.username} onChange={(e) => set('username', e.target.value)} className={inputClass} placeholder="bsari" />
            </Field>
            <Field label="Email" required>
              <input required type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputClass} placeholder="sari@klinik.id" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kata Sandi" required hint="Min. 8 karakter">
              <input required type="password" value={form.password} onChange={(e) => set('password', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Konfirmasi" required>
              <input required type="password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold transition shadow-sm shadow-teal-600/20"
          >
            {loading ? 'Mendaftarkan…' : 'Daftar'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-4">
          Sudah punya akun?{' '}
          <Link href="/auth/login" className="font-bold text-teal-700 hover:text-teal-800">Masuk</Link>
        </p>
      </div>
    </main>
  );
}
