import { useState } from 'react';
import { Archive, BookOpen, ExternalLink, Search } from 'lucide-react';
import { IMAGE_PATHS } from '../../data/seedData.ts';
import type { PlatformState } from '../../types.ts';
import { formatTanggalId, isPastDeadline } from '../../utils/formatters.ts';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
}

export function ProgramBeasiswaPage({ state, onStateUpdated }: Props) {
  const [jenjang, setJenjang] = useState<string>('Semua');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'aktif' | 'arsip'>('aktif');

  const [selectedId, setSelectedId] = useState(
    state.scholarships.find((s) => !isPastDeadline(s.tenggat))?.id || state.scholarships[0]?.id || ''
  );
  const [namaPelajar, setNamaPelajar] = useState('');
  const [asalGampong, setAsalGampong] = useState(state.gampongs[0]?.nama || 'Gampong Suak Ribee');
  const [kontakWa, setKontakWa] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const list = state.scholarships.filter((s) => {
    const expired = isPastDeadline(s.tenggat);
    if (viewMode === 'aktif' && expired) return false;
    if (viewMode === 'arsip' && !expired) return false;
    if (jenjang !== 'Semua' && s.jenjang !== jenjang) return false;
    if (query && !s.nama.toLowerCase().includes(query.toLowerCase()) && !s.penyelenggara.toLowerCase().includes(query.toLowerCase())) {
      return false;
    }
    return true;
  });

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/beasiswa/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beasiswaId: selectedId,
          namaPelajar,
          asalGampong,
          kontakWa,
        }),
      });
      if (res.ok) {
        onStateUpdated(await res.json());
        setNamaPelajar('');
        setKontakWa('');
        setMsg('Permohonan pendampingan berkas tercatat. Pendamping pendidikan yayasan akan meninjau dokumen Anda.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Editorial Library Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-[#F2EFE9] border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto rounded-xl overflow-hidden bg-stone-200">
          <EditorialImage
            src={IMAGE_PATHS.beasiswaSantri}
            alt="Santri dan Pelajar Belajar di Perpustakaan"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-stone-600">
              Program 03 · Kurasi Sumber Resmi & Klinik Berkas
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
              Pendidikan & Beasiswa Santri Pelajar Aceh Barat
            </h1>
            <p className="text-sm text-stone-700 mt-3 leading-relaxed">
              Setiap informasi beasiswa wajib mencantumkan sumber resmi dan tenggat waktu. Program yang melewati tanggal tenggat otomatis berpindah ke arsip agar pelajar tidak tertipu info kedaluwarsa.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-stone-300/70 text-xs">
            <div>
              <div className="text-stone-500">Beasiswa Aktif</div>
              <div className="font-mono text-xl font-semibold text-[#14532D] mt-0.5">
                {state.scholarships.filter((s) => !isPastDeadline(s.tenggat)).length}
              </div>
            </div>
            <div>
              <div className="text-stone-500">Arsip Otomatis</div>
              <div className="font-mono text-xl font-semibold text-stone-800 mt-0.5">
                {state.scholarships.filter((s) => isPastDeadline(s.tenggat)).length}
              </div>
            </div>
            <div>
              <div className="text-stone-500">Berkas Didampingi</div>
              <div className="font-mono text-xl font-semibold text-stone-900 mt-0.5">
                {state.scholarshipApplications.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar + Catalog + Mentoring Workbench */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama beasiswa atau penyelenggara..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-stone-300 rounded-lg"
                />
              </div>
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('aktif')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    viewMode === 'aktif' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Aktif
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('arsip')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    viewMode === 'arsip' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5" />
                  Arsip Otomatis
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['Semua', 'Santri Dayah', 'SMA/MA', 'Mahasiswa S1', 'Tahfidz'].map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setJenjang(j)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    jenjang === j
                      ? 'bg-[#14532D] text-white border-[#14532D]'
                      : 'bg-[#FAF8F4] text-stone-700 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {j}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {list.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-xl p-8 text-center text-sm text-stone-500">
                Tidak ada info beasiswa sesuai saringan saat ini.
              </div>
            ) : (
              list.map((b) => (
                <article key={b.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                    <span>
                      <strong className="text-[#14532D]">{b.jenjang}</strong> · {b.penyelenggara}
                    </span>
                    <span className="font-mono">Tenggat: {formatTanggalId(b.tenggat)}</span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-stone-900">{b.nama}</h2>
                  <p className="text-xs text-stone-600 leading-relaxed">{b.deskripsi}</p>
                  <div className="text-[11px] text-stone-500">Sumber resmi: {b.sumberResmi}</div>
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                    {!isPastDeadline(b.tenggat) ? (
                      <button
                        type="button"
                        onClick={() => setSelectedId(b.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                      >
                        Ajukan Pendampingan Berkas
                      </button>
                    ) : (
                      <span className="text-xs text-stone-500 italic">Diarsipkan otomatis karena melewati tenggat</span>
                    )}
                    <a
                      href={b.tautanResmi}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:underline"
                    >
                      Buka Tautan Resmi <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>

        {/* Sticky Pendampingan Berkas Desk */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-stone-900">
              Meja Pendampingan Berkas
            </h2>
            <p className="text-xs text-stone-600">
              Pelajar atau santri dibantu memeriksa kelengkapan surat rekomendasi keuchik, keterangan dayah/sekolah, dan esai sebelum dikirim ke portal resmi.
            </p>
            {msg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {msg}
              </div>
            )}
            <form onSubmit={submitApplication} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Beasiswa Dipilih</label>
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF8F4] border border-stone-300 rounded-lg"
                >
                  {state.scholarships
                    .filter((s) => !isPastDeadline(s.tenggat))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Nama Pelajar / Santri</label>
                <input
                  type="text"
                  required
                  value={namaPelajar}
                  onChange={(e) => setNamaPelajar(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Asal Gampong</label>
                <select
                  value={asalGampong}
                  onChange={(e) => setAsalGampong(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                >
                  {state.gampongs.map((g) => (
                    <option key={g.id} value={g.nama}>
                      {g.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Nomor WhatsApp</label>
                <input
                  type="text"
                  required
                  value={kontakWa}
                  onChange={(e) => setKontakWa(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
              >
                {busy ? 'Mengirim...' : 'Minta Pendamping Berkas'}
              </button>
            </form>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Antrean Pendampingan Terbaru
            </h3>
            <div className="divide-y divide-stone-100 text-xs">
              {state.scholarshipApplications.slice(0, 4).map((app) => (
                <div key={app.id} className="py-2.5">
                  <div className="font-semibold text-stone-900">
                    {app.namaPelajar} · {app.asalGampong}
                  </div>
                  <div className="text-stone-600">{app.statusBerkas} — {app.pendampingNama}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
