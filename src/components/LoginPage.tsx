import { useState, type FormEvent } from 'react';
import { BrandMark } from './BrandMark.tsx';
import type { PortalSession } from '../types.ts';

interface LoginPageProps {
  notice?: string;
  onAuthenticated: (session: PortalSession) => void;
  onBack?: () => void;
}

export function LoginPage({ notice, onAuthenticated, onBack }: LoginPageProps) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Masuk gagal. Silakan coba lagi.');
        return;
      }
      onAuthenticated(data.session);
    } catch {
      setError('Tidak dapat terhubung. Periksa koneksi lalu coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-[#FAF8F4] p-5">
      <div className="w-full max-w-sm space-y-5 rounded-xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5 text-stone-800">
          <BrandMark />
          <span className="type-brand">Yayasan Pemuda Santri</span>
        </div>
        <h1 className="type-page-title text-stone-900">Masuk</h1>
        <p className="text-sm text-stone-600">Untuk admin, aparatur gampong, dan mitra advokat.</p>
        {notice && !error && <p role="status" className="text-sm text-stone-600">{notice}</p>}
        <form onSubmit={signIn} className="space-y-4">
          <label className="block type-label text-stone-800">Nama pengguna
            <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
              required maxLength={80} className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" />
          </label>
          <label className="block type-label text-stone-800">Kata sandi
            <input name="password" type="password" autoComplete="current-password" required maxLength={256}
              className="mt-1.5 block w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D24] disabled:opacity-60">
            {busy ? 'Memeriksa akun…' : 'Masuk'}
          </button>
        </form>
        {onBack && <button type="button" onClick={onBack} className="text-sm text-stone-600 hover:underline">Kembali ke beranda</button>}
      </div>
    </main>
  );
}
