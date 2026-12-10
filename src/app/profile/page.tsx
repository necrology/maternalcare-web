'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { api } from '@/lib/api';
import { getCurrentUser, logout, type AuthUser } from '@/lib/auth';
import { Badge, Card, ErrorNote, PageHeader } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface Me {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

export default function ProfilePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [sessionUser, setSessionUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setSessionUser(getCurrentUser());
    api.get<Me>('/auth/me').then((r) => {
      if (r.success && r.data) setMe(r.data);
      else setError(r.error || 'Gagal memuat profil');
    });
  }, []);

  const displayName = me?.full_name || sessionUser?.name || me?.email || sessionUser?.email || '-';
  const displayEmail = me?.email || sessionUser?.email || '-';

  return (
    <DashboardLayout>
      <PageHeader title="Pengaturan" subtitle="Profil dan sesi aplikasi" />

      {error && <ErrorNote message={error} />}

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-6 lg:col-span-1 text-center">
          <div className="w-20 h-20 rounded-full bg-teal-600 text-white text-2xl font-extrabold flex items-center justify-center mx-auto shadow-md shadow-teal-600/20">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">{displayName}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{displayEmail}</p>
          {me?.role && <div className="mt-2"><Badge tone="normal">{me.role}</Badge></div>}
        </Card>

        <Card className="p-6 lg:col-span-2 space-y-3">
          <h2 className="text-sm font-extrabold text-slate-800 mb-1">Detail Akun</h2>
          {[
            ['Username', me?.username || '-'],
            ['Email', me?.email || '-'],
            ['Peran', me?.role || '-'],
            ['Status Akun', me?.is_active ? 'Aktif' : '-'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 text-xs border-b border-slate-50 pb-2 last:border-0">
              <span className="text-slate-500 font-medium">{k}</span>
              <span className="text-slate-800 font-bold text-right">{v}</span>
            </div>
          ))}

          <div className="pt-4">
            <button
              onClick={() => { logout(); window.location.href = '/auth/login'; }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition"
            >
              <Icons.LogOut size={14} /> Keluar dari Akun
            </button>
          </div>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <h2 className="text-sm font-extrabold text-slate-800 mb-1">Tentang Aplikasi</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          MaternalCare — sistem informasi pemantauan tanda-tanda vital ibu hamil dan kunjungan ANC.
          Data tersimpan aman di server dan diakses melalui sesi terautentikasi (JWT).
        </p>
      </Card>
    </DashboardLayout>
  );
}
