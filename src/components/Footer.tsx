import { ArrowUp, ArrowUpRight } from 'lucide-react';
import {
  KODE_KABUPATEN_ACEH_BARAT,
  KODE_POS_ACEH_BARAT,
  TOTAL_GAMPONG_ACEH_BARAT,
  TOTAL_KECAMATAN_ACEH_BARAT,
} from '../data/acehBaratData.ts';
import { PROGRAM_CATALOG } from '../data/seedData.ts';
import { BrandMark } from './BrandMark.tsx';
import type { PublicSection } from './Header.tsx';

interface FooterProps {
  wilayahLayanan: string;
  namaResmiDomain: string;
  onNavigatePublic: (section: PublicSection) => void;
  onQuickAccess: () => void;
}

const FOOTER_PROGRAM_SLUGS = new Set([
  'siaga-hukum',
  'sunat-kesehatan',
  'beasiswa-pendidikan',
  'gampong-digital',
  'program-humanis',
  'pendampingan-bumg',
]);

export function Footer({
  wilayahLayanan,
  namaResmiDomain,
  onNavigatePublic,
  onQuickAccess,
}: FooterProps) {
  const featuredPrograms = PROGRAM_CATALOG.filter((p) => FOOTER_PROGRAM_SLUGS.has(p.slug));
  const wilayahSummary =
    wilayahLayanan === 'Aceh Barat (322 Gampong)'
      ? `Kabupaten Aceh Barat (${TOTAL_KECAMATAN_ACEH_BARAT} Kecamatan · ${TOTAL_GAMPONG_ACEH_BARAT} Gampong)`
      : wilayahLayanan;

  return (
    <footer className="border-t border-stone-200 bg-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Kolom 1: Identitas & Sekretariat */}
        <div className="lg:col-span-4 space-y-4">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark />
            <span className="type-brand text-stone-900">Yayasan Pemuda Santri</span>
          </div>
          <p className="type-body-sm text-stone-600 max-w-sm">
            Pendampingan hukum aparatur gampong, sunat cauter bersubsidi, klinik berkas beasiswa santri, dan halaman digital gampong untuk Kabupaten Aceh Barat.
          </p>
          <div className="pt-4 border-t border-stone-200 space-y-1.5 type-caption text-stone-600">
            <div>Sekretariat: Meulaboh, Kabupaten Aceh Barat</div>
            <div>
              Cakupan Wilayah: {TOTAL_KECAMATAN_ACEH_BARAT} Kecamatan · {TOTAL_GAMPONG_ACEH_BARAT} Gampong{' '}
              <span className="technical-text text-stone-700">
                (Kode {KODE_KABUPATEN_ACEH_BARAT} · {KODE_POS_ACEH_BARAT})
              </span>
            </div>
            <div>Program sosial didanai sponsor mitra tanpa penggalangan dana publik</div>
          </div>
        </div>

        {/* Kolom 2: Jelajahi */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="type-label text-stone-900">Jelajahi</h2>
          <ul className="space-y-2.5">
            {[
              { id: 'beranda' as const, label: 'Beranda' },
              { id: 'program' as const, label: 'Delapan Program' },
              { id: 'gampong' as const, label: 'Direktori Gampong' },
              { id: 'berita' as const, label: 'Berita Gampong' },
              { id: 'kalender' as const, label: 'Kalender Bersama' },
            ].map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onNavigatePublic(item.id)}
                  className="text-sm text-stone-600 hover:text-[#14532D] transition-colors text-left cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Kolom 3: Program Utama */}
        <div className="lg:col-span-3 space-y-3">
          <h2 className="type-label text-stone-900">Program Utama</h2>
          <ul className="space-y-2.5">
            {featuredPrograms.map((prog) => (
              <li key={prog.slug}>
                <a
                  href={`/program/${prog.slug}`}
                  className="group inline-flex items-center gap-2 text-sm text-stone-600 hover:text-[#14532D] transition-colors"
                >
                  <span className="technical-text text-stone-500 group-hover:text-[#14532D]">
                    {prog.kode}
                  </span>
                  <span>{prog.nama}</span>
                  <ArrowUpRight
                    className="w-3.5 h-3.5 text-stone-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    strokeWidth={1.5}
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Kolom 4: Akses Platform */}
        <div className="lg:col-span-3 space-y-3">
          <h2 className="type-label text-stone-900">Pendaftaran</h2>
          <div className="space-y-3">
            <div>
              <button
                type="button"
                onClick={onQuickAccess}
                className="text-sm font-medium text-stone-900 hover:text-[#14532D] transition-colors cursor-pointer text-left"
              >
                Layanan Warga
              </button>
              <div className="type-caption text-stone-600 mt-0.5">
                Daftar sunat, beasiswa & kegiatan humanis
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Colophon */}
      <div className="border-t border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 type-caption text-stone-600">
            <span>© 2026 Yayasan Pemuda Santri</span>
            <span className="text-stone-400" aria-hidden="true">·</span>
            <span>{wilayahSummary}</span>
            <span className="text-stone-400" aria-hidden="true">·</span>
            <span className="technical-text text-stone-700">{namaResmiDomain}</span>
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-[#14532D] transition-colors cursor-pointer shrink-0"
          >
            <span>Kembali ke atas</span>
            <ArrowUp className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </footer>
  );
}
