'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, type ApiResponse } from '@/lib/api';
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
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-teal-600 flex items-center justify-center shadow-md shadow-teal-600/20">
            <Icons.Heart size={26} className="text-white" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">MaternalCare</h1>
          <p className="text-xs text-slate-500">Masuk ke dashboard monitoring TTV</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
              {error}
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
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={inputClass}
            />
          </Field>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold transition shadow-sm shadow-teal-600/20"
          >
            {loading ? 'Memproses…' : 'Masuk'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-4">
          Belum punya akun?{' '}
          <Link href="/auth/register" className="font-bold text-teal-700 hover:text-teal-800">
            Daftar bidan/admin
          </Link>
        </p>
      </div>
    </main>
  );
}
