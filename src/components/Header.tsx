import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { UserRole } from '../types.ts';

export type PublicSection = 'beranda' | 'program' | 'gampong' | 'berita' | 'kalender';

interface HeaderProps {
  activeArea: 'publik' | 'warga' | 'gampong' | 'pengelola';
  activePublicSection: PublicSection;
  currentRole: UserRole;
  onNavigatePublic: (section: PublicSection) => void;
  onOpenPortalModal: () => void;
}

export function Header({
  activeArea,
  activePublicSection,
  currentRole,
  onNavigatePublic,
  onOpenPortalModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: PublicSection; label: string }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'program', label: 'Program' },
    { id: 'gampong', label: 'Gampong' },
    { id: 'berita', label: 'Berita' },
    { id: 'kalender', label: 'Kalender' },
  ];

  const ctaLabel =
    activeArea === 'publik' && currentRole === 'publik' ? 'Masuk Portal' : 'Ganti Portal';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            onNavigatePublic('beranda');
            setMobileMenuOpen(false);
          }}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14532D] rounded"
        >
          Yayasan Pemuda Santri
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi Utama">
          {navItems.map((item) => {
            const isActive = activeArea === 'publik' && activePublicSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigatePublic(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#14532D] border-[#14532D]'
                    : 'text-stone-600 border-transparent hover:text-stone-900 hover:border-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPortalModal}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#14532D]"
          >
            {ctaLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2.5 rounded-lg text-stone-700 hover:bg-stone-200/60 transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF8F4] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigatePublic(item.id);
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-200/50 rounded-lg cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onOpenPortalModal();
              setMobileMenuOpen(false);
            }}
            className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
          >
            {ctaLabel}
          </button>
        </div>
      )}
    </header>
  );
}
