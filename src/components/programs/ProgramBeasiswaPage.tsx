import { useState } from 'react';
import { Archive, BookOpen, ExternalLink, Search } from 'lucide-react';
import { IMAGE_PATHS } from '../../data/seedData.ts';
import type { PlatformState } from '../../types.ts';
import { formatTanggalId, isPastDeadline } from '../../utils/formatters.ts';
import { AcehBaratGampongPicker } from '../AcehBaratGampongPicker.tsx';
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
  const [asalGampong, setAsalGampong] = useState('');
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
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNamaPelajar('');
        setAsalGampong('');
        setKontakWa('');
        setMsg('Permohonan pendampingan berkas tercatat. Pendamping pendidikan yayasan akan meninjau dokumen Anda.');
      } else {
        setMsg(data.error || 'Pengajuan gagal.');
      }
    } catch {
      setMsg('Gagal mengirim pengajuan. Periksa koneksi dan coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Editorial Library Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
        <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto rounded-xl overflow-hidden bg-stone-200">
          <EditorialImage
            src={IMAGE_PATHS.beasiswaSantri}
            alt="Santri dan Pelajar Belajar di Perpustakaan"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div>
            <div className="type-eyebrow text-[#14532D]">
              <span className="font-mono">Program 03</span> · Kurasi Sumber Resmi & Klinik Berkas
            </div>
            <h1 className="type-page-title text-stone-900 mt-2">
              Pendidikan & Beasiswa Santri Pelajar Aceh Barat
            </h1>
            <p className="type-body text-stone-700 mt-3">
              Setiap informasi beasiswa wajib mencantumkan sumber resmi dan tenggat waktu. Program yang melewati tanggal tenggat otomatis berpindah ke arsip agar pelajar tidak tertipu info kedaluwarsa.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-stone-300/70">
            <div>
              <div className="type-label text-stone-600">Beasiswa Aktif</div>
              <div className="metric-value text-[#14532D] mt-1">
                {state.scholarships.filter((s) => !isPastDeadline(s.tenggat)).length}
              </div>
            </div>
            <div>
              <div className="type-label text-stone-600">Arsip Otomatis</div>
              <div className="metric-value text-stone-800 mt-1">
                {state.scholarships.filter((s) => isPastDeadline(s.tenggat)).length}
              </div>
            </div>
            <div>
              <div className="type-label text-stone-600">Berkas Didampingi</div>
              <div className="metric-value text-stone-900 mt-1">
                {state.publicStats?.beasiswa ?? 0}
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
                <Search className="w-4 h-4 text-stone-600 absolute left-3 top-3" strokeWidth={1.75} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Cari beasiswa"
                  placeholder="Cari nama beasiswa atau penyelenggara"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('aktif')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md cursor-pointer ${
                    viewMode === 'aktif' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                  }`}
                >
                  <BookOpen className="w-4 h-4" strokeWidth={1.75} />
                  Aktif
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('arsip')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md cursor-pointer ${
                    viewMode === 'arsip' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                  }`}
                >
                  <Archive className="w-4 h-4" strokeWidth={1.75} />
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
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg border cursor-pointer ${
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
              <div className="bg-white border border-stone-200 rounded-xl p-8 text-center text-sm text-stone-600">
                Tidak ada info beasiswa sesuai saringan saat ini.
              </div>
            ) : (
              list.map((b) => (
                <article key={b.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 type-caption text-stone-600">
                    <span>
                      <strong className="font-medium text-[#14532D]">{b.jenjang}</strong> · {b.penyelenggara}
                    </span>
                    <span className="technical-text text-stone-600">Tenggat: {formatTanggalId(b.tenggat)}</span>
                  </div>
                  <h2 className="type-card-title text-stone-900">{b.nama}</h2>
                  <p className="type-body-sm text-stone-600">{b.deskripsi}</p>
                  <div className="type-caption text-stone-600">Sumber resmi: {b.sumberResmi}</div>
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                    {!isPastDeadline(b.tenggat) ? (
                      <button
                        type="button"
                        onClick={() => setSelectedId(b.id)}
                        className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                      >
                        Ajukan Pendampingan Berkas
                      </button>
                    ) : (
                      <span className="type-caption text-stone-600">Diarsipkan otomatis karena melewati tenggat</span>
                    )}
                    <a
                      href={b.tautanResmi}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 hover:underline"
                    >
                      Buka Tautan Resmi <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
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
            <h2 className="type-modal-title text-stone-900">
              Meja Pendampingan Berkas
            </h2>
            <p className="type-body-sm text-stone-600">
              Pelajar atau santri dibantu memeriksa kelengkapan surat rekomendasi keuchik, keterangan dayah/sekolah, dan esai sebelum dikirim ke portal resmi.
            </p>
            {msg && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                {msg}
              </div>
            )}
            <form onSubmit={submitApplication} className="space-y-3.5">
              <AcehBaratGampongPicker
                idPrefix="prog-beasiswa"
                value={asalGampong}
                onChange={setAsalGampong}
                required
              />
              <div>
                <label className="block type-label text-stone-700 mb-1">Beasiswa Dipilih</label>
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg"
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
                <label className="block type-label text-stone-700 mb-1">Nama Pelajar / Santri</label>
                <input
                  type="text"
                  required
                  value={namaPelajar}
                  onChange={(e) => setNamaPelajar(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block type-label text-stone-700 mb-1">Nomor WhatsApp</label>
                <input
                  type="text"
                  required
                  value={kontakWa}
                  onChange={(e) => setKontakWa(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
              >
                {busy ? 'Mengirim...' : 'Minta Pendamping Berkas'}
              </button>
            </form>
          </div>

        </div>
      </section>
    </div>
  );
}
