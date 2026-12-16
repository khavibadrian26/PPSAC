import { useMemo, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Phone,
  Share2,
  X,
} from 'lucide-react';
import {
  IMAGE_PATHS,
  KECAMATAN_ACEH_BARAT,
  PROGRAM_CATALOG,
} from '../data/seedData.ts';
import type {
  BeritaItem,
  Gampong,
  PlatformState,
  UserRole,
} from '../types.ts';
import {
  calculateProfileCompleteness,
  formatTanggalId,
} from '../utils/formatters.ts';
import type { PublicSection } from './Header.tsx';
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
  onOpenPortalModal: () => void;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole, gampongId?: string) => void;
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
  onOpenPortalModal,
  onQuickAccess,
}: PublicViewsProps) {
  const [kecamatanFilter, setKecamatanFilter] = useState<string>('Semua');
  const [newsModal, setNewsModal] = useState<BeritaItem | null>(null);
  const [waPreviewNews, setWaPreviewNews] = useState<BeritaItem | null>(null);
  const [calendarFilter, setCalendarFilter] = useState<string>('Semua');
  const [contactSent, setContactSent] = useState(false);

  const publishedNews = useMemo(
    () => state.news.filter((n) => n.status === 'Terbit'),
    [state.news]
  );

  const highlightNews = useMemo(
    () => publishedNews.find((n) => n.sorotan) || publishedNews[0],
    [publishedNews]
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

  // Public impact metrics (Section 7)
  const gampongAktifCount = state.gampongs.filter((g) => g.statusVerifikasi === 'Terverifikasi').length;
  const kasusSelesaiCount = state.legalCases.filter((c) => c.status === 'Selesai').length + 14;
  const pesertaSunatCount = state.sunatRegistrations.length + 128;
  const beritaTerbitCount = publishedNews.length;

  // Render Single Gampong Public Page (/gampong/[nama])
  if (section === 'gampong' && activeGampong) {
    return (
      <GampongPublicTemplate
        gampong={activeGampong}
        state={state}
        onBack={() => onSelectGampongSlug(null)}
        onOpenNews={(b) => setNewsModal(b)}
        onOpenWaPreview={(b) => setWaPreviewNews(b)}
      />
    );
  }

  // Render Dedicated Program Page (/program/[slug])
  if (section === 'program' && activeProgram) {
    return (
      <ProgramPageRouter
        programSlug={activeProgram.slug}
        state={state}
        onStateUpdated={onStateUpdated}
        onSelectProgramSlug={onSelectProgramSlug}
        onSelectGampongSlug={(slug) => onSelectGampongSlug(slug)}
        onQuickAccess={onQuickAccess}
        onOpenPortalModal={onOpenPortalModal}
      />
    );
  }

  return (
    <div>
      {/* BERANDA — Clean Organizational Landing Page */}
      {section === 'beranda' && (
        <div>
          {/* Full-Bleed Clean Background Image Hero */}
          <section className="relative w-full min-h-[520px] lg:min-h-[600px] flex items-center overflow-hidden bg-[#0F291E]">
            <EditorialImage
              src={IMAGE_PATHS.heroGampong}
              alt="Lanskap Meunasah dan Gampong di Aceh Barat"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            {/* Measured Contrast Scrim (>= 4.5:1 text legibility, clean atmospheric fade) */}
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#0B2217]/90 via-[#0B2217]/70 to-[#0B2217]/25"
              aria-hidden="true"
            />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
              <div className="max-w-2xl space-y-6">
                <p className="text-xs font-medium tracking-widest uppercase text-emerald-200/90">
                  Aceh Barat · Layanan Warga & Tata Kelola Gampong
                </p>
                <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] leading-[1.12] font-semibold text-white">
                  Satu Platform Terpadu untuk Kemandirian Gampong dan Warga
                </h1>
                <p className="text-base sm:text-lg text-stone-200 leading-relaxed max-w-xl">
                  Yayasan Pemuda Santri menghadirkan delapan program pendampingan hukum, kesehatan anak, beasiswa santri, dan tata kelola digital gampong yang tertib serta transparan.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigateSection('program')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0B2217] bg-white rounded-lg hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Jelajahi 8 Program
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPortalModal}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white border border-white/40 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Masuk Portal
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Clean Full-Width Organizational Impact Strip */}
          <section aria-label="Dasbor Dampak Publik" className="bg-white border-b border-stone-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              <div>
                <div className="text-xs text-stone-500 font-medium">Gampong Terverifikasi</div>
                <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                  {gampongAktifCount}
                  <span className="text-xs font-sans font-normal text-stone-500 ml-1.5">/ 322 target</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500 font-medium">Kasus Hukum Selesai</div>
                <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                  {kasusSelesaiCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500 font-medium">Peserta Sunat & Kesehatan</div>
                <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                  {pesertaSunatCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500 font-medium">Berita Gampong Terbit</div>
                <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                  {beritaTerbitCount}
                </div>
              </div>
            </div>
          </section>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-20">

          {/* Berita Sorotan & Terbaru */}
          <section className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  Kabar Gampong Terkini
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  Berita sorotan pilihan admin yayasan serta laporan kegiatan terbaru dari gampong terverifikasi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('berita')}
                className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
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
                    <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#14532D]">Sorotan</span>
                      <span aria-hidden="true">·</span>
                      <span>{highlightNews.gampongNama}</span>
                      <span aria-hidden="true">·</span>
                      <span>Kec. {highlightNews.kecamatan}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTanggalId(highlightNews.createdAt)}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-stone-900 mt-2.5 leading-snug">
                      {highlightNews.judul}
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed mt-3 max-w-2xl">
                      {highlightNews.ringkasan}
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setNewsModal(highlightNews)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                    >
                      Baca Selengkapnya
                    </button>
                    <button
                      type="button"
                      onClick={() => setWaPreviewNews(highlightNews)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Pratinjau Bagikan WA
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Secondary News Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedNews.slice(0, 3).map((item) => (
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
                      <div className="text-xs text-stone-500 flex items-center gap-1.5 flex-wrap">
                        <span>{item.jenis}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.gampongNama}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatTanggalId(item.createdAt)}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-stone-900 mt-2 leading-snug">
                        {item.judul}
                      </h3>
                      <p className="text-xs text-stone-600 mt-2 leading-relaxed line-clamp-3">
                        {item.ringkasan}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => setNewsModal(item)}
                      className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                    >
                      Baca Berita
                    </button>
                    <button
                      type="button"
                      onClick={() => setWaPreviewNews(item)}
                      className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
                    >
                      Bagikan WA
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Ringkasan 8 Program */}
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  Delapan Program Terintegrasi
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  Setiap gampong mendaftar satu kali untuk mengakses layanan hukum, tata kelola, dan pemberdayaan warga.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateSection('program')}
                className="text-sm font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Buka Direktori Program
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {PROGRAM_CATALOG.map((prog) => (
                <button
                  key={prog.slug}
                  type="button"
                  onClick={() => onSelectProgramSlug(prog.slug)}
                  className="text-left bg-white border border-stone-200 hover:border-[#14532D] rounded-xl p-5 transition-colors flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-mono text-stone-500">
                      {prog.kode} · {prog.sasaran}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-stone-900 mt-2">
                      {prog.nama}
                    </h3>
                    <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                      {prog.ringkas}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-stone-100 text-xs font-semibold text-[#14532D] flex items-center gap-1">
                    Pelajari Alur
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Tentang Yayasan, Sponsor & Kontak */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-stone-200">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                Tentang Yayasan Pemuda Santri
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                Berbasis di Aceh Barat, Yayasan Pemuda Santri menghadirkan pendampingan hukum aparatur gampong, pelayanan kesehatan dan sunat bersubsidi, kurasi beasiswa santri, serta digitalisasi tata kelola gampong dalam satu ekosistem terpercaya.
              </p>
              <dl className="space-y-3 pt-2 text-sm border-t border-stone-200">
                <div>
                  <dt className="text-xs font-medium text-stone-500">Pembina Yayasan</dt>
                  <dd className="font-medium text-stone-900">Tgk. H. Mukhtaruddin, Lc., M.A.</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-stone-500">Ketua Pengurus</dt>
                  <dd className="font-medium text-stone-900">Teuku Khavib Adrian, S.H.</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-stone-500">Wilayah Fokus Saat Ini</dt>
                  <dd className="font-medium text-stone-900">{state.ownerDecisions.wilayahLayanan}</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                Sponsor & Mitra Program
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                Subsidi layanan kesehatan, sunat cauter, dan program humanis didanai oleh sponsor mitra tanpa penggalangan dana publik.
              </p>
              <div className="space-y-3">
                {state.sponsors.map((sp) => (
                  <div
                    key={sp.id}
                    className="flex items-center gap-3.5 p-3.5 bg-white border border-stone-200 rounded-xl"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#14532D] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                      {sp.logoInisial}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-stone-900 truncate">{sp.nama}</div>
                      <div className="text-xs text-stone-500 truncate">
                        {sp.programDidanai.join(' · ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-stone-900">Kontak Resmi</h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                Kirim pesan atau pengajuan verifikasi gampong ke sekretariat yayasan di Meulaboh.
              </p>
              {contactSent ? (
                <div className="p-4 rounded-xl bg-white border border-[#14532D] text-xs text-stone-800 space-y-2">
                  <div className="font-semibold text-[#14532D]">Pesan Tercatat</div>
                  <p>Tim sekretariat Yayasan Pemuda Santri akan menghubungi Anda melalui WhatsApp resmi.</p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Kirim pesan lain
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setContactSent(true);
                  }}
                  className="space-y-2.5"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nama / Asal Gampong"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Nomor WhatsApp"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Keperluan singkat"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#14532D]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                  >
                    Kirim Pesan
                  </button>
                </form>
              )}
            </div>
          </section>
          </div>
        </div>
      )}

      {/* NON-BERANDA CONTAINER */}
      {section !== 'beranda' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16">
      {/* PROGRAM DIRECTORY */}
      {section === 'program' && (
        <section className="space-y-8">
          <div className="border-b border-stone-200 pb-6">
            <p className="text-xs uppercase tracking-widest text-stone-500">Katalog Layanan</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2">
              Delapan Program Yayasan Pemuda Santri
            </h1>
            <p className="text-sm text-stone-600 mt-2 max-w-2xl leading-relaxed">
              Pilih program untuk membaca mekanisme kerja, persyaratan, serta akses pendaftaran warga atau aparatur gampong. Informasi biaya langganan Siaga Hukum hanya ditampilkan di dalam Portal Gampong.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PROGRAM_CATALOG.map((prog) => (
              <div
                key={prog.slug}
                className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-stone-500 font-mono">
                    Program {prog.kode} · {prog.sasaran}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900 mt-2">
                    {prog.nama}
                  </h2>
                  <p className="text-sm text-stone-600 mt-2.5 leading-relaxed">{prog.ringkas}</p>
                  <div className="mt-4 p-3.5 bg-[#FAF8F4] border border-stone-200 rounded-lg text-xs text-stone-700 leading-relaxed">
                    <span className="font-semibold text-stone-900">Alur sistem: </span>
                    {prog.alur}
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectProgramSlug(prog.slug)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                  >
                    Buka Halaman Program
                  </button>
                  {['sunat-kesehatan', 'beasiswa-pendidikan', 'program-humanis'].includes(prog.slug) && (
                    <button
                      type="button"
                      onClick={() => onQuickAccess('warga', 'warga')}
                      className="px-4 py-2 text-xs font-semibold text-stone-800 border border-stone-300 rounded-lg hover:bg-stone-100 cursor-pointer"
                    >
                      Daftar via Akun Warga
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
              <p className="text-xs uppercase tracking-widest text-stone-500">
                Program 04 · Gampong Cerdas Digital
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2">
                Direktori Gampong Aceh Barat
              </h1>
              <p className="text-sm text-stone-600 mt-2 max-w-2xl">
                Setiap gampong memiliki halaman publik seragam berisi data singkat, berita, perangkat & Tuha Peut, infografis, agenda, dan etalase produk BUMG.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={kecamatanFilter}
                onChange={(e) => setKecamatanFilter(e.target.value)}
                aria-label="Saring per kecamatan"
                className="px-3 py-2 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-800"
              >
                <option value="Semua">Semua Kecamatan</option>
                {KECAMATAN_ACEH_BARAT.map((k) => (
                  <option key={k} value={k}>
                    Kec. {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {state.gampongs
              .filter((g) => kecamatanFilter === 'Semua' || g.kecamatan === kecamatanFilter)
              .map((g) => {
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
                        <div className="text-xs text-stone-500 flex items-center gap-2 flex-wrap">
                          <span>Kec. {g.kecamatan}</span>
                          <span aria-hidden="true">·</span>
                          <span>{g.statusVerifikasi}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Profil {completeness}%</span>
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-stone-900 mt-1.5">
                          {g.nama}
                        </h2>
                        <p className="text-xs text-stone-600 mt-2">
                          Keuchik: {g.keuchikNama} · Penduduk{' '}
                          <span className="font-mono tabular-nums">{g.penduduk.toLocaleString('id-ID')}</span> jiwa ·{' '}
                          <span className="font-mono tabular-nums">{g.kk}</span> KK
                        </p>
                      </div>
                    </div>
                    <div className="px-6 pb-6 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectGampongSlug(g.slug)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                      >
                        Buka /gampong/{g.slug}
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAccess('gampong', 'operator', g.id)}
                        className="text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Kelola Portal Gampong
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* BERITA */}
      {section === 'berita' && (
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-500">Arsip Kabar Gampong</p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2">
                Berita Semua Gampong
              </h1>
              <p className="text-sm text-stone-600 mt-1">
                Saring berita berdasarkan kecamatan atau buka pratinjau format bagikan WhatsApp.
              </p>
            </div>
            <select
              value={kecamatanFilter}
              onChange={(e) => setKecamatanFilter(e.target.value)}
              aria-label="Saring berita per kecamatan"
              className="px-3 py-2 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-800"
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
                      <div className="text-xs text-stone-500 flex items-center gap-1.5 flex-wrap">
                        {item.sorotan && <span className="font-semibold text-[#14532D]">Sorotan ·</span>}
                        <span>{item.jenis}</span>
                        <span aria-hidden="true">·</span>
                        <span>Kec. {item.kecamatan}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatTanggalId(item.createdAt)}</span>
                      </div>
                      <h2 className="font-display text-lg font-semibold text-stone-900 mt-2 leading-snug">
                        {item.judul}
                      </h2>
                      <p className="text-xs text-stone-600 mt-2 leading-relaxed">{item.ringkasan}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-2 border-t border-stone-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setNewsModal(item)}
                      className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                    >
                      Baca Lengkap
                    </button>
                    <button
                      type="button"
                      onClick={() => setWaPreviewNews(item)}
                      className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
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
              <p className="text-xs uppercase tracking-widest text-stone-500">
                Program 06 · Mesin Kalender Terpadu
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2">
                Kalender Bersama Yayasan & Gampong
              </h1>
              <p className="text-sm text-stone-600 mt-1 max-w-2xl">
                Memuat hari besar, momen sensitif daerah, jadwal layanan yayasan, dan agenda resmi gampong untuk mencegah bentrok kegiatan.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
              {['Semua', 'Hari Besar', 'Momen Sensitif', 'Agenda Yayasan', 'Acara Gampong'].map((kat) => (
                <button
                  key={kat}
                  type="button"
                  onClick={() => setCalendarFilter(kat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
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

          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-[#FAF8F4] text-xs font-semibold text-stone-600">
                  <th className="py-3.5 px-5">Tanggal</th>
                  <th className="py-3.5 px-5">Kategori</th>
                  <th className="py-3.5 px-5">Kegiatan</th>
                  <th className="py-3.5 px-5">Lokasi / Gampong</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {state.calendarEvents
                  .filter((ev) => calendarFilter === 'Semua' || ev.kategori === calendarFilter)
                  .map((ev) => (
                    <tr key={ev.id} className="hover:bg-stone-50/70">
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-stone-700 whitespace-nowrap">
                        {formatTanggalId(ev.tanggal)}
                      </td>
                      <td className="py-3.5 px-5 text-xs font-medium">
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
                        {ev.catatan && <div className="text-xs text-stone-500 mt-0.5">{ev.catatan}</div>}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-stone-600">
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
              <div className="text-xs text-stone-500">
                {newsModal.jenis} · {newsModal.gampongNama} · {formatTanggalId(newsModal.createdAt)}
              </div>
              <button
                type="button"
                onClick={() => setNewsModal(null)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="Tutup berita"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 leading-snug">
              {newsModal.judul}
            </h2>
            <div className="aspect-[16/9] rounded-lg overflow-hidden bg-stone-100">
              <EditorialImage
                src={newsModal.fotoUrl}
                alt={newsModal.judul}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
              {newsModal.isi}
            </div>
            <div className="pt-4 border-t border-stone-200 text-xs text-stone-500">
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
              <h3 className="font-semibold text-stone-900 text-sm">Pratinjau Tautan di WhatsApp</h3>
              <button
                type="button"
                onClick={() => setWaPreviewNews(null)}
                className="p-1 rounded text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
              <div className="aspect-[16/9] bg-stone-100">
                <EditorialImage
                  src={waPreviewNews.fotoUrl}
                  alt={waPreviewNews.judul}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-1">
                <div className="text-[11px] font-mono text-stone-500">
                  {state.ownerDecisions.namaResmiDomain}/berita/{waPreviewNews.id}
                </div>
                <div className="text-sm font-semibold text-stone-900 leading-snug">
                  {waPreviewNews.judul}
                </div>
                <div className="text-xs text-stone-600 line-clamp-2">{waPreviewNews.ringkasan}</div>
              </div>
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
  const gampongAgenda = state.calendarEvents.filter((e) => e.gampongId === gampong.id);
  const devicesPerangkat = gampong.perangkat.filter((p) => p.unsur === 'Perangkat');
  const devicesTuhaPeut = gampong.perangkat.filter((p) => p.unsur === 'Tuha Peut');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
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
            <div className="text-xs font-mono text-stone-500">
              /gampong/{gampong.slug} · Kecamatan {gampong.kecamatan} · {gampong.statusVerifikasi}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-1.5">
              {gampong.nama}
            </h1>
          </div>
          <div className="text-xs text-stone-600">
            Keuchik: <span className="font-semibold text-stone-900">{gampong.keuchikNama}</span>
          </div>
        </div>
      </section>

      {/* 2. Angka Singkat (Penduduk, KK, Dusun, Luas) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Jumlah Penduduk</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {gampong.penduduk.toLocaleString('id-ID')}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Kepala Keluarga</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {gampong.kk.toLocaleString('id-ID')}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Jumlah Dusun</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {gampong.dusun}
          </div>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <div className="text-xs text-stone-500">Luas Wilayah</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-stone-900 mt-1">
            {gampong.luasHa} Ha
          </div>
        </div>
      </section>

      {/* 3. 3 Berita Terbaru (otomatis tersembunyi jika kosong) */}
      {gampongNews.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-stone-900">Berita Terbaru Gampong</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {gampongNews.map((b) => (
              <article key={b.id} className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="aspect-[4/3] bg-stone-100">
                    <EditorialImage src={b.fotoUrl} alt={b.judul} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-stone-500">
                      {b.jenis} · {formatTanggalId(b.createdAt)}
                    </div>
                    <h3 className="font-display text-base font-semibold text-stone-900 mt-1.5">{b.judul}</h3>
                  </div>
                </div>
                <div className="px-4 pb-4 flex items-center justify-between text-xs">
                  <button type="button" onClick={() => onOpenNews(b)} className="font-semibold text-[#14532D] hover:underline cursor-pointer">
                    Baca
                  </button>
                  <button type="button" onClick={() => onOpenWaPreview(b)} className="text-stone-500 hover:text-stone-900 cursor-pointer">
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
            <h2 className="font-display text-xl font-semibold text-stone-900 mb-4">
              Struktur Perangkat Gampong
            </h2>
            <dl className="divide-y divide-stone-100 text-sm">
              {devicesPerangkat.map((p, idx) => (
                <div key={idx} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-stone-500">{p.jabatan}</dt>
                  <dd className="font-medium text-stone-900 text-right">{p.nama}</dd>
                </div>
              ))}
            </dl>
          </div>

          {devicesTuhaPeut.length > 0 && (
            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <h2 className="font-display text-xl font-semibold text-stone-900 mb-4">
                Tuha Peut Gampong
              </h2>
              <dl className="divide-y divide-stone-100 text-sm">
                {devicesTuhaPeut.map((p, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between gap-4">
                    <dt className="text-stone-500">{p.jabatan}</dt>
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
          <h2 className="font-display text-2xl font-semibold text-stone-900 mb-4">
            Infografis & Data Ringkas Pembangunan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <div className="text-xs text-stone-500">Pagu APBG Berjalan</div>
              <div className="font-mono font-semibold text-lg text-[#14532D] mt-1">
                {gampong.apbgTahunan}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500">Potensi Unggulan</div>
              <div className="text-stone-800 mt-1 leading-relaxed">{gampong.potensiUtama}</div>
            </div>
            <div>
              <div className="text-xs text-stone-500">Fokus Prioritas Tata Kelola</div>
              <div className="text-stone-800 mt-1 leading-relaxed">{gampong.masalahUtama}</div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Agenda Gampong */}
      {gampongAgenda.length > 0 && (
        <section className="bg-white border border-stone-200 rounded-xl p-6">
          <h2 className="font-display text-2xl font-semibold text-stone-900 mb-4">Agenda Gampong</h2>
          <div className="divide-y divide-stone-100 text-sm">
            {gampongAgenda.map((ev) => (
              <div key={ev.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-stone-500 mr-3">{formatTanggalId(ev.tanggal)}</span>
                  <span className="font-medium text-stone-900">{ev.judul}</span>
                </div>
                <span className="text-xs text-stone-500">{ev.lokasi}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. BUMG & Produk Etalase */}
      {gampong.bumg.produk.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                Etalase Produk {gampong.bumg.nama}
              </h2>
              <p className="text-xs text-stone-600 mt-1">{gampong.bumg.deskripsi}</p>
            </div>
            <span className="text-xs text-stone-500">Pendampingan: {gampong.bumg.pendampingStatus}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {gampong.bumg.produk.map((p) => (
              <div key={p.id} className="bg-white border border-stone-200 rounded-xl p-5">
                <div className="text-xs text-stone-500">{p.kategori} · {p.stok}</div>
                <h3 className="font-semibold text-stone-900 mt-1">{p.nama}</h3>
                <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{p.deskripsi}</p>
                <div className="font-mono text-sm font-semibold text-[#14532D] mt-3">{p.harga}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. Peta & Kontak */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
        <div>
          <h2 className="font-display text-xl font-semibold text-stone-900 mb-3">Alamat & Koordinat</h2>
          <p className="text-stone-700 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
            <span>{gampong.alamatSekretariat}</span>
          </p>
          <p className="font-mono text-xs text-stone-500 mt-2">Titik Peta: {gampong.koordinat}</p>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-stone-900 mb-3">Kontak Resmi Gampong</h2>
          <p className="text-stone-700 flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#14532D] shrink-0" />
            <span className="font-mono">{gampong.kontakWa}</span> (Operator: {gampong.operatorNama})
          </p>
        </div>
      </section>
    </div>
  );
}

