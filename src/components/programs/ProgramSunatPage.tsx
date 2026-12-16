import { useState } from 'react';
import { CheckCircle2, ShieldAlert, Stethoscope, Users } from 'lucide-react';
import { IMAGE_PATHS } from '../../data/seedData.ts';
import type { PlatformState, UserRole } from '../../types.ts';
import { formatRupiah, formatTanggalId } from '../../utils/formatters.ts';
import { EditorialImage } from '../EditorialImage.tsx';

interface Props {
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole) => void;
}

export function ProgramSunatPage({ state, onStateUpdated, onQuickAccess }: Props) {
  const [selectedWaveId, setSelectedWaveId] = useState(state.sunatWaves[0]?.id || 'snt-1');
  const [namaAnak, setNamaAnak] = useState('');
  const [usia, setUsia] = useState('9');
  const [nikAnak, setNikAnak] = useState('');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [asalGampong, setAsalGampong] = useState(state.gampongs[0]?.nama || 'Gampong Suak Ribee');
  const [persetujuanWali, setPersetujuanWali] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDirectRegister(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/sunat/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gelombangId: selectedWaveId,
          namaAnak,
          usia: Number(usia),
          nikAnak,
          namaWali,
          noWaWali,
          asalGampong,
          persetujuanWali,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Pendaftaran gagal.' });
      } else {
        onStateUpdated(data.state);
        setNamaAnak('');
        setNikAnak('');
        setPersetujuanWali(false);
        setFeedback({
          type: 'ok',
          text:
            data.registration.statusBayar === 'Tagihan Keluar'
              ? `Anak terdaftar (Antre ${data.registration.nomorAntre}). Karena kuota minimal gelombang sudah tercapai, tagihan Rp 500.000 telah diterbitkan di Akun Warga.`
              : `Anak terdaftar. Tagihan Rp 500.000 baru akan diterbitkan setelah kuota minimal gelombang tercapai.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Clinical-Warm Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="text-xs font-mono text-[#14532D] uppercase tracking-wider">
              Program 02 · Layanan Kesehatan & Sunat Cauter
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
              Sunat Cauter Kolektif Tanpa Beban Penuh & Cek Kesehatan Warga
            </h1>
            <p className="text-sm text-stone-600 mt-3 leading-relaxed">
              Tagihan Rp 500.000 hanya diterbitkan setelah kuota minimal gelombang tercapai sehingga nyaris tidak ada pengembalian dana. Sisa biaya medis ditanggung yayasan dan sponsor secara tercatat.
            </p>
          </div>

          {/* Transparent Subsidy Breakdown Bar */}
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
            <div className="text-xs font-semibold text-stone-900">
              Skema Pembiayaan Transparan per Anak
            </div>
            <div className="w-full h-3 rounded-full overflow-hidden flex bg-stone-200">
              <div className="bg-[#14532D] h-full" style={{ width: '59%' }} />
              <div className="bg-amber-600 h-full" style={{ width: '41%' }} />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <div>
                <div className="text-stone-500 font-sans">Biaya Riil Medis</div>
                <div className="font-semibold text-stone-900">Rp 850.000</div>
              </div>
              <div>
                <div className="text-stone-500 font-sans">Iuran Orang Tua</div>
                <div className="font-semibold text-[#14532D]">Rp 500.000</div>
              </div>
              <div>
                <div className="text-stone-500 font-sans">Subsidi Sponsor</div>
                <div className="font-semibold text-amber-800">Rp 350.000</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
            <EditorialImage
              src={IMAGE_PATHS.sunatKesehatan}
              alt="Tim Medis Cek Kesehatan dan Sunat Cauter Yayasan Pemuda Santri"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Active Waves & Direct Registration Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Pemantau Kuota Gelombang Aktif
            </h2>
            <button
              type="button"
              onClick={() => onQuickAccess('warga', 'warga')}
              className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
            >
              Lihat Tiket & Bayar di Akun Warga →
            </button>
          </div>

          <div className="space-y-4">
            {state.sunatWaves.map((w) => {
              const count = state.sunatRegistrations.filter((r) => r.gelombangId === w.id).length;
              const pct = Math.min(100, Math.round((count / w.kuotaMaksimal) * 100));
              const minReached = count >= w.kuotaMinimal;
              return (
                <div
                  key={w.id}
                  onClick={() => setSelectedWaveId(w.id)}
                  className={`p-5 rounded-xl border transition-colors cursor-pointer ${
                    selectedWaveId === w.id
                      ? 'bg-white border-[#14532D]'
                      : 'bg-white border-stone-200 hover:border-stone-400'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-stone-500">{formatTanggalId(w.tanggal)}</span>
                    <span className={`font-semibold ${minReached ? 'text-[#14532D]' : 'text-amber-700'}`}>
                      {w.status}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-stone-900 mt-1">{w.nama}</h3>
                  <p className="text-xs text-stone-600 mt-1">
                    {w.lokasi} · Sponsor: <span className="font-medium text-stone-800">{w.sponsorNama}</span>
                  </p>
                  <div className="mt-4 space-y-1.5">
                    <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#14532D]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between text-xs font-mono text-stone-600">
                      <span>{count} anak terdaftar</span>
                      <span>
                        Min {w.kuotaMinimal} / Maks {w.kuotaMaksimal} anak
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-white border border-stone-200 rounded-xl text-xs space-y-1">
              <Stethoscope className="w-4 h-4 text-[#14532D]" />
              <div className="font-semibold text-stone-900">Metode Cauter Modern</div>
              <div className="text-stone-600">Ditangani tim medis mitra bersertifikat dan alat steril sekali pakai.</div>
            </div>
            <div className="p-4 bg-white border border-stone-200 rounded-xl text-xs space-y-1">
              <ShieldAlert className="w-4 h-4 text-[#14532D]" />
              <div className="font-semibold text-stone-900">Cek NIK Anti-Ganda</div>
              <div className="text-stone-600">NIK anak divalidasi otomatis agar kuota subsidi tepat sasaran.</div>
            </div>
            <div className="p-4 bg-white border border-stone-200 rounded-xl text-xs space-y-1">
              <Users className="w-4 h-4 text-[#14532D]" />
              <div className="font-semibold text-stone-900">Tiket Antre WhatsApp</div>
              <div className="text-stone-600">Jadwal terkunci otomatis dan kode antre dikirim ke WA wali.</div>
            </div>
          </div>
        </div>

        {/* Inline Registration Card */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-stone-900">
            Daftarkan Anak Langsung di Sini
          </h2>
          <p className="text-xs text-stone-600">
            Pilih gelombang di sebelah kiri atau dari daftar di bawah, lalu isi data anak dan centang persetujuan wali.
          </p>

          {feedback && (
            <div
              className={`p-3.5 rounded-lg text-xs border flex items-start gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {feedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleDirectRegister} className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-stone-700 mb-1">Gelombang Tujuan</label>
              <select
                value={selectedWaveId}
                onChange={(e) => setSelectedWaveId(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF8F4] border border-stone-300 rounded-lg"
              >
                {state.sunatWaves.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nama} ({formatTanggalId(w.tanggal)})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block font-medium text-stone-700 mb-1">Nama Anak</label>
                <input
                  type="text"
                  required
                  value={namaAnak}
                  onChange={(e) => setNamaAnak(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">Usia</label>
                <input
                  type="number"
                  min={4}
                  max={15}
                  required
                  value={usia}
                  onChange={(e) => setUsia(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-medium text-stone-700 mb-1">NIK Anak (Dicek Anti-Ganda)</label>
              <input
                type="text"
                required
                value={nikAnak}
                onChange={(e) => setNikAnak(e.target.value)}
                placeholder="110501xxxxxxxxxx"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium text-stone-700 mb-1">Nama Wali</label>
                <input
                  type="text"
                  required
                  value={namaWali}
                  onChange={(e) => setNamaWali(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-700 mb-1">WhatsApp Wali</label>
                <input
                  type="text"
                  required
                  value={noWaWali}
                  onChange={(e) => setNoWaWali(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                />
              </div>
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
            <label className="flex items-start gap-2 pt-1 text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={persetujuanWali}
                onChange={(e) => setPersetujuanWali(e.target.checked)}
                className="mt-0.5"
              />
              <span>Saya selaku orang tua/wali sah menyetujui tindakan medis dan penggunaan data terbatas tim medis.</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
            >
              {busy ? 'Memproses...' : `Daftar (${formatRupiah(500000)} saat kuota terpenuhi)`}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
