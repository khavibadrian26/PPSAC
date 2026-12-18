import { useState } from 'react';
import { CheckCircle2, ShieldAlert, Stethoscope, Users } from 'lucide-react';
import { IMAGE_PATHS } from '../../data/seedData.ts';
import type { PlatformState } from '../../types.ts';
import { findOpenSunatWave, formatRupiah, formatTanggalId, sunatParticipantCount } from '../../utils/formatters.ts';
import { AcehBaratGampongPicker } from '../AcehBaratGampongPicker.tsx';
import { EditorialImage } from '../EditorialImage.tsx';
import { HealthRegistrationForm } from '../HealthRegistrationForm.tsx';

interface Props {
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
  onViewTickets: () => void;
}

export function ProgramSunatPage({ state, onStateUpdated, onViewTickets }: Props) {
  const activeWave = findOpenSunatWave(state);
  const [namaAnak, setNamaAnak] = useState('');
  const [usia, setUsia] = useState('9');
  const [nikAnak, setNikAnak] = useState('');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [asalGampong, setAsalGampong] = useState('');
  const [persetujuanWali, setPersetujuanWali] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDirectRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWave) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/sunat/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gelombangId: activeWave.id,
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
        setAsalGampong('');
        setPersetujuanWali(false);
        setFeedback({
          type: 'ok',
          text:
            data.registration.statusBayar === 'Tagihan Keluar'
              ? `Anak terdaftar (Antre ${data.registration.nomorAntre}). Tagihan tersedia di halaman Pendaftaran Program Warga.`
              : `Anak terdaftar. Tagihan Rp 500.000 baru akan diterbitkan setelah kuota minimal gelombang tercapai.`,
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Gagal mengirim pendaftaran. Periksa koneksi dan coba lagi.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Clinical-Warm Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="type-eyebrow text-[#14532D]">
              <span className="font-mono">Program 02</span> · Layanan Kesehatan & Sunat Cauter
            </div>
            <h1 className="type-page-title text-stone-900 mt-2">
              Sunat Cauter Kolektif Tanpa Beban Penuh & Cek Kesehatan Warga
            </h1>
            <p className="type-body text-stone-600 mt-3">
              Tagihan Rp 500.000 hanya diterbitkan setelah kuota minimal gelombang tercapai sehingga nyaris tidak ada pengembalian dana. Sisa biaya medis ditanggung yayasan dan sponsor secara tercatat.
            </p>
          </div>

          {/* Transparent Subsidy Breakdown Bar */}
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-3">
            <div className="type-label text-stone-900">
              Skema Pembiayaan Transparan per Anak
            </div>
            <div className="w-full h-3 rounded-full overflow-hidden flex bg-stone-200">
              <div className="bg-[#14532D] h-full" style={{ width: '59%' }} />
              <div className="bg-amber-600 h-full" style={{ width: '41%' }} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <div className="type-caption text-stone-600">Biaya Riil Medis</div>
                <div className="technical-text font-medium text-stone-900 mt-0.5">Rp 850.000</div>
              </div>
              <div>
                <div className="type-caption text-stone-600">Iuran Orang Tua</div>
                <div className="technical-text font-medium text-[#14532D] mt-0.5">Rp 500.000</div>
              </div>
              <div>
                <div className="type-caption text-stone-600">Subsidi Sponsor</div>
                <div className="technical-text font-medium text-amber-800 mt-0.5">Rp 350.000</div>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-section-title text-stone-900">
              Pemantau Kuota Gelombang Aktif
            </h2>
            <button
              type="button"
              onClick={onViewTickets}
              className="text-sm font-medium text-[#14532D] hover:underline cursor-pointer"
            >
              Lihat Tiket Pendaftaran →
            </button>
          </div>

          <div className="space-y-4">
            {state.sunatWaves.map((w) => {
              const count = sunatParticipantCount(state, w.id);
              const pct = Math.min(100, Math.round((count / w.kuotaMaksimal) * 100));
              const minReached = count >= w.kuotaMinimal;
              return (
                <div
                  key={w.id}
                  className="p-5 rounded-xl border border-stone-200 bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 type-caption">
                    <span className="technical-text text-stone-600">{formatTanggalId(w.tanggal)}</span>
                    <span className={`font-medium ${minReached ? 'text-[#14532D]' : 'text-amber-700'}`}>
                      {w.status}
                    </span>
                  </div>
                  <h3 className="type-card-title text-stone-900 mt-1.5">{w.nama}</h3>
                  <p className="type-body-sm text-stone-600 mt-1">
                    {w.lokasi} · Sponsor: <span className="font-medium text-stone-800">{w.sponsorNama}</span>
                  </p>
                  <div className="mt-4 space-y-1.5">
                    <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#14532D]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between technical-text text-stone-600">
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
            <div className="p-4 bg-white border border-stone-200 rounded-xl space-y-1.5">
              <Stethoscope className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
              <div className="type-card-title text-stone-900">Metode Cauter Modern</div>
              <div className="type-body-sm text-stone-600">Ditangani tim medis mitra bersertifikat dan alat steril sekali pakai.</div>
            </div>
            <div className="p-4 bg-white border border-stone-200 rounded-xl space-y-1.5">
              <ShieldAlert className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
              <div className="type-card-title text-stone-900">Cek NIK Anti-Ganda</div>
              <div className="type-body-sm text-stone-600">NIK anak divalidasi otomatis agar kuota subsidi tepat sasaran.</div>
            </div>
            <div className="p-4 bg-white border border-stone-200 rounded-xl space-y-1.5">
              <Users className="w-4 h-4 text-[#14532D]" strokeWidth={1.75} />
              <div className="type-card-title text-stone-900">Tiket Antre WhatsApp</div>
              <div className="type-body-sm text-stone-600">Jadwal terkunci otomatis dan kode antre dikirim ke WA wali.</div>
            </div>
          </div>
        </div>

        {/* Inline Registration Card */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <h2 className="type-modal-title text-stone-900">
            Daftarkan Anak Langsung di Sini
          </h2>
          <p className="type-body-sm text-stone-600">
            Isi asal gampong, data anak, dan centang persetujuan wali. Sistem menempatkan peserta ke gelombang aktif secara otomatis.
          </p>

          {feedback && (
            <div
              className={`p-3.5 rounded-lg text-sm border flex items-start gap-2 ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {feedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleDirectRegister} className="space-y-3.5">
            <AcehBaratGampongPicker
              idPrefix="prog-sunat"
              value={asalGampong}
              onChange={setAsalGampong}
              required
            />
            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="block type-label text-stone-700 mb-1">Nama Anak</label>
                <input
                  type="text"
                  required
                  value={namaAnak}
                  onChange={(e) => setNamaAnak(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block type-label text-stone-700 mb-1">Usia</label>
                <input
                  type="number"
                  min={4}
                  max={15}
                  required
                  value={usia}
                  onChange={(e) => setUsia(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block type-label text-stone-700 mb-1">NIK Anak (Dicek Anti-Ganda)</label>
              <input
                type="text"
                required
                value={nikAnak}
                onChange={(e) => setNikAnak(e.target.value)}
                placeholder="110501xxxxxxxxxx"
                className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block type-label text-stone-700 mb-1">Nama Wali</label>
                <input
                  type="text"
                  required
                  value={namaWali}
                  onChange={(e) => setNamaWali(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block type-label text-stone-700 mb-1">WhatsApp Wali</label>
                <input
                  type="text"
                  required
                  value={noWaWali}
                  onChange={(e) => setNoWaWali(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                />
              </div>
            </div>
            <label className="flex items-start gap-2.5 pt-1 type-body-sm text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={persetujuanWali}
                onChange={(e) => setPersetujuanWali(e.target.checked)}
                className="mt-1"
              />
              <span>Saya selaku orang tua/wali sah menyetujui tindakan medis dan penggunaan data terbatas tim medis.</span>
            </label>
            <button
              type="submit"
              disabled={busy || !activeWave}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
            >
              {busy ? 'Memproses...' : `Daftar (${formatRupiah(500000)} saat kuota terpenuhi)`}
            </button>
          </form>
        </div>
      </section>
      <HealthRegistrationForm waves={state.sunatWaves} />
    </div>
  );
}
