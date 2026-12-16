import { useState } from 'react';
import { CheckCircle2, HandHeart, ShieldCheck } from 'lucide-react';
import type { PlatformState } from '../../types.ts';
import { formatTanggalId } from '../../utils/formatters.ts';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
}

export function ProgramHumanisPage({ state, onStateUpdated }: Props) {
  const [activityId, setActivityId] = useState(
    state.humanisActivities.find((a) => a.status !== 'Selesai')?.id || state.humanisActivities[0]?.id || ''
  );
  const [peran, setPeran] = useState<'Relawan' | 'Penerima'>('Relawan');
  const [nama, setNama] = useState('');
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
        body: JSON.stringify({ activityId, nama, peran, wa }),
      });
      if (res.ok) {
        onStateUpdated(await res.json());
        setNama('');
        setWa('');
        setMsg(`Pendaftaran Anda sebagai ${peran} berhasil dicatat dalam daftar kegiatan.`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Field Dispatch Header */}
      <section className="bg-[#FAF8F4] border border-stone-200 rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-wider text-[#14532D]">
              Program 07 · Aksi Sosial & Kemanusiaan Gampong
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
              Program Humanis Gampong: 100% Didanai Sponsor Mitra
            </h1>
            <p className="text-sm text-stone-700 mt-3 leading-relaxed">
              Gampong atau yayasan membuka kegiatan bakti sosial, warga mendaftar sebagai relawan atau penerima manfaat, lalu laporan serta foto dokumentasi diterbitkan langsung ke halaman gampong—tanpa penggalangan dana publik.
            </p>
          </div>
          <div className="p-4 bg-white border border-stone-200 rounded-xl text-xs space-y-1 shrink-0">
            <div className="flex items-center gap-1.5 font-semibold text-[#14532D]">
              <ShieldCheck className="w-4 h-4" />
              Prinsip Transparansi
            </div>
            <div className="text-stone-600">Tidak ada donasi publik · Laporan otomatis ke sponsor</div>
          </div>
        </div>
      </section>

      {/* Activities + Inline Volunteer/Beneficiary Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {state.humanisActivities.map((act) => {
            const relawanCount = act.pendaftar.filter((p) => p.peran === 'Relawan').length;
            const penerimaCount = act.pendaftar.filter((p) => p.peran === 'Penerima').length;
            return (
              <article key={act.id} className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-stone-100">
                    <EditorialImage
                      src={act.fotoLaporan}
                      alt={act.judul}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 p-6 space-y-3">
                    <div className="text-xs text-stone-500 flex flex-wrap gap-2">
                      <span className="font-semibold text-[#14532D]">{act.status}</span>
                      <span>·</span>
                      <span className="font-mono">{formatTanggalId(act.tanggal)}</span>
                    </div>
                    <h2 className="font-display text-xl font-semibold text-stone-900">{act.judul}</h2>
                    <p className="text-xs text-stone-600 leading-relaxed">{act.deskripsi}</p>

                    <div className="pt-2 border-t border-stone-100 space-y-2 text-xs">
                      <div className="text-stone-700">
                        Didanai oleh: <span className="font-semibold text-stone-900">{act.sponsorNama}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 font-mono text-[11px] text-stone-600">
                        <div>
                          Relawan: {relawanCount}/{act.kuotaRelawan}
                          <div className="w-full h-1.5 bg-stone-100 rounded-full mt-1">
                            <div
                              className="h-full bg-[#14532D] rounded-full"
                              style={{ width: `${Math.min(100, (relawanCount / act.kuotaRelawan) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          Penerima: {penerimaCount}/{act.kuotaPenerima}
                          <div className="w-full h-1.5 bg-stone-100 rounded-full mt-1">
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

        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center gap-2">
            <HandHeart className="w-5 h-5 text-[#14532D]" />
            <h2 className="font-display text-xl font-semibold text-stone-900">
              Pendaftaran Relawan & Penerima
            </h2>
          </div>

          {msg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{msg}</span>
            </div>
          )}

          <form onSubmit={handleJoin} className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Kegiatan Humanis</label>
              <select
                value={activityId}
                onChange={(e) => setActivityId(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF8F4] border border-stone-300 rounded-lg"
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
              <label className="block font-medium text-stone-700 mb-1">Pilih Peran</label>
              <div className="grid grid-cols-2 gap-2">
                {(['Relawan', 'Penerima'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPeran(r)}
                    className={`py-2 font-semibold rounded-lg border cursor-pointer ${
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
              <label className="block font-medium text-stone-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">Nomor WhatsApp</label>
              <input
                type="text"
                required
                value={wa}
                onChange={(e) => setWa(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
            >
              {busy ? 'Menyimpan...' : `Daftar sebagai ${peran}`}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
