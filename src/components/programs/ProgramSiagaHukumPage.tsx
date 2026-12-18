import { useState } from 'react';
import { ArrowRight, CheckSquare, EyeOff, Lock, Scale, ShieldCheck, Square } from 'lucide-react';
import type { LegalCategory, PlatformState } from '../../types.ts';

interface Props {
  state: PlatformState;
}

const TRIAGE_SOP: Record<
  LegalCategory,
  {
    docs: string[];
    defaultTenggat: number;
    contoh: string;
  }
> = {
  'Panggilan APH': {
    docs: [
      'Surat Panggilan Resmi Kepolisian / Kejaksaan',
      'SK Pengangkatan Keuchik / Perangkat Terkait',
      'Kronologi Singkat Peristiwa Kedinasan',
    ],
    defaultTenggat: 2,
    contoh: 'Pemanggilan klarifikasi oleh penyidik terkait pelaksanaan kegiatan fisik TA sebelumnya.',
  },
  'Temuan Inspektorat / BPK': {
    docs: ['Salinan LHP Inspektorat / BPK', 'Dokumen RAB & SPJ Pekerjaan Terkait', 'SK Penunjukan TPK'],
    defaultTenggat: 5,
    contoh: 'Tindak lanjut LHP batas waktu pengembalian administrasi SPJ saluran dusun.',
  },
  'Tata Kelola & Pengadaan': {
    docs: ['Dokumen RKPG / APBG Terkait', 'Berita Acara Musyawarah Gampong'],
    defaultTenggat: 14,
    contoh: 'Konsultasi mekanisme lelang terbuka pengadaan perlengkapan balai desa.',
  },
  'BUMG & Aset': {
    docs: ['AD/ART BUMG atau Daftar Inventaris Aset', 'SK Pengurus BUMG'],
    defaultTenggat: 14,
    contoh: 'Penataan legalitas penyertaan modal desa ke unit usaha BUMG.',
  },
  'Batas Tanah & Konflik BPD': {
    docs: [
      'SK Keuchik & Berita Acara Aset',
      'Peta Sketsa Bidang Tanah Gampong',
      'Risalah Mediasi Awal Tuha Peut',
    ],
    defaultTenggat: 21,
    contoh: 'Sengketa batas lahan kas gampong yang berbatasan dengan kebun warga.',
  },
  'Urusan Pribadi': {
    docs: ['Pernyataan Konteks Permasalahan'],
    defaultTenggat: 10,
    contoh: 'Perselisihan utang piutang pribadi di luar urusan pemerintahan gampong.',
  },
};

