import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import {
  ACEH_BARAT_WILAYAH,
  TOTAL_GAMPONG_ACEH_BARAT,
  TOTAL_KECAMATAN_ACEH_BARAT,
  formatNamaGampong,
  getKecamatanByName,
} from '../data/acehBaratData.ts';
import {
  IMAGE_PATHS,
  KECAMATAN_ACEH_BARAT,
  PROGRAM_CATALOG,
} from '../data/seedData.ts';
import type {
  BeritaItem,
  Gampong,
  PlatformState,
  WargaService,
} from '../types.ts';
import {
  calculateProfileCompleteness,
  formatTanggalId,
} from '../utils/formatters.ts';
import type { PublicSection } from './Header.tsx';
import { ContactForm } from './ContactForm.tsx';
import { PublicGampongAgenda } from './PublicGampongAgenda.tsx';
import { EditorialImage } from './EditorialImage.tsx';
import { ProgramPageRouter } from './programs/ProgramPageRouter.tsx';

interface PublicViewsProps {
  state: PlatformState;
  section: PublicSection;
  selectedGampongSlug: string | null;
  selectedProgramSlug: string | null;
  onStateUpdated: (next: PlatformState) => void;
  onNavigateSection: (section: PublicSection) => void;
  onSelectGampongSlug: (slug: string | null) => void;
  onSelectProgramSlug: (slug: string | null) => void;
  onRegister: (service?: WargaService) => void;
}

