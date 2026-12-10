'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { saveSession } from '@/lib/auth';
import { Icons } from '@/components/common/SvgIcons';
import { Field, inputClass } from '@/components/common/ui';

interface LoginPayload {
  token: string;
  user: { id: number; name: string; email: string; role: string };
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@maternalcare.local');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post<LoginPayload, { email: string; password: string }>(
        '/auth/login',
        { email: email.trim(), password },
        { requireAuth: false }
      );
      if (!res.success || !res.data?.token) {
        setError(res.error || 'Email atau kata sandi salah');
        return;
      }
      saveSession(res.data.token, {
        id: res.data.user.id,
        name: res.data.user.name,
        email: res.data.user.email,
        role: res.data.user.role,
      });
      router.replace('/dashboard');
    } catch {
      setError('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex">
      {/* Brand panel (desktop) */}
      <aside className="hidden lg:flex w-[46%] bg-linear-to-br from-teal-600 to-emerald-700 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 25% 25%, #fff 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <Icons.HeartPulse size={20} />
            </div>
            <div>
              <p className="font-extrabold tracking-tight">MaternalCare</p>
              <p className="text-[11px] text-teal-100">Monitoring TTV Ibu Hamil</p>
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-extrabold leading-tight">
              Pemantauan tanda vital<br />ibu hamil yang aman &amp; terpadu
            </h1>
            <p className="text-sm text-teal-100 mt-4 max-w-md leading-relaxed">
              Kelola data pasien, catat kunjungan ANC, dan pantau status triase
              Merah–Kuning–Hijau dalam satu dashboard.
            </p>

            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              {[
                { dot: 'bg-rose-400', label: 'Bahaya' },
                { dot: 'bg-amber-300', label: 'Waspada' },
                { dot: 'bg-emerald-300', label: 'Normal' },
              ].map((s) => (
                <div key={s.label} className="bg-white/10 backdrop-blur rounded-xl px-3 py-2.5 border border-white/10">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${s.dot} mb-1.5`} />
                  <p className="text-xs font-bold">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-teal-200">© 2026 MaternalCare · Sistem Informasi Kesehatan Ibu</p>
        </div>
      </aside>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-10 bg-slate-50">
        <div className="w-full max-w-sm">
          {/* Logo (mobile) */}
          <div className="flex flex-col items-center mb-6 lg:hidden">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <Icons.HeartPulse size={20} className="text-white" />
            </div>
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">MaternalCare</h1>
            <p className="text-xs text-slate-500">Masuk ke dashboard monitoring TTV</p>
          </div>

          <div className="hidden lg:block mb-6">
            <h2 className="text-xl font-extrabold text-slate-900">Selamat datang kembali</h2>
            <p className="text-xs text-slate-500 mt-1">Masuk untuk melanjutkan ke dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                <Icons.AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <Field label="Email" required>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@klinik.id"
                className={inputClass}
              />
            </Field>

            <Field label="Kata Sandi" required>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  <Icons.Eye size={16} />
                </button>
              </div>
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold transition shadow-sm shadow-teal-600/20 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Memproses…
                </>
              ) : (
                'Masuk'
              )}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-4">
            Belum punya akun?{' '}
            <Link href="/auth/register" className="font-bold text-teal-700 hover:text-teal-800">
              Daftar bidan/admin
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
