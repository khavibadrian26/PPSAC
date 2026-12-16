import { useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, FileSpreadsheet } from 'lucide-react';
import type { PlatformState, UserRole } from '../../types.ts';

interface Props {
  state: PlatformState;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole, gampongId?: string) => void;
}

const STAGES = [
  {
    no: '01',
    title: 'Musyawarah Gampong',
    desc: 'Menghimpun usulan dusun, kelompok tani, pemuda, dan tokoh perempuan menjadi daftar aspirasi terstruktur.',
  },
  {
    no: '02',
    title: 'Penyusunan RKPG',
    desc: 'Menyaring prioritas tahunan berdasarkan potensi dan masalah gampong yang tercatat pada profil digital.',
  },
  {
    no: '03',
    title: 'Rancangan APBG',
    desc: 'Menghubungkan program prioritas dengan pagu anggaran agar tidak ada kegiatan tanpa alokasi jelas.',
  },
  {
    no: '04',
    title: 'Templat Dokumen',
    desc: 'Menghasilkan draf berita acara musyawarah, ringkasan RKPG, dan kerangka acuan kerja baku.',
  },
  {
    no: '05',
    title: 'Cek Kalender Bersama',
    desc: 'Memastikan jadwal pelaksanaan program bebas dari hari besar, momen sensitif, dan agenda gampong lain.',
  },
  {
    no: '06',
    title: 'Rekomendasi Program',
    desc: 'Sistem menyarankan program pendampingan yayasan yang paling tepat waktu dan tepat sasaran.',
  },
];

export function ProgramPenyusunanPage({ state, onQuickAccess }: Props) {
  const [selectedStage, setSelectedStage] = useState(0);
  const [selectedGampongId, setSelectedGampongId] = useState(state.gampongs[0]?.id || 'gmp-1');
  const gampong = state.gampongs.find((g) => g.id === selectedGampongId) || state.gampongs[0];

  return (
    <div className="space-y-12">
      {/* Governance Pipeline Header */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-wider text-[#14532D]">
              Program 05 · Tata Kelola Perencanaan Gampong
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
              Penyusunan Program Gampong dari Musyawarah hingga Rekomendasi APBG
            </h1>
            <p className="text-sm text-stone-600 mt-3 leading-relaxed">
              Panduan enam tahap yang menyatukan data potensi gampong, templat dokumen resmi, dan mesin kalender bersama agar program tahunan gampong tepat waktu dan tepat sasaran.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onQuickAccess('gampong', 'keuchik', gampong.id)}
            className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] shrink-0 cursor-pointer"
          >
            Mulai Susun di Portal Gampong
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive 6-Stage Horizontal Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-stone-200">
          {STAGES.map((st, idx) => {
            const active = selectedStage === idx;
            return (
              <button
                key={st.no}
                type="button"
                onClick={() => setSelectedStage(idx)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-[#FAF8F4] text-stone-800 border-stone-200 hover:border-stone-400'
                }`}
              >
                <div className={`font-mono text-xs ${active ? 'text-emerald-200' : 'text-stone-500'}`}>
                  Tahap {st.no}
                </div>
                <div className="font-semibold text-xs mt-1">{st.title}</div>
              </button>
            );
          })}
        </div>

        <div className="p-5 rounded-xl bg-[#FAF8F4] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#14532D]">
              Tahap {STAGES[selectedStage].no} · {STAGES[selectedStage].title}
            </div>
            <p className="text-sm text-stone-800">{STAGES[selectedStage].desc}</p>
          </div>
          <ClipboardCheck className="w-6 h-6 text-[#14532D] shrink-0" />
        </div>
      </section>

      {/* Interactive Gampong Recommendation Engine Sandbox */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Uji Mesin Rekomendasi Berbasis Data Gampong
          </h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Pilih gampong untuk melihat bagaimana sistem membaca profil potensi, masalah tata kelola, dan pagu APBG untuk menyusun rekomendasi program.
          </p>
          <div className="space-y-2">
            {state.gampongs.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGampongId(g.id)}
                className={`w-full text-left p-3.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                  selectedGampongId === g.id
                    ? 'bg-[#FAF8F4] border-[#14532D]'
                    : 'bg-white border-stone-200 hover:border-stone-400'
                }`}
              >
                <div className="font-semibold text-stone-900">{g.nama}</div>
                <div className="text-stone-500 mt-0.5">
                  Kec. {g.kecamatan} · APBG {g.apbgTahunan}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
            <div>
              <div className="text-xs font-mono text-stone-500">Keluaran Rekomendasi Sistem</div>
              <h3 className="font-display text-2xl font-semibold text-stone-900 mt-1">{gampong.nama}</h3>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-[#14532D]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
              <div className="font-semibold text-stone-900 mb-1">Potensi Terbaca</div>
              <p className="text-stone-700 leading-relaxed">{gampong.potensiUtama}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200">
              <div className="font-semibold text-stone-900 mb-1">Masalah Prioritas</div>
              <p className="text-stone-700 leading-relaxed">{gampong.masalahUtama}</p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="font-semibold text-stone-900">Rekomendasi Program RKPG & APBG:</div>
            <div className="space-y-2">
              <div className="p-3.5 rounded-lg border border-stone-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-stone-900">Penguatan Unit Usaha {gampong.bumg.nama}:</span>{' '}
                  Alokasi peningkatan kapasitas kemasan produk unggulan serta pendampingan pembukuan BUMG.
                </div>
              </div>
              <div className="p-3.5 rounded-lg border border-stone-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-stone-900">Penertiban Tata Kelola & Aset Gampong:</span>{' '}
                  Pendampingan dokumen pengadaan TPK serta inventarisasi alas hak aset tanah kas gampong.
                </div>
              </div>
              <div className="p-3.5 rounded-lg border border-stone-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-stone-900">Penjadwalan Layanan Sosial Warga:</span>{' '}
                  Sinkronisasi jadwal cek kesehatan, sunat cauter, dan program humanis melalui mesin kalender bersama.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
