import { useState } from 'react';
import { CheckCircle2, ExternalLink, HeartHandshake, Stethoscope, GraduationCap } from 'lucide-react';
import type { PlatformState } from '../types.ts';
import { formatRupiah, formatTanggalId, isPastDeadline } from '../utils/formatters.ts';

interface WargaPortalProps {
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
}

type WargaTab = 'sunat' | 'beasiswa' | 'humanis';

export function WargaPortal({ state, onStateUpdated }: WargaPortalProps) {
  const [tab, setTab] = useState<WargaTab>('sunat');

  // Sunat state
  const [selectedWaveId, setSelectedWaveId] = useState(state.sunatWaves[0]?.id || 'snt-1');
  const [namaAnak, setNamaAnak] = useState('');
  const [usia, setUsia] = useState('9');
  const [nikAnak, setNikAnak] = useState('');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [asalGampong, setAsalGampong] = useState(state.gampongs[0]?.nama || 'Gampong Suak Ribee');
  const [persetujuanWali, setPersetujuanWali] = useState(false);
  const [sunatMessage, setSunatMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Beasiswa state
  const [jenjangFilter, setJenjangFilter] = useState<string>('Semua');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedBeasiswaId, setSelectedBeasiswaId] = useState(state.scholarships[0]?.id || 'bsw-1');
  const [namaPelajar, setNamaPelajar] = useState('');
  const [asalPelajar, setAsalPelajar] = useState(state.gampongs[0]?.nama || 'Gampong Suak Ribee');
  const [waPelajar, setWaPelajar] = useState('');
  const [bswMessage, setBswMessage] = useState<string | null>(null);

  // Humanis state
  const [humanisForm, setHumanisForm] = useState<{
    activityId: string;
    nama: string;
    peran: 'Relawan' | 'Penerima';
    wa: string;
  }>({
    activityId: state.humanisActivities[0]?.id || 'hum-1',
    nama: '',
    peran: 'Relawan',
    wa: '',
  });
  const [humMessage, setHumMessage] = useState<string | null>(null);

  async function handleSunatSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSunatMessage(null);
    setBusy(true);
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
        setSunatMessage({ type: 'err', text: data.error || 'Pendaftaran gagal.' });
      } else {
        onStateUpdated(data.state);
        setNamaAnak('');
        setNikAnak('');
        setPersetujuanWali(false);
        setSunatMessage({
          type: 'ok',
          text:
            data.registration.statusBayar === 'Tagihan Keluar'
              ? `Terdaftar! Kuota minimal gelombang sudah tercapai sehingga tagihan Rp 500.000 telah diterbitkan untuk nomor antre ${data.registration.nomorAntre}.`
              : `Terdaftar! Menunggu kuota minimal gelombang tercapai sebelum tagihan diterbitkan.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handlePaySunat(registrationId: string, metode: 'QRIS' | 'Virtual Account') {
    setBusy(true);
    try {
      const res = await fetch('/api/sunat/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationId, metode }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setSunatMessage({
          type: 'ok',
          text: 'Pembayaran lunas tercatat otomatis. Jadwal dikunci dan tiket antrean telah dikirim ke WhatsApp wali.',
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleBeasiswaApply(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setBswMessage(null);
    try {
      const res = await fetch('/api/beasiswa/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beasiswaId: selectedBeasiswaId,
          namaPelajar,
          asalGampong: asalPelajar,
          kontakWa: waPelajar,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNamaPelajar('');
        setWaPelajar('');
        setBswMessage('Pengajuan pendampingan berkas dikirim. Pendamping ditugaskan untuk memeriksa dokumen Anda.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleHumanisJoin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setHumMessage(null);
    try {
      const res = await fetch('/api/humanis/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(humanisForm),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setHumanisForm((prev) => ({ ...prev, nama: '', wa: '' }));
        setHumMessage(`Pendaftaran sebagai ${humanisForm.peran} berhasil dicatat.`);
      }
    } finally {
      setBusy(false);
    }
  }

  const activeScholarships = state.scholarships.filter((s) => {
    const expired = isPastDeadline(s.tenggat);
    if (!showArchived && expired) return false;
    if (showArchived && !expired) return false;
    return jenjangFilter === 'Semua' || s.jenjang === jenjangFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Workspace Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Akun Warga · Orang Tua, Pelajar & Relawan
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-900 mt-1.5">
            Portal Layanan Warga
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('sunat')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'sunat' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            Tiket Sunat & Cek Kesehatan
          </button>
          <button
            type="button"
            onClick={() => setTab('beasiswa')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'beasiswa' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Pendampingan Beasiswa
          </button>
          <button
            type="button"
            onClick={() => setTab('humanis')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'humanis' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            Kegiatan Humanis
          </button>
        </div>
      </div>

      {/* TAB 1: SUNAT & CEK KESEHATAN */}
      {tab === 'sunat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Daftar Anak */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Pendaftaran Sunat Cauter Anak
              </h2>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                NIK anak diperiksa otomatis agar tidak ada pendaftaran ganda. Tagihan Rp 500.000 baru diterbitkan setelah kuota minimal gelombang tercapai; selisih biaya ditanggung sponsor yayasan.
              </p>
            </div>

            {sunatMessage && (
              <div
                className={`p-3.5 rounded-lg text-xs border ${
                  sunatMessage.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {sunatMessage.text}
              </div>
            )}

            <form onSubmit={handleSunatSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Pilih Gelombang</label>
                <select
                  value={selectedWaveId}
                  onChange={(e) => setSelectedWaveId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F4] border border-stone-300 rounded-lg"
                >
                  {state.sunatWaves.map((w) => {
                    const count = state.sunatRegistrations.filter((r) => r.gelombangId === w.id).length;
                    return (
                      <option key={w.id} value={w.id}>
                        {w.nama} ({count}/{w.kuotaMinimal} min · {w.status})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-stone-700 mb-1">Nama Lengkap Anak</label>
                  <input
                    type="text"
                    required
                    value={namaAnak}
                    onChange={(e) => setNamaAnak(e.target.value)}
                    placeholder="Contoh: Teuku Alif"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Usia (Thn)</label>
                  <input
                    type="number"
                    min={4}
                    max={15}
                    required
                    value={usia}
                    onChange={(e) => setUsia(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">NIK Anak (16 digit)</label>
                <input
                  type="text"
                  required
                  value={nikAnak}
                  onChange={(e) => setNikAnak(e.target.value)}
                  placeholder="110501xxxxxxxxxx"
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Nama Orang Tua / Wali</label>
                  <input
                    type="text"
                    required
                    value={namaWali}
                    onChange={(e) => setNamaWali(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={noWaWali}
                    onChange={(e) => setNoWaWali(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Asal Gampong</label>
                <select
                  value={asalGampong}
                  onChange={(e) => setAsalGampong(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                >
                  {state.gampongs.map((g) => (
                    <option key={g.id} value={g.nama}>
                      {g.nama}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-start gap-2.5 pt-1 text-xs text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={persetujuanWali}
                  onChange={(e) => setPersetujuanWali(e.target.checked)}
                  className="mt-0.5 rounded border-stone-300 text-[#14532D] focus:ring-[#14532D]"
                />
                <span>
                  Saya selaku orang tua/wali sah menyetujui tindakan medis sunat cauter dan pengelolaan data peserta secara terbatas oleh tim medis yayasan.
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Memeriksa NIK & Kuota...' : 'Daftarkan Anak'}
              </button>
            </form>
          </div>

          {/* Tiket, Kuota Gelombang & Pembayaran */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {state.sunatWaves.map((w) => {
                const count = state.sunatRegistrations.filter((r) => r.gelombangId === w.id).length;
                const pct = Math.min(100, Math.round((count / w.kuotaMinimal) * 100));
                return (
                  <div key={w.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-2.5">
                    <div className="text-xs text-stone-500">
                      {formatTanggalId(w.tanggal)} · {w.status}
                    </div>
                    <h3 className="font-semibold text-stone-900">{w.nama}</h3>
                    <div className="text-xs text-stone-600">{w.lokasi}</div>
                    <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#14532D]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between text-xs font-mono text-stone-700">
                      <span>Terisi: {count}/{w.kuotaMaksimal}</span>
                      <span>Min: {w.kuotaMinimal}</span>
                    </div>
                    <div className="text-[11px] text-stone-500 pt-1 border-t border-stone-100">
                      Biaya riil {formatRupiah(w.biayaRiilPerAnak)} · Iuran warga {formatRupiah(w.iuranWarga)} · Sisa disubsidi {w.sponsorNama}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-stone-200 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-stone-900">
                  Tiket Sunat & Antrean Warga
                </h3>
                <span className="text-xs font-mono text-stone-500">
                  {state.sunatRegistrations.length} peserta tercatat
                </span>
              </div>
              <div className="divide-y divide-stone-100">
                {state.sunatRegistrations.slice(0, 5).map((r) => (
                  <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-stone-500">
                        Antre {r.nomorAntre} · NIK {r.nikAnak.slice(0, 6)}••••{r.nikAnak.slice(-4)} · Tiket WA: {r.kodeTiketWa}
                      </div>
                      <div className="font-semibold text-sm text-stone-900 mt-0.5">
                        {r.namaAnak} ({r.usia} thn) — Wali: {r.namaWali}
                      </div>
                      <div className="text-xs text-stone-500">{r.asalGampong}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.statusBayar === 'Lunas' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D]">
                          <CheckCircle2 className="w-4 h-4" />
                          Lunas & Terjadwal
                        </span>
                      )}
                      {r.statusBayar === 'Menunggu Kuota' && (
                        <span className="text-xs text-stone-500">Menunggu kuota minimal</span>
                      )}
                      {r.statusBayar === 'Tagihan Keluar' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handlePaySunat(r.id, 'QRIS')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                          >
                            Bayar QRIS Rp500rb
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handlePaySunat(r.id, 'Virtual Account')}
                            className="px-3 py-1.5 text-xs font-semibold text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-100 cursor-pointer"
                          >
                            VA
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BEASISWA */}
      {tab === 'beasiswa' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
                {['Semua', 'Santri Dayah', 'SMA/MA', 'Mahasiswa S1', 'Tahfidz'].map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJenjangFilter(j)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                      jenjangFilter === j ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
                    }`}
                  >
                    {j}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline cursor-pointer"
              >
                {showArchived ? 'Lihat Beasiswa Aktif' : 'Lihat Arsip Lewat Tenggat'}
              </button>
            </div>

            <div className="space-y-4">
              {activeScholarships.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-xl p-8 text-center text-sm text-stone-600">
                  Tidak ada data beasiswa pada kategori ini.
                </div>
              ) : (
                activeScholarships.map((b) => (
                  <div key={b.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
                    <div className="text-xs text-stone-500 flex flex-wrap gap-2">
                      <span className="font-semibold text-[#14532D]">{b.jenjang}</span>
                      <span>·</span>
                      <span>{b.penyelenggara}</span>
                      <span>·</span>
                      <span className="font-mono">Tenggat {formatTanggalId(b.tenggat)}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-stone-900">{b.nama}</h3>
                    <p className="text-xs text-stone-600 leading-relaxed">{b.deskripsi}</p>
                    <div className="text-[11px] text-stone-500">Sumber resmi: {b.sumberResmi}</div>
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      {!isPastDeadline(b.tenggat) && (
                        <button
                          type="button"
                          onClick={() => setSelectedBeasiswaId(b.id)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                        >
                          Ajukan Pendampingan Berkas
                        </button>
                      )}
                      <a
                        href={b.tautanResmi}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-stone-700 hover:underline"
                      >
                        Portal Resmi <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Ajukan Pendampingan Berkas
              </h2>
              {bswMessage && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  {bswMessage}
                </div>
              )}
              <form onSubmit={handleBeasiswaApply} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Program Beasiswa</label>
                  <select
                    value={selectedBeasiswaId}
                    onChange={(e) => setSelectedBeasiswaId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F4] border border-stone-300 rounded-lg"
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
                  <label className="block text-xs font-medium text-stone-700 mb-1">Nama Pelajar / Santri</label>
                  <input
                    type="text"
                    required
                    value={namaPelajar}
                    onChange={(e) => setNamaPelajar(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Asal Gampong</label>
                  <select
                    value={asalPelajar}
                    onChange={(e) => setAsalPelajar(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                  >
                    {state.gampongs.map((g) => (
                      <option key={g.id} value={g.nama}>
                        {g.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={waPelajar}
                    onChange={(e) => setWaPelajar(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                >
                  Kirim Permohonan Pendampingan
                </button>
              </form>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
              <h3 className="font-semibold text-sm text-stone-900">Status Pendampingan Berkas</h3>
              <div className="divide-y divide-stone-100">
                {state.scholarshipApplications.map((app) => (
                  <div key={app.id} className="py-3 text-xs space-y-1">
                    <div className="font-semibold text-stone-900">
                      {app.namaPelajar} · {app.asalGampong}
                    </div>
                    <div className="text-stone-600">{app.beasiswaNama}</div>
                    <div className="font-mono text-[#14532D]">
                      Status: {app.statusBerkas} · Pendamping: {app.pendampingNama}
                    </div>
                    <div className="text-stone-500">{app.catatan}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HUMANIS */}
      {tab === 'humanis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {state.humanisActivities.map((act) => (
              <div key={act.id} className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
                <div className="text-xs text-stone-500">
                  {act.status} · {formatTanggalId(act.tanggal)} · Didanai oleh {act.sponsorNama}
                </div>
                <h2 className="font-display text-xl font-semibold text-stone-900">{act.judul}</h2>
                <p className="text-xs text-stone-600 leading-relaxed">{act.deskripsi}</p>
                <div className="text-xs font-mono text-stone-700 pt-2 border-t border-stone-100 flex flex-wrap gap-4">
                  <span>Lokasi: {act.lokasi}</span>
                  <span>
                    Terdaftar: {act.pendaftar.length} warga (Kuota relawan {act.kuotaRelawan}, penerima {act.kuotaPenerima})
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-xl font-semibold text-stone-900">
              Daftar Relawan atau Penerima Manfaat
            </h2>
            <p className="text-xs text-stone-600">
              Seluruh kegiatan humanis gampong didanai sponsor mitra tanpa penggalangan dana publik.
            </p>
            {humMessage && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {humMessage}
              </div>
            )}
            <form onSubmit={handleHumanisJoin} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Pilih Kegiatan</label>
                <select
                  value={humanisForm.activityId}
                  onChange={(e) => setHumanisForm((p) => ({ ...p, activityId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F4] border border-stone-300 rounded-lg"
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
                <label className="block text-xs font-medium text-stone-700 mb-1">Peran Pendaftaran</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Relawan', 'Penerima'] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setHumanisForm((p) => ({ ...p, peran: role }))}
                      className={`py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                        humanisForm.peran === role
                          ? 'bg-[#14532D] text-white border-[#14532D]'
                          : 'bg-white text-stone-700 border-stone-300'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={humanisForm.nama}
                  onChange={(e) => setHumanisForm((p) => ({ ...p, nama: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Nomor WhatsApp</label>
                <input
                  type="text"
                  required
                  value={humanisForm.wa}
                  onChange={(e) => setHumanisForm((p) => ({ ...p, wa: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
              >
                Kirim Pendaftaran
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
