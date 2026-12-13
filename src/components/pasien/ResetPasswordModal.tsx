'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/common/ui';
import { Icons } from '@/components/common/SvgIcons';

interface ResetResult {
  patient_name: string;
  email: string;
  password: string;
}

interface Props {
  patientId: number;
  patientName: string;
  onClose: () => void;
}

/**
 * Staff-only password reset.
 *
 * The patient's password is never readable — only a bcrypt hash is stored — so
 * this issues a fresh temporary one. It is shown here exactly once: closing the
 * dialog discards it, and no later request can retrieve it again.
 */
export default function ResetPasswordModal({ patientId, patientName, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ResetResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleReset() {
    setLoading(true);
    setError('');
    const res = await api.post<ResetResult>(`/pasien/${patientId}/reset-password`);
    setLoading(false);
    if (res.success && res.data) {
      setResult(res.data);
    } else {
      // `error` already carries the server's message for non-2xx responses.
      setError(res.error || 'Gagal membuat sandi sementara');
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Tidak dapat menyalin otomatis — catat sandi secara manual.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Icons.Key size={18} />
          </div>
          <div>
            <h2 id="reset-title" className="text-sm font-bold text-slate-800">
              Atur Ulang Sandi Pasien
            </h2>
            <p className="text-[11px] text-slate-500">{patientName}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
            {error}
          </div>
        )}

        {result ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
              Catat sandi ini sekarang. Setelah jendela ini ditutup, sandi tidak dapat
              ditampilkan lagi — sistem hanya menyimpan bentuk terenkripsinya.
            </div>

            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Email</p>
              <p className="break-all rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
                {result.email}
              </p>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                Sandi sementara
              </p>
              <div className="flex items-center gap-2">
                <p className="flex-1 select-all rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 font-mono text-base font-bold tracking-widest text-teal-800">
                  {result.password}
                </p>
                <Button variant="ghost" onClick={copy}>
                  {copied ? 'Tersalin' : 'Salin'}
                </Button>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-500">
              Minta pasien masuk memakai sandi ini, lalu menggantinya sendiri di aplikasi
              Android melalui menu Data Diri → Ganti Sandi.
            </p>

            <div className="flex justify-end">
              <Button onClick={onClose}>Selesai</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Sistem tidak menyimpan sandi pasien dalam bentuk yang bisa dibaca, jadi sandi
              lama tidak dapat ditampilkan. Tindakan ini akan membuat{' '}
              <strong>sandi sementara baru</strong> untuk akun pasien tersebut.
            </p>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Sandi lama akan langsung tidak berlaku. Pasien dapat menggantinya setelah masuk.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>
                Batal
              </Button>
              <Button onClick={handleReset} disabled={loading}>
                {loading ? 'Membuat…' : 'Buat Sandi Sementara'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
