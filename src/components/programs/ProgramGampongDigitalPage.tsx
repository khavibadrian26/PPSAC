import { useState } from 'react';
import { ArrowRight, CheckCircle2, MessageSquare, Sparkles, Smartphone } from 'lucide-react';
import type { PlatformState, UserRole } from '../../types.ts';
import { calculateProfileCompleteness, formatTanggalId } from '../../utils/formatters.ts';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onSelectGampongSlug: (slug: string) => void;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole, gampongId?: string) => void;
}

export function ProgramGampongDigitalPage({
  state,
  onSelectGampongSlug,
  onQuickAccess,
}: Props) {
  const [previewId, setPreviewId] = useState(state.gampongs[0]?.id || 'gmp-1');
  const gampong = state.gampongs.find((g) => g.id === previewId) || state.gampongs[0];
  const completeness = calculateProfileCompleteness(gampong);
  const gampongNews = state.news.filter((n) => n.gampongId === gampong.id && n.status === 'Terbit');

  return (
    <div className="space-y-12">
      {/* Editorial Blueprint Header */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="max-w-3xl">
          <div className="text-xs font-mono uppercase tracking-wider text-[#14532D]">
            Program 04 · Gampong Cerdas Digital
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
            Satu Templat Seragam untuk Seluruh Gampong & Penulisan Berita Berbantuan AI
          </h1>
          <p className="text-sm text-stone-600 mt-3 leading-relaxed">
            Setiap gampong memiliki alamat halaman publik tetap (/gampong/[nama]) dengan urutan informasi seragam. Bagian yang belum terisi disembunyikan otomatis, sementara indikator kelengkapan mendorong operator melengkapi data.
          </p>
        </div>

        {/* 5-Question AI News Flow */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-stone-200 text-xs">
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
            <MessageSquare className="w-4 h-4 text-[#14532D]" />
            <div className="font-semibold text-stone-900">1. Jawab 5 Pertanyaan</div>
            <p className="text-stone-600">Operator cukup menjawab apa, kapan, di mana, siapa, dan hasil kegiatan—atau kirim pesan suara lewat WhatsApp.</p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
            <Sparkles className="w-4 h-4 text-[#14532D]" />
            <div className="font-semibold text-stone-900">2. AI Menyusun Berita</div>
            <p className="text-stone-600">Judul dibatasi 85 karakter, ringkasan otomatis rapi, foto dipotong seragam atau memakai sampul bawaan.</p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#14532D]" />
            <div className="font-semibold text-stone-900">3. Status Terpercaya (5×)</div>
            <p className="text-stone-600">Gampong yang sudah 5 kali lolos pemeriksaan admin memperoleh hak terbit langsung tanpa menunggu antrean.</p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1.5">
            <Smartphone className="w-4 h-4 text-[#14532D]" />
            <div className="font-semibold text-stone-900">4. Ringan & Rapi di WA</div>
            <p className="text-stone-600">Halaman dirancang ringan untuk ponsel sinyal lemah serta menampilkan foto, judul, dan ringkasan saat dibagikan ke WA.</p>
          </div>
        </div>
      </section>

      {/* Interactive Live Template Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Inspektor Halaman Gampong
          </h2>
          <p className="text-xs text-stone-600">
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
                  <div className="flex justify-between items-center text-xs">
                    <span className={active ? 'text-emerald-200' : 'text-stone-500'}>
                      Kec. {g.kecamatan}
                    </span>
                    <span className="font-mono font-semibold">{pct}%</span>
                  </div>
                  <div className="font-semibold mt-1">{g.nama}</div>
                  <div className={`text-[11px] mt-1 ${active ? 'text-emerald-100' : 'text-stone-500'}`}>
                    Lolos moderasi: {g.newsApprovedCount}/5 {g.newsApprovedCount >= 5 ? '· Terpercaya' : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Miniature Blueprint Frame */}
        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 bg-[#FAF8F4] border-b border-stone-200 flex items-center justify-between text-xs">
            <span className="font-mono text-stone-600">/gampong/{gampong.slug}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onQuickAccess('gampong', 'operator', gampong.id)}
                className="font-medium text-stone-700 hover:underline cursor-pointer"
              >
                Kelola sebagai Operator
              </button>
              <button
                type="button"
                onClick={() => onSelectGampongSlug(gampong.slug)}
                className="inline-flex items-center gap-1 font-semibold text-[#14532D] hover:underline cursor-pointer"
              >
                Buka Halaman Penuh <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5 aspect-[16/10] rounded-lg overflow-hidden bg-stone-100">
                <EditorialImage src={gampong.sampulUrl} alt={gampong.nama} className="w-full h-full object-cover" />
              </div>
              <div className="sm:col-span-7 space-y-2">
                <div className="text-xs text-stone-500">
                  Kecamatan {gampong.kecamatan} · {gampong.statusVerifikasi}
                </div>
                <h3 className="font-display text-2xl font-semibold text-stone-900">{gampong.nama}</h3>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono text-stone-600">
                    <span>Kelengkapan Profil</span>
                    <span>{completeness}%</span>
                  </div>
                  <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#14532D]" style={{ width: `${completeness}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 text-center py-3 border-y border-stone-200 text-xs">
              <div>
                <div className="text-stone-500">Penduduk</div>
                <div className="font-mono font-semibold text-stone-900">{gampong.penduduk.toLocaleString('id-ID')}</div>
              </div>
              <div>
                <div className="text-stone-500">KK</div>
                <div className="font-mono font-semibold text-stone-900">{gampong.kk}</div>
              </div>
              <div>
                <div className="text-stone-500">Dusun</div>
                <div className="font-mono font-semibold text-stone-900">{gampong.dusun}</div>
              </div>
              <div>
                <div className="text-stone-500">Luas</div>
                <div className="font-mono font-semibold text-stone-900">{gampong.luasHa} Ha</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                <div className="font-semibold text-stone-900 mb-2">Urutan Blok Halaman Publik</div>
                <ol className="list-decimal list-inside space-y-1 text-stone-600">
                  <li>Sampul, nama & kecamatan</li>
                  <li>Angka singkat (penduduk, KK, dusun, luas)</li>
                  <li>3 berita terbaru ({gampongNews.length} terbit)</li>
                  <li>Struktur perangkat & Tuha Peut ({gampong.perangkat.length} nama)</li>
                  <li>Infografis, Agenda & Etalase BUMG ({gampong.bumg.produk.length} produk)</li>
                </ol>
              </div>
              <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
                <div className="font-semibold text-stone-900 mb-2">Berita Terbaru Tersedia</div>
                {gampongNews.length === 0 ? (
                  <p className="text-stone-500 italic">Bagian berita otomatis disembunyikan hingga gampong menerbitkan berita pertama.</p>
                ) : (
                  <div className="space-y-2">
                    {gampongNews.slice(0, 2).map((n) => (
                      <div key={n.id} className="pb-2 border-b border-stone-200 last:border-b-0 last:pb-0">
                        <div className="font-medium text-stone-900 line-clamp-1">{n.judul}</div>
                        <div className="text-stone-500 font-mono text-[11px]">{formatTanggalId(n.createdAt)}</div>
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
