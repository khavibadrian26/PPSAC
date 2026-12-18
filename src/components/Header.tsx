import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark.tsx';

export type PublicSection = 'beranda' | 'program' | 'gampong' | 'berita' | 'kalender';

interface HeaderProps {
  activeArea: 'publik' | 'warga' | 'gampong' | 'pengelola' | 'mitra';
  activePublicSection: PublicSection;
  signedIn: boolean;
  wilayahLabel?: string;
  onNavigatePublic: (section: PublicSection) => void;
  onQuickAccessWarga: () => void;
  onOpenDashboard: () => void;
  onSignOut: () => void;
}

const AREA_LABELS: Record<Exclude<HeaderProps['activeArea'], 'publik'>, string> = {
  warga: 'Layanan Warga',
  gampong: 'Portal Gampong',
  pengelola: 'Panel Pengelola',
  mitra: 'Mitra Hukum',
};

export function Header({
  activeArea,
  activePublicSection,
  signedIn,
  wilayahLabel = 'Aceh Barat',
  onNavigatePublic,
  onQuickAccessWarga,
  onOpenDashboard,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: PublicSection; label: string }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'program', label: 'Program' },
    { id: 'gampong', label: 'Gampong' },
    { id: 'berita', label: 'Berita' },
    { id: 'kalender', label: 'Kalender' },
  ];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const isDashboard = activeArea === 'gampong' || activeArea === 'pengelola' || activeArea === 'mitra';
  const entryLabel = signedIn ? 'Dasbor' : 'Masuk';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Kiri: Brand & Fokus Wilayah */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              onNavigatePublic('beranda');
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded-lg py-1"
          >
            <BrandMark />
            <span className="type-brand hidden text-stone-900 sm:inline">Yayasan Pemuda Santri</span>
            <span className="text-sm font-semibold text-stone-900 sm:hidden">Pemuda Santri</span>
          </button>
          <span className="hidden lg:inline-block h-4 w-px bg-stone-300" aria-hidden="true" />
          <span className="hidden lg:inline type-caption text-stone-600 whitespace-nowrap">
            {wilayahLabel}
          </span>
        </div>

        {/* Tengah: Navigasi Utama */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Navigasi Utama">
          {navItems.map((item) => {
            const isActive = activeArea === 'publik' && activePublicSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigatePublic(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`h-9 px-3 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] ${
                  isActive
                    ? 'bg-stone-200/70 text-[#14532D]'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/40'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Kanan: Aksi & Portal */}
        <div className="flex items-center gap-2 shrink-0">
          {activeArea !== 'publik' ? (
            <span className="hidden sm:inline-flex items-center gap-2 px-2.5 h-8 rounded-md bg-white border border-stone-200 type-caption font-medium text-stone-700">
              <span className="w-1.5 h-1.5 rounded-full bg-[#14532D]" aria-hidden="true" />
              <span>{AREA_LABELS[activeArea]}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onQuickAccessWarga}
              className="hidden md:inline-flex items-center h-9 px-3 text-sm font-medium text-stone-700 hover:text-[#14532D] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D]"
            >
              Layanan Warga
            </button>
          )}

          {!isDashboard && (
            <button type="button" onClick={onOpenDashboard}
              className="inline-flex items-center justify-center h-9 px-3 sm:px-4 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] whitespace-nowrap">
              {entryLabel}
            </button>
          )}
          {signedIn && (
            <button type="button" onClick={onSignOut} className="h-9 rounded-lg border border-stone-300 px-2.5 text-sm font-medium text-stone-700 hover:bg-stone-100 sm:px-3.5">
              Keluar
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg text-stone-700 hover:bg-stone-200/60 transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF8F4] px-4 py-4 space-y-1.5">
          {navItems.map((item) => {
            const isActive = activeArea === 'publik' && activePublicSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigatePublic(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center w-full min-h-[44px] text-left px-3.5 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#14532D] border border-stone-200'
                    : 'text-stone-800 hover:bg-stone-200/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <div className="pt-3 mt-2 border-t border-stone-200 space-y-2">
            {activeArea === 'publik' && (
              <button
                type="button"
                onClick={() => {
                  onQuickAccessWarga();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center w-full min-h-[44px] text-left px-3.5 py-2 text-sm font-medium text-stone-800 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Layanan Warga
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