export function ProgramSiagaHukumPage({ state }: Props) {
  const [simKategori, setSimKategori] = useState<LegalCategory>('Panggilan APH');
  const [simTenggat, setSimTenggat] = useState<number>(2);
  const [checkedDocs, setCheckedDocs] = useState<boolean[]>([true, true, false]);

  const sop = TRIAGE_SOP[simKategori];
  const allDocsChecked = sop.docs.every((_, idx) => Boolean(checkedDocs[idx]));

  let simTingkat: 'Darurat' | 'Tinggi' | 'Biasa' | 'Ditolak otomatis' = 'Biasa';
  let simBatas = '48 jam (sesuai antrean)';
  let simAction = 'Ditugaskan otomatis ke advokat dengan beban paling ringan di kategori terkait.';

  if (simKategori === 'Urusan Pribadi') {
    simTingkat = 'Ditolak otomatis';
    simBatas = '-';
    simAction = 'Dikembalikan otomatis dengan alasan jelas: berada di luar tugas jabatan aparatur gampong.';
  } else if (simKategori === 'Panggilan APH' || simTenggat < 3) {
    simTingkat = 'Darurat';
    simBatas = 'Maksimal 4 jam (notifikasi WA instan)';
    simAction = 'Langsung ditugaskan tanpa antrean ke advokat spesialis APH + peringatan ke admin induk jika melewati batas.';
  } else if (simKategori === 'Temuan Inspektorat / BPK') {
    simTingkat = 'Tinggi';
    simBatas = '1×24 jam hari kerja';
    simAction = 'Prioritas tinggi dengan pendampingan telaah LHP dan penyiapan berkas tindak lanjut.';
  }

  const tingkatColor =
    simTingkat === 'Darurat'
      ? 'text-red-300 border-red-700/60 bg-red-950/50'
      : simTingkat === 'Tinggi'
        ? 'text-amber-300 border-amber-700/60 bg-amber-950/50'
        : simTingkat === 'Ditolak otomatis'
          ? 'text-stone-300 border-stone-600 bg-stone-800/70'
          : 'text-emerald-300 border-emerald-700/60 bg-emerald-950/50';

  const kasusDitangani = (state.publicStats?.kasus ?? 0) + 18;

  return (
    <div className="space-y-12">
      {/* Dark Command Hero */}
      <section className="rounded-xl bg-[#0F291E] text-stone-100 p-6 sm:p-10 lg:p-12 border border-[#1E4735]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="type-eyebrow text-emerald-200">
              <span className="font-mono">Program 01</span> · Khusus Aparatur Gampong Terverifikasi SK
            </div>
            <h1 className="type-page-title text-white">
              Siaga Hukum Gampong: Pemilahan Kasus Otomatis & Kerahasiaan Terjamin
            </h1>
            <p className="type-body text-stone-200 max-w-2xl">
              Ketika keuchik atau perangkat menghadapi panggilan aparat, temuan LHP, atau sengketa aset gampong, sistem memilah tingkat urgensi tanpa koordinator dan langsung menugaskan advokat mitra yang tepat.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a href="/hubungi?program=siaga-hukum"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-white text-[#0F291E] rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Tanya tentang Siaga Hukum
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0A1D15] border border-[#1E4735] rounded-xl p-5 space-y-4">
            <div className="type-label text-emerald-300">Arsitektur Kerahasiaan & Akses</div>
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-lg bg-[#123023] border border-[#24523E] flex items-start gap-3">
                <Scale className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <div className="font-medium text-white">Gampong Bersangkutan & Advokat</div>
                  <div className="type-caption text-stone-300 mt-1">
                    Akses penuh atas kronologi rahasia, dokumen wajib SOP, dan catatan pendampingan hukum.
                  </div>
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#123023] border border-[#24523E] flex items-start gap-3">
                <EyeOff className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <div className="font-medium text-white">Admin Induk Yayasan</div>
                  <div className="type-caption text-stone-300 mt-1">
                    Hanya melihat nomor registrasi kasus, status penanganan, dan peringatan eskalasi—isi perkara tetap tertutup.
                  </div>
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#123023] border border-[#24523E] flex items-start gap-3">
                <Lock className="w-4 h-4 text-stone-300 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <div className="font-medium text-white">Informasi Biaya Langganan Tertutup</div>
                  <div className="type-caption text-stone-300 mt-1">
                    Pilihan paket 3, 6, dan 12 bulan tidak ditampilkan di halaman publik dan hanya terlihat di dalam Portal Gampong.
                  </div>
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#1E4735] flex justify-between type-caption text-stone-300">
              <span>
                Advokat Aktif: <span className="font-mono font-medium text-white">{state.publicStats?.advokat ?? 0}</span>
              </span>
              <span>
                Total Kasus Ditangani: <span className="font-mono font-medium text-white">{kasusDitangani}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Triage & SOP Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="type-section-title text-stone-900">
              Simulasi Mesin Pemilah Kasus & SOP Otomatis
            </h2>
            <p className="type-body-sm text-stone-600 mt-1.5">
              Uji bagaimana sistem mengklasifikasikan urgensi perkara serta memeriksa kelengkapan dokumen wajib sebelum kasus dapat dikirim.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block type-label text-stone-700 mb-2">1. Pilih Kategori Kasus</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(TRIAGE_SOP) as LegalCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSimKategori(cat);
                      setSimTenggat(TRIAGE_SOP[cat].defaultTenggat);
                      setCheckedDocs(TRIAGE_SOP[cat].docs.map((_, i) => i === 0));
                    }}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                      simKategori === cat
                        ? 'bg-[#14532D] text-white border-[#14532D]'
                        : 'bg-[#FAF8F4] text-stone-800 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block type-label text-stone-700 mb-1.5">
                2. Sisa Tenggat Waktu Panggilan / LHP (Hari):{' '}
                <span className="font-mono font-medium text-stone-900">{simTenggat} hari</span>
              </label>
              <input
                type="range"
                min={0}
                max={30}
                value={simTenggat}
                onChange={(e) => setSimTenggat(Number(e.target.value))}
                className="w-full accent-[#14532D]"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
              <div className="type-label text-stone-900">3. Daftar Dokumen Wajib (SOP Otomatis)</div>
              {sop.docs.map((d, idx) => {
                const checked = Boolean(checkedDocs[idx]);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setCheckedDocs((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                    }
                    className="w-full flex items-center gap-2.5 text-left py-1 text-sm font-normal text-stone-800 cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-[#14532D] shrink-0" strokeWidth={1.75} />
                    ) : (
                      <Square className="w-4 h-4 text-stone-500 shrink-0" strokeWidth={1.75} />
                    )}
                    <span>{d}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#1C1917] text-stone-100 rounded-xl p-6 space-y-4">
            <div className="type-label text-stone-300">Hasil Analisis Mesin Pemilah</div>
            <div className={`p-4 rounded-lg border ${tingkatColor}`}>
              <div className="type-caption opacity-90">Klasifikasi Otomatis</div>
              <div className="type-modal-title mt-1">{simTingkat}</div>
            </div>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="type-caption text-stone-300">Contoh Skenario</dt>
                <dd className="text-stone-100 mt-0.5 leading-relaxed">{sop.contoh}</dd>
              </div>
              <div>
                <dt className="type-caption text-stone-300">Batas Tanggapan Advokat</dt>
                <dd className="technical-text text-white mt-0.5">{simBatas}</dd>
              </div>
              <div>
                <dt className="type-caption text-stone-300">Tindakan Sistem</dt>
                <dd className="text-stone-100 mt-0.5 leading-relaxed">{simAction}</dd>
              </div>
              <div>
                <dt className="type-caption text-stone-300">Status Validasi SOP Dokumen</dt>
                <dd className="mt-1 font-medium text-sm">
                  {simKategori === 'Urusan Pribadi' ? (
                    <span className="text-stone-300">Tidak diproses karena di luar cakupan kedinasan gampong.</span>
                  ) : allDocsChecked ? (
                    <span className="text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                      Dokumen inti lengkap — formulir siap dikirim ke advokat.
                    </span>
                  ) : (
                    <span className="text-amber-300">
                      Dokumen inti belum lengkap — tombol kirim ditahan otomatis oleh sistem SOP.
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-2.5">
            <h3 className="type-card-title text-stone-900">
              Siklus Status Langganan & Perlindungan Kasus Berjalan
            </h3>
            <p className="type-body-sm text-stone-600">
              Belum aktif → Aktif (30 hari/paket) → Pengingat H-7 via WhatsApp/email → Masa tenggang 7 hari dengan spanduk merah → Terkunci. Kasus yang sudah berjalan tetap dilanjutkan hingga tuntas meski langganan habis.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
