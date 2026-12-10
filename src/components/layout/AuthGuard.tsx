'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, getCurrentUser, type AuthUser } from '@/lib/auth';

/**
 * Client-side auth gate. Redirects to /auth/login when no session exists,
 * and renders children once the session is confirmed.
 */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/auth/login');
      return;
    }
    setUser(getCurrentUser());
    setReady(true);
  }, [router]);

  if (!ready || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
          <p className="text-sm text-slate-500">Memuat sesi…</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
