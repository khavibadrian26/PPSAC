import { useState } from 'react';
import { ArrowRight, CheckCircle2, MessageSquare, Sparkles, Smartphone } from 'lucide-react';
import type { PlatformState } from '../../types.ts';
import { calculateProfileCompleteness, formatTanggalId } from '../../utils/formatters.ts';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onSelectGampongSlug: (slug: string) => void;
}

export function ProgramGampongDigitalPage({
  state,
  onSelectGampongSlug,
}: Props) {
  const [previewId, setPreviewId] = useState(state.gampongs[0]?.id || 'gmp-1');
  const gampong = state.gampongs.find((g) => g.id === previewId) || state.gampongs[0];
  const completeness = calculateProfileCompleteness(gampong);
  const gampongNews = state.news.filter((n) => n.gampongId === gampong.id && n.status === 'Terbit');

  return (
    <div className="space-y-12">
      {/* Editorial Blueprint Header */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 sm:p-10 space-y-6">
        <div className="max-w-3xl">
          <div className="type-eyebrow text-[#14532D]">
            <span className="font-mono">Program 04</span> · Gampong Cerdas Digital
          </div>
          <h1 className="type-page-title text-stone-900 mt-2">
            Satu Templat Seragam untuk Seluruh Gampong & Penulisan Berita Berbantuan AI
          </h1>
          <p className="type-body text-stone-600 mt-3">
            Setiap gampong memiliki alamat halaman publik tetap (/gampong/[nama]) dengan urutan informasi seragam. Bagian yang belum terisi disembunyikan otomatis, sementara indikator kelengkapan mendorong operator melengkapi data.
          </p>
        </div>

        {/* 5-Question AI News Flow */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-5 border-t border-stone-200">
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
            <MessageSquare className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
            <div className="type-card-title text-stone-900">1. Jawab 5 Pertanyaan</div>
            <p className="type-body-sm text-stone-600">Operator cukup menjawab apa, kapan, di mana, siapa, dan hasil kegiatan—atau kirim pesan suara lewat WhatsApp.</p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
            <Sparkles className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
            <div className="type-card-title text-stone-900">2. AI Menyusun Berita</div>
            <p className="type-body-sm text-stone-600">Judul dibatasi 85 karakter, ringkasan otomatis rapi, foto dipotong seragam atau memakai sampul bawaan.</p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
            <CheckCircle2 className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
            <div className="type-card-title text-stone-900">3. Status Terpercaya (5×)</div>
            <p className="type-body-sm text-stone-600">Gampong yang sudah 5 kali lolos pemeriksaan admin memperoleh hak terbit langsung tanpa menunggu antrean.</p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
            <Smartphone className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
            <div className="type-card-title text-stone-900">4. Ringan & Rapi di WA</div>
            <p className="type-body-sm text-stone-600">Halaman dirancang ringan untuk ponsel sinyal lemah serta menampilkan foto, judul, dan ringkasan saat dibagikan ke WA.</p>
          </div>
        </div>
      </section>

      {/* Interactive Live Template Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-4">
          <h2 className="type-section-title text-stone-900">
            Inspektor Halaman Gampong
          </h2>
          <p className="type-body-sm text-stone-600">
            Pilih gampong di bawah untuk melihat status kelengkapan profil dan pratinjau struktur halaman publiknya.
          </p>
          <div className="space-y-2.5">
            {state.gampongs.map((g) => {
              const pct = calculateProfileCompleteness(g);
              const active = g.id === previewId;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setPreviewId(g.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14532D] text-white border-[#14532D]'
                      : 'bg-white text-stone-900 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex justify-between items-center type-caption">
                    <span className={active ? 'text-emerald-200' : 'text-stone-600'}>
                      Kec. {g.kecamatan}
                    </span>
                    <span className="technical-text font-medium">{pct}%</span>
                  </div>
                  <div className="type-card-title mt-1">{g.nama}</div>
                  <div className={`type-caption mt-1 ${active ? 'text-emerald-100' : 'text-stone-600'}`}>
                    Lolos moderasi: <span className="font-mono tabular-nums">{g.newsApprovedCount}/5</span>{' '}
                    {g.newsApprovedCount >= 5 ? '· Terpercaya' : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Miniature Blueprint Frame */}
        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 bg-[#FAF8F4] border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
            <span className="technical-text text-stone-600">/gampong/{gampong.slug}</span>
            <div className="flex flex-wrap items-center gap-4">
              <a href="/hubungi?program=gampong-digital"
                className="text-sm font-medium text-stone-700 hover:underline cursor-pointer"
              >
                Kelola sebagai Operator
              </a>
              <button
                type="button"
                onClick={() => onSelectGampongSlug(gampong.slug)}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
              >
                Buka Halaman Penuh <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5 aspect-[16/10] rounded-lg overflow-hidden bg-stone-100">
                <EditorialImage src={gampong.sampulUrl} alt={gampong.nama} className="w-full h-full object-cover" />
              </div>
              <div className="sm:col-span-7 space-y-2.5">
                <div className="type-caption text-stone-600">
                  Kecamatan {gampong.kecamatan} · {gampong.statusVerifikasi}
                </div>
                <h3 className="type-modal-title text-stone-900">{gampong.nama}</h3>
                <div className="space-y-1.5">
                  <div className="flex justify-between type-caption text-stone-600">
                    <span>Kelengkapan Profil</span>
                    <span className="technical-text font-medium">{completeness}%</span>
                  </div>
                  <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#14532D]" style={{ width: `${completeness}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center py-3.5 border-y border-stone-200">
              <div>
                <div className="type-caption text-stone-600">Penduduk</div>
                <div className="metric-value-sm text-stone-900 mt-0.5">{gampong.penduduk.toLocaleString('id-ID')}</div>
              </div>
              <div>
                <div className="type-caption text-stone-600">KK</div>
                <div className="metric-value-sm text-stone-900 mt-0.5">{gampong.kk}</div>
              </div>
              <div>
                <div className="type-caption text-stone-600">Dusun</div>
                <div className="metric-value-sm text-stone-900 mt-0.5">{gampong.dusun}</div>
              </div>
              <div>
                <div className="type-caption text-stone-600">Luas</div>
                <div className="metric-value-sm text-stone-900 mt-0.5">{gampong.luasHa} Ha</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                <div className="type-label text-stone-900 mb-2">Urutan Blok Halaman Publik</div>
                <ol className="list-decimal list-inside space-y-1.5 type-body-sm text-stone-600">
                  <li>Sampul, nama & kecamatan</li>
                  <li>Angka singkat (penduduk, KK, dusun, luas)</li>
                  <li>3 berita terbaru ({gampongNews.length} terbit)</li>
                  <li>Struktur perangkat & Tuha Peut ({gampong.perangkat.length} nama)</li>
                  <li>Infografis, Agenda & Etalase BUMG ({gampong.bumg.produk.length} produk)</li>
                </ol>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                <div className="type-label text-stone-900 mb-2">Berita Terbaru Tersedia</div>
                {gampongNews.length === 0 ? (
                  <p className="type-body-sm text-stone-600">Bagian berita otomatis disembunyikan hingga gampong menerbitkan berita pertama.</p>
                ) : (
                  <div className="space-y-2.5">
                    {gampongNews.slice(0, 2).map((n) => (
                      <div key={n.id} className="pb-2.5 border-b border-stone-200 last:border-b-0 last:pb-0">
                        <div className="text-sm font-medium text-stone-900 line-clamp-1">{n.judul}</div>
                        <div className="technical-text text-stone-600 mt-0.5">{formatTanggalId(n.createdAt)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
