import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type {
  AdminAuthStatus,
  AdminRole,
  AdminSession,
  PlatformState,
} from '../types.ts';

interface AdvokatOption {
  id: string;
  nama: string;
  bebanAktif: number;
}

interface AdminAuthGateProps {
  initialRole?: AdminRole;
  onAuthenticated: (session: AdminSession, adminState: PlatformState) => void;
  onCancelPublic: () => void;
}

export function AdminAuthGate({
  initialRole = 'admin_induk',
  onAuthenticated,
  onCancelPublic,
}: AdminAuthGateProps) {
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [advokats, setAdvokats] = useState<AdvokatOption[]>([]);
  const [role, setRole] = useState<AdminRole>(initialRole);
  const [advokatId, setAdvokatId] = useState<string>('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState<number>(0);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Gagal memeriksa status keamanan.'))))
      .then((data: AdminAuthStatus & { advokats: AdvokatOption[] }) => {
        if (!active) return;
        setStatus({ mode: data.mode, sessionTimeoutMinutes: data.sessionTimeoutMinutes });
        setAdvokats(data.advokats || []);
        if (data.advokats?.length && !advokatId) {
          setAdvokatId(data.advokats[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Gagal menghubungi server.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  async function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (passcode.length < 8) {
      setError('Sandi pengelola minimal 8 karakter.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setError('Konfirmasi sandi tidak cocok.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode,
          confirmPasscode,
          role,
          advokatId: role === 'mitra_advokat' ? advokatId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal mengklaim sandi pengelola.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      onAuthenticated(data.session, data.state);
    } catch {
      setError('Terjadi gangguan koneksi saat mengaktifkan sandi.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!passcode) {
      setError('Masukkan sandi pengelola terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode,
          role,
          advokatId: role === 'mitra_advokat' ? advokatId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (typeof data.retryAfterSeconds === 'number') {
          setLockSeconds(data.retryAfterSeconds);
        }
        setError(data.error || 'Autentikasi ditolak.');
        return;
      }
      setPasscode('');
      onAuthenticated(data.session, data.state);
    } catch {
      setError('Terjadi gangguan koneksi saat memverifikasi akses.');
    } finally {
      setBusy(false);
    }
  }

  if (!status && !error) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-xl p-8 space-y-4 animate-pulse">
          <div className="h-6 w-1/2 bg-stone-200 rounded" />
          <div className="h-24 bg-stone-100 rounded" />
        </div>
      </div>
    );
  }

  const isBootstrap = status?.mode === 'bootstrap';

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
        {/* Header Band */}
        <div className="bg-[#14532D] text-white px-6 py-6 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-200">
                  Verifikasi Server-Side
                </div>
                <h1 className="font-display text-2xl font-semibold leading-tight">
                  {isBootstrap ? 'Aktivasi Sandi Admin Induk' : 'Gerbang Panel Pengelola'}
                </h1>
              </div>
            </div>
            <Lock className="w-5 h-5 text-emerald-200 shrink-0" />
          </div>
          <p className="text-xs text-emerald-100/90 mt-3 leading-relaxed">
            {isBootstrap
              ? 'Belum ada sandi admin yang terdaftar. Tetapkan sandi pengelola pertama untuk mengunci seluruh kendali SK gampong, keuangan pusat, dan audit sistem.'
              : 'Seluruh akses Panel Pengelola dilindungi token sesi bertanda tangan kriptografis di memori aktif dan pembatasan akses per peran.'}
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div>{error}</div>
                {lockSeconds > 0 && (
                  <div className="font-mono text-[11px] text-red-700">
                    Buka kunci otomatis dalam {Math.floor(lockSeconds / 60)}:
                    {String(lockSeconds % 60).padStart(2, '0')}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Role Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-stone-800">
              Pilih Peran Pengelola
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {[
                {
                  id: 'admin_induk' as AdminRole,
                  label: 'Admin Induk',
                  sub: 'SK, Keuangan & Owner',
                },
                {
                  id: 'admin_program' as AdminRole,
                  label: 'Admin Program',
                  sub: 'Berita, Sunat, Beasiswa',
                },
                {
                  id: 'mitra_advokat' as AdminRole,
                  label: 'Mitra Advokat',
                  sub: 'Khusus Kasus Ditugaskan',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRole(opt.id)}
                  className={`p-3 text-left rounded-lg border transition-colors cursor-pointer ${
                    role === opt.id
                      ? 'bg-[#14532D] text-white border-[#14532D]'
                      : 'bg-[#FAF8F4] text-stone-800 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="font-semibold">{opt.label}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      role === opt.id ? 'text-emerald-100' : 'text-stone-500'
                    }`}
                  >
                    {opt.sub}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {role === 'mitra_advokat' && advokats.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-stone-800">
                Identitas Advokat Penangan
              </label>
              <select
                value={advokatId}
                onChange={(e) => setAdvokatId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-[#FAF8F4] border border-stone-300 rounded-lg text-stone-900"
              >
                {advokats.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama} (Beban aktif: {a.bebanAktif})
                  </option>
                ))}
              </select>
            </div>
          )}

          {isBootstrap ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-800">
                  Buat Sandi Pengelola Baru (minimal 8 karakter)
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Contoh: SandiKuatYayasan2026!"
                    className="w-full px-3 py-2.5 pr-10 text-sm border border-stone-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-2.5 p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                    aria-label="Tampilkan atau sembunyikan sandi"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-800">
                  Konfirmasi Sandi Pengelola
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Ulangi sandi di atas"
                  className="w-full px-3 py-2.5 text-sm border border-stone-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3D24] rounded-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" />
                {busy ? 'Menyimpan Hash Terenkripsi...' : 'Klaim Sandi & Buka Panel Pengelola'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-stone-800">Kode Sandi Pengelola</label>
                  <span className="font-mono text-[11px] text-stone-500">
                    {status?.mode === 'env' ? 'Sumber: Secrets Server' : 'Sumber: Sandi Terklaim'}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Masukkan kode sandi pengelola..."
                    className="w-full px-3 py-2.5 pr-10 text-sm border border-stone-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-2.5 p-1 text-stone-500 hover:text-stone-900 cursor-pointer"
                    aria-label="Tampilkan atau sembunyikan sandi"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy || lockSeconds > 0}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3D24] rounded-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                {busy ? 'Memverifikasi Akses...' : 'Verifikasi & Masuk Panel'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-stone-500">
            <div>
              Sesi otomatis berakhir dalam {status?.sessionTimeoutMinutes || 30} menit atau saat halaman dimuat ulang.
            </div>
            <button
              type="button"
              onClick={onCancelPublic}
              className="inline-flex items-center gap-1.5 font-semibold text-stone-700 hover:text-stone-900 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