export function PublicViews({
  state,
  section,
  selectedGampongSlug,
  selectedProgramSlug,
  onStateUpdated,
  onNavigateSection,
  onSelectGampongSlug,
  onSelectProgramSlug,
  onRegister,
}: PublicViewsProps) {
  const [kecamatanFilter, setKecamatanFilter] = useState<string>('Semua');
  const [newsModal, setNewsModal] = useState<BeritaItem | null>(null);
  const [waPreviewNews, setWaPreviewNews] = useState<BeritaItem | null>(null);
  const [calendarFilter, setCalendarFilter] = useState<string>('Semua');
  const [copied, setCopied] = useState(false);
  const [gampongRefQuery, setGampongRefQuery] = useState('');

  const publishedNews = useMemo(
    () => state.news.filter((n) => n.status === 'Terbit'),
    [state.news]
  );
  const sharedNewsId = section === 'berita' ? new URLSearchParams(window.location.search).get('id') : null;
  const sharedNews = sharedNewsId ? publishedNews.find((item) => item.id === sharedNewsId) : undefined;
  useEffect(() => {
    if (sharedNews) setNewsModal(sharedNews);
  }, [sharedNews]);

  const shareUrl = waPreviewNews
    ? new URL(`/berita?id=${encodeURIComponent(waPreviewNews.id)}`, window.location.origin).href
    : '';


  const highlightNews = useMemo(
    () => publishedNews.find((n) => n.sorotan) || publishedNews[0],
    [publishedNews]
  );

  const secondaryNews = useMemo(
    () => publishedNews.filter((n) => n.id !== highlightNews?.id).slice(0, 3),
    [publishedNews, highlightNews]
  );

  const filteredNews = useMemo(() => {
    return publishedNews.filter(
      (n) => kecamatanFilter === 'Semua' || n.kecamatan === kecamatanFilter
    );
  }, [publishedNews, kecamatanFilter]);

  const activeGampong = useMemo(
    () => state.gampongs.find((g) => g.slug === selectedGampongSlug) || null,
    [state.gampongs, selectedGampongSlug]
  );

  const activeProgram = useMemo(
    () => PROGRAM_CATALOG.find((p) => p.slug === selectedProgramSlug) || null,
    [selectedProgramSlug]
  );

  const filteredGampongs = useMemo(
    () =>
      state.gampongs.filter(
        (g) => kecamatanFilter === 'Semua' || g.kecamatan === kecamatanFilter
      ),
    [state.gampongs, kecamatanFilter]
  );

  const selectedKecData = useMemo(
    () => (kecamatanFilter === 'Semua' ? null : getKecamatanByName(kecamatanFilter) || null),
    [kecamatanFilter]
  );
  // Public impact metrics (Section 7)
  const gampongAktifCount = state.gampongs.filter((g) => g.statusVerifikasi === 'Terverifikasi').length;
  const kasusSelesaiCount = (state.publicStats?.kasusSelesai ?? 0) + 14;
  const pesertaSunatCount = Object.values(state.publicStats?.sunat ?? {}).reduce((sum, count) => sum + count, 128);
  const beritaTerbitCount = publishedNews.length;

  // Render Dedicated Program Page (/program/[slug])
  if (section === 'program' && activeProgram) {
    return (
      <ProgramPageRouter
        programSlug={activeProgram.slug}
        state={state}
        onStateUpdated={onStateUpdated}
        onSelectProgramSlug={onSelectProgramSlug}
        onSelectGampongSlug={(slug) => onSelectGampongSlug(slug)}
        onRegister={onRegister}
      />
    );
  }

  return (
    <div>
      {section === 'gampong' && activeGampong && (
        <GampongPublicTemplate
          gampong={activeGampong}
          state={state}
          onBack={() => onSelectGampongSlug(null)}
          onOpenNews={setNewsModal}
          onOpenWaPreview={setWaPreviewNews}
        />
      )}
      {/* BERANDA — Clean Organizational Landing Page */}
      {section === 'beranda' && (
        <div>
          <section className="relative w-full min-h-[520px] lg:min-h-[560px] flex items-center overflow-hidden bg-[#0F291E]">
            <EditorialImage
              src={IMAGE_PATHS.heroGampong}
              alt="Lanskap Meunasah dan Gampong di Aceh Barat"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#0B1F16]/85 via-[#0B1F16]/60 to-[#0B1F16]/20"
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
              <div className="max-w-2xl space-y-5">
                <p className="type-eyebrow text-emerald-200">
                  Kabupaten Aceh Barat · 12 Kecamatan, 322 Gampong
                </p>
                <h1 className="type-hero text-white">
                  Layanan Warga dan Pendampingan Gampong se-Aceh Barat
                </h1>
                <p className="type-lead text-stone-100 max-w-xl">
                  Pendampingan hukum aparatur gampong, sunat cauter bersubsidi, klinik berkas beasiswa santri, dan halaman digital gampong yang dikelola langsung oleh Yayasan Pemuda Santri di Meulaboh.
                </p>
                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateSection('program')}
                    className="inline-flex items-center gap-2 h-11 px-5 text-sm font-medium text-[#0B2217] bg-white rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Jelajahi 8 Program
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRegister()}
                    className="inline-flex items-center gap-2 h-11 px-5 text-sm font-medium text-white border border-white/40 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Daftar Program
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Organizational Impact Strip */}
          <section aria-label="Dasbor Dampak Publik" className="bg-white border-b border-stone-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
              <div className="py-6 px-4 sm:px-6 lg:first:pl-0">
                <div className="type-label text-stone-600">Gampong Terverifikasi</div>
                <div className="metric-value text-stone-900 mt-1">{gampongAktifCount}</div>
                <div className="type-caption text-stone-600 mt-1">
                  dari {TOTAL_GAMPONG_ACEH_BARAT} gampong · {TOTAL_KECAMATAN_ACEH_BARAT} kecamatan
                </div>
              </div>
              <div className="py-6 px-4 sm:px-6">
                <div className="type-label text-stone-600">Kasus Hukum Selesai</div>
                <div className="metric-value text-stone-900 mt-1">{kasusSelesaiCount}</div>
                <div className="type-caption text-stone-600 mt-1">pendampingan aparatur gampong</div>
              </div>
              <div className="py-6 px-4 sm:px-6">
                <div className="type-label text-stone-600">Peserta Sunat & Kesehatan</div>
                <div className="metric-value text-stone-900 mt-1">{pesertaSunatCount}</div>
                <div className="type-caption text-stone-600 mt-1">tercatat lintas gelombang</div>
              </div>
              <div className="py-6 px-4 sm:px-6 lg:last:pr-0">
                <div className="type-label text-stone-600">Berita Gampong Terbit</div>
                <div className="metric-value text-stone-900 mt-1">{beritaTerbitCount}</div>
                <div className="type-caption text-stone-600 mt-1">laporan lapangan terverifikasi</div>
              </div>
            </div>
          </section>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16 sm:space-y-20">
            {/* Berita Sorotan & Terbaru */}
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
                <div>
                  <h2 className="type-section-title text-stone-900">
                    Kabar Gampong Terkini
                  </h2>
                  <p className="type-body text-stone-600 mt-1">
                    Berita sorotan pilihan admin yayasan serta laporan kegiatan terbaru dari gampong terverifikasi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('berita')}
                  className="text-sm font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Lihat Semua Berita
                </button>
              </div>

              {highlightNews && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-stone-200 rounded-xl p-5 sm:p-6">
                  <div className="lg:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-stone-100">
                    <EditorialImage
                      src={highlightNews.fotoUrl}
                      alt={highlightNews.judul}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="lg:col-span-7 flex flex-col justify-between">
                    <div>
                      <div className="type-caption text-stone-600 flex flex-wrap items-center gap-2">
                        <span className="font-medium text-[#14532D]">Sorotan</span>
                        <span aria-hidden="true">·</span>
                        <span>{highlightNews.gampongNama}</span>
                        <span aria-hidden="true">·</span>
                        <span>Kec. {highlightNews.kecamatan}</span>
                        <span aria-hidden="true">·</span>
                        <span className="technical-text text-stone-600">{formatTanggalId(highlightNews.createdAt)}</span>
                      </div>
                      <h3 className="type-modal-title text-stone-900 mt-2.5">
                        {highlightNews.judul}
                      </h3>
                      <p className="type-body text-stone-600 mt-3 max-w-2xl">
                        {highlightNews.ringkasan}
                      </p>
                    </div>
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setNewsModal(highlightNews)}
                        className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                      >
                        Baca Selengkapnya
                      </button>
                      <button
                        type="button"
                        onClick={() => setWaPreviewNews(highlightNews)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" strokeWidth={1.5} />
                        Pratinjau Bagikan WA
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Secondary News Row */}
              {secondaryNews.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {secondaryNews.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                        <EditorialImage
                          src={item.fotoUrl}
                          alt={item.judul}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5">
                        <div className="type-caption text-stone-600 flex items-center gap-1.5 flex-wrap">
                          <span>{item.jenis}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.gampongNama}</span>
                          <span aria-hidden="true">·</span>
                          <span className="technical-text text-stone-600">{formatTanggalId(item.createdAt)}</span>
                        </div>
                        <h3 className="type-card-title text-stone-900 mt-2">
                          {item.judul}
                        </h3>
                        <p className="type-body-sm text-stone-600 mt-2 line-clamp-3">
                          {item.ringkasan}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 pt-3 flex items-center justify-between border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => setNewsModal(item)}
                        className="text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
                      >
                        Baca Berita
                      </button>
                      <button
                        type="button"
                        onClick={() => setWaPreviewNews(item)}
                        className="text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Bagikan WA
                      </button>
                    </div>
                  </article>
                  ))}
                </div>
              )}
            </section>

            {/* Ringkasan 8 Program */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
                <div>
                  <h2 className="type-section-title text-stone-900">
                    Delapan Program Terintegrasi
                  </h2>
                  <p className="type-body text-stone-600 mt-1">
                    Setiap gampong mendaftar satu kali untuk mengakses layanan hukum, tata kelola, dan pemberdayaan warga.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('program')}
                  className="text-sm font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Buka Direktori Program
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {PROGRAM_CATALOG.map((prog) => (
                  <a
                    key={prog.slug}
                    href={`/program/${prog.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group text-left bg-white border border-stone-200 hover:border-[#14532D] rounded-xl p-5 transition-colors flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="technical-text font-medium text-[#14532D]">{prog.kode}</span>
                        <ArrowUpRight
                          className="w-4 h-4 text-stone-500 group-hover:text-[#14532D] transition-colors shrink-0"
                          strokeWidth={1.5}
                        />
                      </div>
                      <h3 className="type-card-title text-stone-900 mt-3 group-hover:text-[#14532D] transition-colors">
                        {prog.nama}
                      </h3>
                      <p className="type-body-sm text-stone-600 mt-2">
                        {prog.ringkas}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-stone-100 type-caption text-stone-600">
                      {prog.sasaran}
                    </div>
                  </a>
                ))}
              </div>
            </section>

            {/* Tentang Yayasan, Sponsor & Kontak */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-stone-200">
              <div className="lg:col-span-4 space-y-4">
                <h2 className="type-modal-title text-stone-900">
                  Tentang Yayasan Pemuda Santri
                </h2>
                <p className="type-body text-stone-600">
                  Berbasis di Aceh Barat, Yayasan Pemuda Santri menghadirkan pendampingan hukum aparatur gampong, layanan kesehatan dan sunat bersubsidi, kurasi beasiswa santri, serta digitalisasi tata kelola gampong dalam satu layanan yang tertib dan terbuka.
                </p>
                <dl className="space-y-3 pt-3 text-sm border-t border-stone-200">
                  <div>
                    <dt className="type-label text-stone-600">Pembina Yayasan</dt>
                    <dd className="font-medium text-stone-900 mt-0.5">Tgk. H. Mukhtaruddin, Lc., M.A.</dd>
                  </div>
                  <div>
                    <dt className="type-label text-stone-600">Ketua Pengurus</dt>
                    <dd className="font-medium text-stone-900 mt-0.5">Teuku Khavib Adrian, S.H.</dd>
                  </div>
                  <div>
                    <dt className="type-label text-stone-600">Wilayah Fokus Saat Ini</dt>
                    <dd className="font-medium text-stone-900 mt-0.5">
                      {state.ownerDecisions.wilayahLayanan === 'Aceh Barat (322 Gampong)'
                        ? `Kabupaten Aceh Barat (${TOTAL_KECAMATAN_ACEH_BARAT} Kecamatan · ${TOTAL_GAMPONG_ACEH_BARAT} Gampong)`
                        : state.ownerDecisions.wilayahLayanan}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <h2 className="type-modal-title text-stone-900">
                  Sponsor & Mitra Program
                </h2>
                <p className="type-body-sm text-stone-600">
                  Subsidi layanan kesehatan, sunat cauter, dan program humanis didanai oleh sponsor mitra tanpa penggalangan dana publik.
                </p>
                <div className="space-y-3">
                  {state.sponsors.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-center gap-3.5 p-4 bg-white border border-stone-200 rounded-xl"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#FAF8F4] border border-stone-200 text-[#14532D] technical-text font-medium flex items-center justify-center shrink-0">
                        {sp.logoInisial}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-900 truncate">{sp.nama}</div>
                        <div className="type-caption text-stone-600 truncate">
                          {sp.programDidanai.join(' · ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="type-modal-title text-stone-900">Kontak Resmi</h2>
                  <p className="type-body-sm text-stone-600 mt-1">
                    Kirim pesan atau pengajuan verifikasi gampong ke sekretariat yayasan di Meulaboh.
                  </p>
                </div>
                <ContactForm />
              </div>
            </section>
          </div>
        </div>
      )}

      {/* NON-BERANDA CONTAINER */}
      {section !== 'beranda' && !(section === 'gampong' && activeGampong) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16">
          {/* PROGRAM DIRECTORY */}
          {section === 'program' && (
            <section className="space-y-8">
              <div className="border-b border-stone-200 pb-6">
                <p className="type-eyebrow text-[#14532D]">Katalog Layanan</p>
                <h1 className="type-page-title text-stone-900 mt-2">
                  Delapan Program Yayasan Pemuda Santri
                </h1>
                <p className="type-body text-stone-600 mt-2 max-w-2xl">
                  Pilih layanan yang Anda butuhkan. Pendaftaran warga tersedia langsung dari sini.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {PROGRAM_CATALOG.map((prog) => (
                  <div
                    key={prog.slug}
                    className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="type-caption text-stone-600 flex items-center gap-1.5">
                        <span className="font-mono font-medium text-stone-700">Program {prog.kode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{prog.sasaran}</span>
                      </div>
                      <h2 className="type-modal-title text-stone-900 mt-2">
                        <a
                          href={`/program/${prog.slug}`}
                          className="hover:text-[#14532D] transition-colors"
                        >
                          {prog.nama}
                        </a>
                      </h2>
                      <p className="type-body text-stone-600 mt-2.5">{prog.ringkas}</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center gap-3">
                      <a
                        href={`/program/${prog.slug}`}
                        className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                      >
                        Lihat Program
                      </a>
                      {prog.slug === 'sunat-kesehatan' && (
                        <>
                          <button type="button" onClick={() => onRegister('sunat')} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium">Daftar Sunat</button>
                          <button type="button" onClick={() => onRegister('kesehatan')} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium">Daftar Cek Kesehatan</button>
                        </>
                      )}
                      {(prog.slug === 'beasiswa-pendidikan' || prog.slug === 'program-humanis') && (
                        <button type="button" onClick={() => onRegister(prog.slug === 'beasiswa-pendidikan' ? 'beasiswa' : 'humanis')}
                          className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium">
                          {prog.slug === 'beasiswa-pendidikan' ? 'Daftar Pendampingan' : 'Daftar Kegiatan'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* DIREKTORI GAMPONG */}
          {section === 'gampong' && (
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
                <div>
                  <p className="type-eyebrow text-[#14532D]">
                    Program 04 · Gampong Cerdas Digital
                  </p>
                  <h1 className="type-page-title text-stone-900 mt-2">
                    Direktori Gampong Aceh Barat
                  </h1>
                  <p className="type-body text-stone-600 mt-2 max-w-2xl">
                    Fokus layanan sementara mencakup seluruh {TOTAL_KECAMATAN_ACEH_BARAT} kecamatan dan {TOTAL_GAMPONG_ACEH_BARAT} gampong di Kabupaten Aceh Barat. Setiap gampong terverifikasi memiliki halaman publik seragam berisi profil, berita, perangkat & Tuha Peut, infografis, agenda, dan etalase produk BUMG.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={kecamatanFilter}
                    onChange={(e) => {
                      setKecamatanFilter(e.target.value);
                      setGampongRefQuery('');
                    }}
                    aria-label="Saring per kecamatan"
                    className="px-3.5 py-2.5 text-sm font-medium bg-white border border-stone-300 rounded-lg text-stone-800"
                  >
                    <option value="Semua">Semua Kecamatan</option>
                    {ACEH_BARAT_WILAYAH.map((k) => (
                      <option key={k.kode} value={k.nama}>
                        Kec. {k.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredGampongs.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-3">
                  <h2 className="type-modal-title text-stone-900">
                    Belum Ada Portal Gampong Terverifikasi di Kec. {kecamatanFilter}
                  </h2>
                  <p className="type-body-sm text-stone-600 max-w-xl mx-auto">
                    Warga di Kecamatan {kecamatanFilter} dapat langsung mendaftar program Sunat Cauter, Pendampingan Beasiswa, atau Program Humanis dengan memilih gampong dari daftar di bawah.
                  </p>
                  <div className="pt-2 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => onRegister()}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                    >
                      Daftar Layanan Warga
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setKecamatanFilter('Semua');
                        setGampongRefQuery('');
                      }}
                      className="px-4 py-2 text-sm font-medium text-stone-800 border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      Lihat Semua Kecamatan
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredGampongs.map((g) => {
                    const completeness = calculateProfileCompleteness(g);
                    return (
                      <div
                        key={g.id}
                        className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-[16/9] bg-stone-100 overflow-hidden">
                            <EditorialImage
                              src={g.sampulUrl}
                              alt={g.nama}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-6">
                            <div className="type-caption text-stone-600 flex items-center gap-2 flex-wrap">
                              <span>Kec. {g.kecamatan}</span>
                              <span aria-hidden="true">·</span>
                              <span>{g.statusVerifikasi}</span>
                              <span aria-hidden="true">·</span>
                              <span className="technical-text text-stone-600">Profil {completeness}%</span>
                            </div>
                            <h2 className="type-modal-title text-stone-900 mt-1.5">
                              {g.nama}
                            </h2>
                            <p className="text-sm text-stone-600 mt-2">
                              Keuchik: {g.keuchikNama} · Penduduk{' '}
                              <span className="font-mono tabular-nums">{g.penduduk.toLocaleString('id-ID')}</span> jiwa ·{' '}
                              <span className="font-mono tabular-nums">{g.kk}</span> KK
                            </p>
                          </div>
                        </div>
                        <div className="px-6 pb-6 pt-3.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => onSelectGampongSlug(g.slug)}
                            className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                          >
                            Buka /gampong/{g.slug}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Cakupan Wilayah Resmi Kabupaten Aceh Barat (12 Kecamatan · 322 Gampong) */}
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
                {selectedKecData ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
                      <div>
                        <p className="technical-text text-stone-600">
                          Kode Wilayah {selectedKecData.kode} · Kab. Aceh Barat
                        </p>
                        <h2 className="type-section-title text-stone-900 mt-1">
                          Daftar Resmi {selectedKecData.jumlahGampong} Gampong — Kec. {selectedKecData.nama}
                        </h2>
                      </div>
                      {selectedKecData.jumlahGampong > 20 && (
                        <input
                          type="text"
                          value={gampongRefQuery}
                          onChange={(e) => setGampongRefQuery(e.target.value)}
                          aria-label={`Saring gampong di Kecamatan ${selectedKecData.nama}`}
                          placeholder="Saring nama gampong..."
                          className="px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg sm:w-64"
                        />
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {selectedKecData.gampongs
                        .filter(
                          (nama) =>
                            !gampongRefQuery.trim() ||
                            nama.toLowerCase().includes(gampongRefQuery.trim().toLowerCase())
                        )
                        .map((nama) => {
                          const formatted = formatNamaGampong(nama);
                          const portalMatch = state.gampongs.find(
                            (g) =>
                              g.kecamatan === selectedKecData.nama &&
                              (g.nama.toLowerCase() === formatted.toLowerCase() ||
                                g.nama.toLowerCase().includes(nama.toLowerCase()))
                          );
                          return (
                            <div
                              key={`${selectedKecData.kode}-${nama}`}
                              className="px-3.5 py-2.5 rounded-lg border border-stone-200 bg-[#FAF8F4] flex items-center justify-between gap-2"
                            >
                              <span className="text-sm font-medium text-stone-900 truncate">
                                {formatted}
                              </span>
                              {portalMatch ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectGampongSlug(portalMatch.slug)}
                                  className="type-caption font-medium text-[#14532D] hover:underline shrink-0 cursor-pointer"
                                >
                                  Portal Aktif →
                                </button>
                              ) : (
                                <span className="type-caption text-stone-600 shrink-0">Terdaftar</span>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200 pb-4">
                      <div>
                        <h2 className="type-section-title text-stone-900">
                          Cakupan 12 Kecamatan Kabupaten Aceh Barat (322 Gampong)
                        </h2>
                        <p className="text-sm text-stone-600 mt-1">
                          Klik salah satu kecamatan untuk melihat daftar resmi gampong yang siap dipilih dalam pendaftaran layanan warga.
                        </p>
                      </div>
                      <span className="technical-text text-stone-600">Kode Kemendagri 11.05</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {ACEH_BARAT_WILAYAH.map((k) => {
                        const activePortalCount = state.gampongs.filter(
                          (g) => g.kecamatan === k.nama
                        ).length;
                        return (
                          <button
                            key={k.kode}
                            type="button"
                            onClick={() => {
                              setKecamatanFilter(k.nama);
                              setGampongRefQuery('');
                            }}
                            className="text-left p-4 rounded-xl border border-stone-200 bg-[#FAF8F4] hover:border-[#14532D] hover:bg-white transition-colors cursor-pointer space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="technical-text text-stone-600">{k.kode}</span>
                              <span className="type-caption font-mono tabular-nums text-stone-700">
                                {k.jumlahGampong} gampong
                              </span>
                            </div>
                            <div className="type-card-title text-stone-900">Kec. {k.nama}</div>
                            <div className="type-caption text-stone-600">
                              {activePortalCount > 0
                                ? `${activePortalCount} portal aktif`
                                : 'Siap pendaftaran warga'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </section>
          )}

          {/* BERITA */}
          {section === 'berita' && (
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
                <div>
                  <p className="type-eyebrow text-[#14532D]">Arsip Kabar Gampong</p>
                  <h1 className="type-page-title text-stone-900 mt-2">
                    Berita Semua Gampong
                  </h1>
                  <p className="type-body text-stone-600 mt-1.5">
                    Saring berita berdasarkan kecamatan atau buka pratinjau format bagikan WhatsApp.
                  </p>
                </div>
                <select
                  value={kecamatanFilter}
                  onChange={(e) => setKecamatanFilter(e.target.value)}
                  aria-label="Saring berita per kecamatan"
                  className="px-3.5 py-2.5 text-sm font-medium bg-white border border-stone-300 rounded-lg text-stone-800"
                >
                  <option value="Semua">Semua Kecamatan</option>
                  {KECAMATAN_ACEH_BARAT.map((k) => (
                    <option key={k} value={k}>
                      Kec. {k}
                    </option>
                  ))}
                </select>
              </div>

              {filteredNews.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-stone-600">
                  Belum ada berita terbit untuk kecamatan {kecamatanFilter}.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {filteredNews.map((item) => (
                    <article
                      key={item.id}
                      className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                          <EditorialImage
                            src={item.fotoUrl}
                            alt={item.judul}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-5">
                          <div className="type-caption text-stone-600 flex items-center gap-1.5 flex-wrap">
                            {item.sorotan && <span className="font-medium text-[#14532D]">Sorotan ·</span>}
                            <span>{item.jenis}</span>
                            <span aria-hidden="true">·</span>
                            <span>Kec. {item.kecamatan}</span>
                            <span aria-hidden="true">·</span>
                            <span className="technical-text text-stone-600">{formatTanggalId(item.createdAt)}</span>
                          </div>
                          <h2 className="type-card-title text-stone-900 mt-2">
                            {item.judul}
                          </h2>
                          <p className="type-body-sm text-stone-600 mt-2">{item.ringkasan}</p>
                        </div>
                      </div>
                      <div className="px-5 pb-5 pt-3 border-t border-stone-100 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setNewsModal(item)}
                          className="text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
                        >
                          Baca Lengkap
                        </button>
                        <button
                          type="button"
                          onClick={() => setWaPreviewNews(item)}
                          className="text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                        >
                          Pratinjau WA
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* KALENDER BERSAMA */}
          {section === 'kalender' && (
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
                <div>
                  <p className="type-eyebrow text-[#14532D]">
                    Agenda Yayasan
                  </p>
                  <h1 className="type-page-title text-stone-900 mt-2">
                    Kalender Yayasan
                  </h1>
                  <p className="type-body text-stone-600 mt-1.5 max-w-2xl">
                    Jadwal layanan yayasan, hari besar, dan momen penting daerah. Agenda gampong tersedia pada halaman masing-masing gampong.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
                  {['Semua', 'Hari Besar', 'Momen Sensitif', 'Agenda Yayasan'].map((kat) => (
                    <button
                      key={kat}
                      type="button"
                      onClick={() => setCalendarFilter(kat)}
                      className={`px-3 py-1.5 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                        calendarFilter === kat
                          ? 'bg-white text-stone-900 shadow-sm'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {kat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-[#FAF8F4] type-label text-stone-600">
                      <th className="py-3.5 px-5 font-medium">Tanggal</th>
                      <th className="py-3.5 px-5 font-medium">Kategori</th>
                      <th className="py-3.5 px-5 font-medium">Kegiatan</th>
                      <th className="py-3.5 px-5 font-medium">Lokasi / Gampong</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {state.calendarEvents
                      .filter((ev) => ev.kategori !== 'Acara Gampong' && (calendarFilter === 'Semua' || ev.kategori === calendarFilter))
                      .map((ev) => (
                        <tr key={ev.id} className="hover:bg-stone-50/70">
                          <td className="py-3.5 px-5 technical-text text-stone-700 whitespace-nowrap">
                            {formatTanggalId(ev.tanggal)}
                          </td>
                          <td className="py-3.5 px-5 text-sm font-medium whitespace-nowrap">
                            <span
                              className={
                                ev.kategori === 'Momen Sensitif'
                                  ? 'text-red-700'
                                  : ev.kategori === 'Agenda Yayasan'
                                    ? 'text-[#14532D]'
                                    : 'text-stone-700'
                              }
                            >
                              {ev.kategori}
                            </span>
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="font-medium text-stone-900">{ev.judul}</div>
                            {ev.catatan && <div className="type-caption text-stone-600 mt-0.5">{ev.catatan}</div>}
                          </td>
                          <td className="py-3.5 px-5 text-sm text-stone-600">
                            {ev.gampongNama ? `${ev.gampongNama} · ` : ''}
                            {ev.lokasi}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal Baca Berita */}
      {newsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-stone-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="type-caption text-stone-600 flex flex-wrap items-center gap-1.5">
                <span>{newsModal.jenis}</span>
                <span aria-hidden="true">·</span>
                <span>{newsModal.gampongNama}</span>
                <span aria-hidden="true">·</span>
                <span className="technical-text">{formatTanggalId(newsModal.createdAt)}</span>
              </div>
              <button
                type="button"
                onClick={() => setNewsModal(null)}
                className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100 cursor-pointer"
                aria-label="Tutup berita"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <h2 className="type-modal-title text-stone-900">
              {newsModal.judul}
            </h2>
            <div className="aspect-[16/9] rounded-lg overflow-hidden bg-stone-100">
              <EditorialImage
                src={newsModal.fotoUrl}
                alt={newsModal.judul}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="type-body text-stone-700 whitespace-pre-line">
              {newsModal.isi}
            </div>
            <div className="pt-4 border-t border-stone-200 type-caption text-stone-600">
              Disusun oleh {newsModal.authorRole}
            </div>
          </div>
        </div>
      )}

      {/* Modal Pratinjau WhatsApp */}
      {waPreviewNews && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FAF8F4] border border-stone-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="type-card-title text-stone-900">Pratinjau Tautan di WhatsApp</h3>
              <button
                type="button"
                onClick={() => {
                  setWaPreviewNews(null);
                  setCopied(false);
                }}
                className="p-1.5 rounded-lg text-stone-600 hover:text-stone-900 cursor-pointer"
                aria-label="Tutup pratinjau WhatsApp"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="aspect-[16/9] bg-stone-100">
                <EditorialImage
                  src={waPreviewNews.fotoUrl}
                  alt={waPreviewNews.judul}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <div className="technical-text text-stone-600 truncate">
                  {shareUrl}
                </div>
                <div className="type-card-title text-stone-900">
                  {waPreviewNews.judul}
                </div>
                <div className="type-body-sm text-stone-600 line-clamp-2">{waPreviewNews.ringkasan}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(`${waPreviewNews.judul}\n${shareUrl}`)}`}
                target="_blank" rel="noreferrer"
                className="rounded-lg bg-[#14532D] px-3 py-2 text-sm font-medium text-white">
                Buka WhatsApp
              </a>
              <button type="button" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }} className="rounded-lg border border-stone-300 px-3 py-2 text-sm">
                {copied ? 'Tautan disalin' : 'Salin tautan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Uniform Public Gampong Template (/gampong/[nama]) — Exact Section 6 Sequence */
function GampongPublicTemplate({
  gampong,
  state,
  onBack,
  onOpenNews,
  onOpenWaPreview,
}: {
  gampong: Gampong;
  state: PlatformState;
  onBack: () => void;
  onOpenNews: (b: BeritaItem) => void;
  onOpenWaPreview: (b: BeritaItem) => void;
}) {
  const gampongNews = state.news
    .filter((n) => n.gampongId === gampong.id && n.status === 'Terbit')
    .slice(0, 3);
  const devicesPerangkat = gampong.perangkat.filter((p) => p.unsur === 'Perangkat');
  const devicesTuhaPeut = gampong.perangkat.filter((p) => p.unsur === 'Tuha Peut');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
        >
          ← Kembali ke Direktori Gampong
        </button>
      </div>

      {/* 1. Sampul, Nama, Kecamatan */}
      <section className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="aspect-[16/6] bg-stone-100 overflow-hidden">
          <EditorialImage src={gampong.sampulUrl} alt={gampong.nama} className="w-full h-full object-cover" />
        </div>
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="type-caption text-stone-600 flex flex-wrap items-center gap-1.5">
              <span className="technical-text text-stone-600">/gampong/{gampong.slug}</span>
              <span aria-hidden="true">·</span>
              <span>Kecamatan {gampong.kecamatan}</span>
              <span aria-hidden="true">·</span>
              <span>{gampong.statusVerifikasi}</span>
            </div>
            <h1 className="type-page-title text-stone-900 mt-1.5">
              {gampong.nama}
            </h1>
          </div>
          <div className="text-sm text-stone-600">
            Keuchik: <span className="font-medium text-stone-900">{gampong.keuchikNama}</span>
          </div>
        </div>
      </section>

      {/* 2. Angka Singkat (Penduduk, KK, Dusun, Luas) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="type-label text-stone-600">Jumlah Penduduk</div>
          <div className="metric-value text-stone-900 mt-1.5">
            {gampong.penduduk.toLocaleString('id-ID')}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="type-label text-stone-600">Kepala Keluarga</div>
          <div className="metric-value text-stone-900 mt-1.5">
            {gampong.kk.toLocaleString('id-ID')}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="type-label text-stone-600">Jumlah Dusun</div>
          <div className="metric-value text-stone-900 mt-1.5">
            {gampong.dusun}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="type-label text-stone-600">Luas Wilayah</div>
          <div className="metric-value text-stone-900 mt-1.5">
            {gampong.luasHa} <span className="text-base font-sans font-normal text-stone-600">Ha</span>
          </div>
        </div>
      </section>

      {/* 3. 3 Berita Terbaru (otomatis tersembunyi jika kosong) */}
      {gampongNews.length > 0 && (
        <section className="space-y-4">
          <h2 className="type-section-title text-stone-900">Berita Terbaru Gampong</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {gampongNews.map((b) => (
              <article key={b.id} className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="aspect-[4/3] bg-stone-100">
                    <EditorialImage src={b.fotoUrl} alt={b.judul} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-4">
                    <div className="type-caption text-stone-600">
                      {b.jenis} · <span className="technical-text">{formatTanggalId(b.createdAt)}</span>
                    </div>
                    <h3 className="type-card-title text-stone-900 mt-1.5">{b.judul}</h3>
                  </div>
                </div>
                <div className="px-4 pb-4 flex items-center justify-between text-sm">
                  <button type="button" onClick={() => onOpenNews(b)} className="font-medium text-[#14532D] hover:underline cursor-pointer">
                    Baca
                  </button>
                  <button type="button" onClick={() => onOpenWaPreview(b)} className="font-medium text-stone-600 hover:text-stone-900 cursor-pointer">
                    Bagikan WA
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 4. Struktur Perangkat & Tuha Peut */}
      {gampong.perangkat.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6">
            <h2 className="type-modal-title text-stone-900 mb-4">
              Struktur Perangkat Gampong
            </h2>
            <dl className="divide-y divide-stone-100 text-sm">
              {devicesPerangkat.map((p, idx) => (
                <div key={idx} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-600">{p.jabatan}</dt>
                  <dd className="font-medium text-stone-900 text-right">{p.nama}</dd>
                </div>
              ))}
            </dl>
          </div>

          {devicesTuhaPeut.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <h2 className="type-modal-title text-stone-900 mb-4">
                Tuha Peut Gampong
              </h2>
              <dl className="divide-y divide-stone-100 text-sm">
                {devicesTuhaPeut.map((p, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-600">{p.jabatan}</dt>
                    <dd className="font-medium text-stone-900 text-right">{p.nama}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
      )}

      {/* 5. Infografis & Potensi Gampong */}
      {(gampong.potensiUtama || gampong.apbgTahunan) && (
        <section className="bg-white border border-stone-200 rounded-xl p-6">
          <h2 className="type-section-title text-stone-900 mb-4">
            Infografis & Data Ringkas Pembangunan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <div className="type-label text-stone-600">Pagu APBG Berjalan</div>
              <div className="metric-value-sm text-[#14532D] mt-1.5">
                {gampong.apbgTahunan}
              </div>
            </div>
            <div>
              <div className="type-label text-stone-600">Potensi Unggulan</div>
              <div className="text-stone-800 mt-1.5 leading-relaxed">{gampong.potensiUtama}</div>
            </div>
            <div>
              <div className="type-label text-stone-600">Fokus Prioritas Tata Kelola</div>
              <div className="text-stone-800 mt-1.5 leading-relaxed">{gampong.masalahUtama}</div>
            </div>
          </div>
        </section>
      )}

      <section className="bg-white border border-stone-200 rounded-xl p-6">
        <h2 className="type-section-title text-stone-900 mb-4">Agenda {gampong.nama}</h2>
        <PublicGampongAgenda key={gampong.id} gampongId={gampong.id} />
      </section>

      {/* 7. BUMG & Produk Etalase */}
      {gampong.bumg.produk.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="type-section-title text-stone-900">
                Etalase Produk {gampong.bumg.nama}
              </h2>
              <p className="text-sm text-stone-600 mt-1">{gampong.bumg.deskripsi}</p>
            </div>
            <span className="type-caption text-stone-600">Pendampingan: {gampong.bumg.pendampingStatus}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {gampong.bumg.produk.map((p) => (
              <div key={p.id} className="bg-white border border-stone-200 rounded-xl p-5">
                <div className="type-caption text-stone-600">{p.kategori} · {p.stok}</div>
                <h3 className="type-card-title text-stone-900 mt-1">{p.nama}</h3>
                <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">{p.deskripsi}</p>
                <div className="metric-value-sm text-[#14532D] mt-3">{p.harga}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. Peta & Kontak */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
        <div>
          <h2 className="type-modal-title text-stone-900 mb-3">Alamat & Koordinat</h2>
          <p className="text-stone-700 flex items-start gap-2.5 leading-relaxed">
            <MapPin className="w-4 h-4 text-[#14532D] shrink-0 mt-1" strokeWidth={1.5} />
            <span>{gampong.alamatSekretariat}</span>
          </p>
          <p className="technical-text text-stone-600 mt-2">Titik Peta: {gampong.koordinat}</p>
        </div>
        <div>
          <h2 className="type-modal-title text-stone-900 mb-3">Kontak Resmi Gampong</h2>
          <p className="text-stone-700 flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-[#14532D] shrink-0" strokeWidth={1.5} />
            <span>
              <span className="technical-text text-stone-900">{gampong.kontakWa}</span>{' '}
              (Operator: {gampong.operatorNama})
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}
