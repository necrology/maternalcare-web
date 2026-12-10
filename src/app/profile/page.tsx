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

  const name = me?.full_name || sessionUser?.name || '-';
  const email = me?.email || sessionUser?.email || '-';
  const role = me?.role || sessionUser?.role || '-';

  return (
    <DashboardLayout>
      <PageHeader title="Pengaturan" subtitle="Profil dan sesi aplikasi" />

      {error && <ErrorNote message={error} />}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Profile card */}
        <Card className="p-6 text-center lg:col-span-1">
          <div className="w-20 h-20 rounded-full bg-linear-to-br from-teal-500 to-emerald-600 text-white text-2xl font-extrabold flex items-center justify-center mx-auto shadow-md shadow-teal-600/20">
            {name.charAt(0).toUpperCase()}
          </div>
          <h2 className="mt-3 text-lg font-extrabold text-slate-900">{name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{email}</p>
          <div className="mt-3 flex justify-center">
            <Badge tone="normal">
              <span className="capitalize">{role}</span>
            </Badge>
          </div>
        </Card>

        {/* Account details */}
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-sm font-extrabold text-slate-800 mb-4">Detail Akun</h2>
          <div className="space-y-2.5">
            {[
              ['Username', me?.username || '-'],
              ['Email', me?.email || '-'],
              ['Peran', role],
              ['Status Akun', me?.is_active ? 'Aktif' : '-'],
            ].map(([k, v], i) => (
              <div key={i} className="flex justify-between items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                <span className="text-xs text-slate-500 font-medium">{k}</span>
                <span className="text-xs text-slate-800 font-bold text-right capitalize">{v}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              onClick={() => {
                logout();
                window.location.href = '/auth/login';
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition"
            >
              <Icons.LogOut size={14} /> Keluar dari Akun
            </button>
          </div>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Icons.HeartPulse size={20} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-800">Tentang Aplikasi</h2>
            <p className="text-xs text-slate-500 leading-relaxed mt-1">
              MaternalCare — sistem informasi pemantauan tanda-tanda vital ibu hamil dan
              kunjungan ANC. Data tersimpan aman di server dan diakses melalui sesi
              terautentikasi (JWT).
            </p>
          </div>
        </div>
      </Card>
    </DashboardLayout>
  );
}
