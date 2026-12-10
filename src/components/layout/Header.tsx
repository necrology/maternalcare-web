'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { getCurrentUser, logout, type AuthUser } from '@/lib/auth';
import { Icons } from '@/components/common/SvgIcons';

export default function Header() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    setUser(getCurrentUser());
  }, []);

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 flex-shrink-0">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Sync
        </span>
      </div>

      <div className="flex items-center gap-2">
        {user ? (
          <div className="relative">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-white text-sm font-bold">
                {(user.name || user.email || '?').charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-slate-800 leading-tight">{user.name || 'Pengguna'}</p>
                <p className="text-[10px] text-slate-400 capitalize">{user.role}</p>
              </div>
              <Icons.ChevronDown size={14} className="text-slate-400" />
            </button>

            {showProfile && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowProfile(false)} />
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg z-20 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  </div>
                  <Link href="/profile" className="block px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                    Profil Saya
                  </Link>
                  <button
                    onClick={() => { logout(); window.location.href = '/auth/login'; }}
                    className="w-full text-left px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 transition-colors border-t border-slate-100"
                  >
                    <span className="flex items-center gap-2">
                      <Icons.LogOut size={16} /> Keluar
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <Link href="/auth/login" className="text-sm font-semibold text-teal-700 hover:text-teal-800">
            Masuk
          </Link>
        )}
      </div>
    </header>
  );
}
