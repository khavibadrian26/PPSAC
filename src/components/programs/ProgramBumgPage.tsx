import { useState } from 'react';
import { ArrowRight, Store } from 'lucide-react';
import { IMAGE_PATHS } from '../../data/seedData.ts';
import type { PlatformState, UserRole } from '../../types.ts';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onSelectGampongSlug: (slug: string) => void;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole, gampongId?: string) => void;
}

export function ProgramBumgPage({ state, onSelectGampongSlug, onQuickAccess }: Props) {
  const [catFilter, setCatFilter] = useState('Semua');

  const allProducts = state.gampongs.flatMap((g) =>
    g.bumg.produk.map((p) => ({
      ...p,
      gampongId: g.id,
      gampongNama: g.nama,
      gampongSlug: g.slug,
      kecamatan: g.kecamatan,
      bumgNama: g.bumg.nama,
      pendampingStatus: g.bumg.pendampingStatus,
      kontakWa: g.kontakWa,
    }))
  );

  const categories = ['Semua', ...Array.from(new Set(allProducts.map((p) => p.kategori)))];
  const visibleProducts = allProducts.filter(
    (p) => catFilter === 'Semua' || p.kategori === catFilter
  );

  return (
    <div className="space-y-12">
      {/* Artisanal Showcase Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-amber-800">
              Program 08 · Pemberdayaan Ekonomi & Etalase BUMG
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
              Pendampingan BUMG & Etalase Produk Unggulan Gampong
            </h1>
            <p className="text-sm text-stone-600 mt-3 leading-relaxed">
              Setiap Badan Usaha Milik Gampong mengisi profil usaha dan produk unggulannya, mengajukan pendampingan manajemen, lalu mempublikasikan etalase resmi di halaman publik gampong.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onQuickAccess('gampong', 'operator', 'gmp-1')}
              className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
            >
              Kelola Etalase BUMG di Portal
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
            <EditorialImage
              src={IMAGE_PATHS.bumgProduk}
              alt="Produk Unggulan BUMG Aceh Barat"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Product Marketplace Catalogue */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Katalog Produk BUMG Lintas Gampong
            </h2>
            <p className="text-xs text-stone-600 mt-1">
              Produk olahan pangan, minyak atsiri nilam, dan komoditas unggulan yang terhubung langsung ke halaman gampong masing-masing.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                  catFilter === c
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-white text-stone-700 border-stone-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visibleProducts.map((p) => (
            <div key={p.id} className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs text-stone-500">
                  {p.kategori} · {p.stok}
                </div>
                <h3 className="font-display text-xl font-semibold text-stone-900 mt-1.5">{p.nama}</h3>
                <p className="text-xs text-stone-600 mt-2 leading-relaxed">{p.deskripsi}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-stone-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[#14532D]">{p.harga}</span>
                  <span className="text-[11px] text-stone-500">{p.bumgNama}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectGampongSlug(p.gampongSlug)}
                  className="w-full py-2 text-xs font-semibold text-stone-800 border border-stone-300 rounded-lg hover:bg-stone-100 cursor-pointer"
                >
                  Kunjungi Etalase {p.gampongNama}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Mentoring Progress Table */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Store className="w-5 h-5 text-[#14532D]" />
          <h2 className="font-display text-xl font-semibold text-stone-900">
            Status Pendampingan BUMG Gampong
          </h2>
        </div>
        <div className="divide-y divide-stone-100 text-xs">
          {state.gampongs.map((g) => (
            <div key={g.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-stone-900">
                  {g.bumg.nama} — {g.nama}
                </div>
                <div className="text-stone-500">
                  {g.bumg.laporanPerkembangan[0]?.ringkasan || g.bumg.deskripsi}
                </div>
              </div>
              <span className="font-semibold text-[#14532D] shrink-0">
                {g.bumg.pendampingStatus}
                {g.bumg.pendampingNama ? ` (${g.bumg.pendampingNama})` : ''}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
