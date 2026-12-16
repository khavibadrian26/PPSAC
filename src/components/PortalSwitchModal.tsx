import { useState } from 'react';
import { X, Building2, ShieldCheck, Users, Globe, Lock } from 'lucide-react';
import type { Gampong, UserRole } from '../types.ts';

interface PortalSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
  gampongs: Gampong[];
  activeArea: 'publik' | 'warga' | 'gampong' | 'pengelola';
  currentRole: UserRole;
  selectedGampongId: string;
  onSelectAccess: (
    area: 'publik' | 'warga' | 'gampong' | 'pengelola',
    role: UserRole,
    gampongId?: string
  ) => void;
}

export function PortalSwitchModal({
  isOpen,
  onClose,
  gampongs,
  activeArea,
  currentRole,
  selectedGampongId,
  onSelectAccess,
}: PortalSwitchModalProps) {
  const [gampongId, setGampongId] = useState(selectedGampongId || gampongs[0]?.id || 'gmp-1');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-modal-title"
    >
      <div className="bg-[#FAF8F4] border border-stone-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <h2 id="portal-modal-title" className="font-display text-2xl font-semibold text-stone-900">
              Pilih Wilayah Akses Platform
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Satu platform untuk layanan publik, akun warga, portal aparatur gampong, dan panel pengelola yayasan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 cursor-pointer"
            aria-label="Tutup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          {/* 1. Publik */}
          <button
            type="button"
            onClick={() => {
              onSelectAccess('publik', 'publik');
              onClose();
            }}
            className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
              activeArea === 'publik'
                ? 'bg-white border-[#14532D]'
                : 'bg-white border-stone-200 hover:border-stone-400'
            }`}
          >
            <Globe className="w-5 h-5 text-[#14532D] mb-3" />
            <div className="font-semibold text-stone-900">Halaman Publik</div>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Profil yayasan, 8 program, direktori gampong, berita, kalender bersama, dan dasbor dampak.
            </p>
          </button>

          {/* 2. Akun Warga */}
          <button
            type="button"
            onClick={() => {
              onSelectAccess('warga', 'warga');
              onClose();
            }}
            className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
              activeArea === 'warga'
                ? 'bg-white border-[#14532D]'
                : 'bg-white border-stone-200 hover:border-stone-400'
            }`}
          >
            <Users className="w-5 h-5 text-[#14532D] mb-3" />
            <div className="font-semibold text-stone-900">Akun Warga</div>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Daftar sunat cauter & cek kesehatan, ajukan pendampingan beasiswa, dan daftar relawan humanis.
            </p>
          </button>
        </div>

        {/* 3. Portal Gampong */}
        <div className="mt-5 p-5 rounded-xl bg-white border border-stone-200">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#14532D]" />
            <h3 className="font-semibold text-stone-900">Portal Gampong</h3>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Satu akun data gampong untuk profil digital, berita AI, kalender, penyusunan program, BUMG, dan Siaga Hukum.
          </p>

          <div className="mt-4">
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Pilih Gampong yang Diakses
            </label>
            <select
              value={gampongId}
              onChange={(e) => setGampongId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#14532D]"
            >
              {gampongs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nama} · Kec. {g.kecamatan} ({g.statusVerifikasi} / Siaga Hukum: {g.siagaHukumSub})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                onSelectAccess('gampong', 'keuchik', gampongId);
                onClose();
              }}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeArea === 'gampong' && currentRole === 'keuchik'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#FAF8F4] text-stone-900 border-stone-300 hover:bg-stone-100'
              }`}
            >
              Masuk sebagai Keuchik (Terverifikasi SK)
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectAccess('gampong', 'operator', gampongId);
                onClose();
              }}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeArea === 'gampong' && currentRole === 'operator'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#FAF8F4] text-stone-900 border-stone-300 hover:bg-stone-100'
              }`}
            >
              Masuk sebagai Operator Gampong
            </button>
          </div>
        </div>

        {/* 4. Panel Pengelola */}
        <div className="mt-5 p-5 rounded-xl bg-white border border-stone-200">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#14532D]" />
              <h3 className="font-semibold text-stone-900">Panel Pengelola Yayasan</h3>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500">
              <Lock className="w-3.5 h-3.5 text-[#14532D]" />
              Terproteksi Sandi
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Verifikasi SK, pengalihan akses, moderasi berita, keuangan pusat, serta akses terbatas mitra advokat.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => {
                onSelectAccess('pengelola', 'admin_induk');
                onClose();
              }}
              className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeArea === 'pengelola' && currentRole === 'admin_induk'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#FAF8F4] text-stone-900 border-stone-300 hover:bg-stone-100'
              }`}
            >
              Admin Induk
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectAccess('pengelola', 'admin_program');
                onClose();
              }}
              className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeArea === 'pengelola' && currentRole === 'admin_program'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#FAF8F4] text-stone-900 border-stone-300 hover:bg-stone-100'
              }`}
            >
              Admin Per Program
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectAccess('pengelola', 'mitra_advokat');
                onClose();
              }}
              className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeArea === 'pengelola' && currentRole === 'mitra_advokat'
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-[#FAF8F4] text-stone-900 border-stone-300 hover:bg-stone-100'
              }`}
            >
              Mitra Advokat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
