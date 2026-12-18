import { useState } from 'react';
import { CheckCircle2, HandHeart, ShieldCheck } from 'lucide-react';
import type { PlatformState } from '../../types.ts';
import { formatTanggalId } from '../../utils/formatters.ts';
import { AcehBaratGampongPicker } from '../AcehBaratGampongPicker.tsx';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
}

export function ProgramHumanisPage({ state, onStateUpdated }: Props) {
  const [activityId, setActivityId] = useState(
    state.humanisActivities.find((a) => a.status === 'Dibuka')?.id || ''
  );
  const [peran, setPeran] = useState<'Relawan' | 'Penerima'>('Relawan');
  const [nama, setNama] = useState('');
  const [asalGampong, setAsalGampong] = useState('');
  const [wa, setWa] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/humanis/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activityId, nama, peran, wa, asalGampong }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNama('');
        setAsalGampong('');
        setWa('');
        setMsg(`Pendaftaran Anda sebagai ${peran} berhasil dicatat dalam daftar kegiatan.`);
      } else {
        setMsg(data.error || 'Pendaftaran gagal.');
      }
    } catch {
      setMsg('Gagal mengirim pendaftaran. Periksa koneksi dan coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Field Dispatch Header */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 sm:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="type-eyebrow text-[#14532D]">
              <span className="font-mono">Program 07</span> · Aksi Sosial & Kemanusiaan Gampong
            </div>
            <h1 className="type-page-title text-stone-900 mt-2">
              Program Humanis Gampong: 100% Didanai Sponsor Mitra
            </h1>
            <p className="type-body text-stone-700 mt-3">
              Gampong atau yayasan membuka kegiatan bakti sosial, warga mendaftar sebagai relawan atau penerima manfaat, lalu laporan serta foto dokumentasi diterbitkan langsung ke halaman gampong—tanpa penggalangan dana publik.
            </p>
          </div>
          <div className="p-4 bg-white border border-stone-200 rounded-xl space-y-1 shrink-0">
            <div className="flex items-center gap-1.5 text-sm font-medium text-[#14532D]">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
              Prinsip Transparansi
            </div>
            <div className="type-caption text-stone-600">Tidak ada donasi publik · Laporan otomatis ke sponsor</div>
          </div>
        </div>
      </section>

      {/* Activities + Inline Volunteer/Beneficiary Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {state.humanisActivities.map((act) => {
            const relawanCount = state.publicStats?.humanis[act.id]?.relawan ?? 0;
            const penerimaCount = state.publicStats?.humanis[act.id]?.penerima ?? 0;
            return (
              <article key={act.id} className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-stone-100">
                    <EditorialImage
                      src={act.fotoLaporan}
                      alt={act.judul}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 p-6 space-y-3">
                    <div className="type-caption text-stone-600 flex flex-wrap gap-2">
                      <span className="font-medium text-[#14532D]">{act.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="technical-text text-stone-600">{formatTanggalId(act.tanggal)}</span>
                    </div>
                    <h2 className="type-card-title text-stone-900">{act.judul}</h2>
                    <p className="type-body-sm text-stone-600">{act.deskripsi}</p>

                    <div className="pt-3 border-t border-stone-100 space-y-2.5 text-sm">
                      <div className="text-stone-700">
                        Didanai oleh: <span className="font-medium text-stone-900">{act.sponsorNama}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 type-caption text-stone-600">
                        <div>
                          <span>Relawan: </span>
                          <span className="technical-text font-medium text-stone-900">
                            {relawanCount}/{act.kuotaRelawan}
                          </span>
                          <div className="w-full h-1.5 bg-stone-100 rounded-full mt-1.5">
                            <div
                              className="h-full bg-[#14532D] rounded-full"
                              style={{ width: `${Math.min(100, (relawanCount / act.kuotaRelawan) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <span>Penerima: </span>
                          <span className="technical-text font-medium text-stone-900">
                            {penerimaCount}/{act.kuotaPenerima}
                          </span>
                          <div className="w-full h-1.5 bg-stone-100 rounded-full mt-1.5">
                            <div
                              className="h-full bg-amber-600 rounded-full"
                              style={{ width: `${Math.min(100, (penerimaCount / act.kuotaPenerima) * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center gap-2.5">
            <HandHeart className="w-5 h-5 text-[#14532D]" strokeWidth={1.75} />
            <h2 className="type-modal-title text-stone-900">
              Pendaftaran Relawan & Penerima
            </h2>
          </div>

          {msg && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{msg}</span>
            </div>
          )}

          <form onSubmit={handleJoin} className="space-y-3.5">
            <AcehBaratGampongPicker
              idPrefix="prog-humanis"
              value={asalGampong}
              onChange={setAsalGampong}
              required
            />
            <div>
              <label className="block type-label text-stone-700 mb-1">Kegiatan Humanis</label>
              <select
                value={activityId}
                onChange={(e) => setActivityId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg"
              >
                {state.humanisActivities
                  .filter((a) => a.status !== 'Selesai')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.judul}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block type-label text-stone-700 mb-1">Pilih Peran</label>
              <div className="grid grid-cols-2 gap-2">
                {(['Relawan', 'Penerima'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPeran(r)}
                    className={`py-2 text-sm font-medium rounded-lg border cursor-pointer ${
                      peran === r
                        ? 'bg-[#14532D] text-white border-[#14532D]'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block type-label text-stone-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block type-label text-stone-700 mb-1">Nomor WhatsApp</label>
              <input
                type="text"
                required
                value={wa}
                onChange={(e) => setWa(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
            >
              {busy ? 'Menyimpan...' : `Daftar sebagai ${peran}`}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
