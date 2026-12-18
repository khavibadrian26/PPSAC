import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, HeartHandshake, Stethoscope, GraduationCap } from 'lucide-react';
import type { PlatformState, SunatReceipt, WargaService } from '../types.ts';
import { findOpenSunatWave, formatRupiah, formatTanggalId, isPastDeadline, sunatParticipantCount } from '../utils/formatters.ts';
import { AcehBaratGampongPicker } from './AcehBaratGampongPicker.tsx';
import { HealthRegistrationForm } from './HealthRegistrationForm.tsx';

interface WargaPortalProps {
  state: PlatformState;
  initialService?: string | null;
  onStateUpdated: (next: PlatformState) => void;
}

export function WargaPortal({ state, initialService, onStateUpdated }: WargaPortalProps) {
  const [tab, setTab] = useState<WargaService>(() => (
    initialService === 'kesehatan' || initialService === 'beasiswa' || initialService === 'humanis' ? initialService : 'sunat'
  ));

  // Sunat state (gelombang aktif dipilih otomatis oleh sistem)
  const activeWave = findOpenSunatWave(state);
  const [namaAnak, setNamaAnak] = useState('');
  const [usia, setUsia] = useState('9');
  const [nikAnak, setNikAnak] = useState('');
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [asalGampong, setAsalGampong] = useState('');
  const [persetujuanWali, setPersetujuanWali] = useState(false);
  const [sunatMessage, setSunatMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [tickets, setTickets] = useState<SunatReceipt[]>([]);
  const [ticketError, setTicketError] = useState('');
  const [busy, setBusy] = useState(false);

  // Beasiswa state
  const [jenjangFilter, setJenjangFilter] = useState<string>('Semua');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedBeasiswaId, setSelectedBeasiswaId] = useState(state.scholarships[0]?.id || 'bsw-1');
  const [namaPelajar, setNamaPelajar] = useState('');
  const [asalPelajar, setAsalPelajar] = useState('');
  const [waPelajar, setWaPelajar] = useState('');
  const [bswMessage, setBswMessage] = useState<string | null>(null);

  // Humanis state
  const [humanisForm, setHumanisForm] = useState<{
    activityId: string;
    nama: string;
    peran: 'Relawan' | 'Penerima';
    asalGampong: string;
    wa: string;
  }>({
    activityId: state.humanisActivities[0]?.id || 'hum-1',
    nama: '',
    peran: 'Relawan',
    asalGampong: '',
    wa: '',
  });
  const [humMessage, setHumMessage] = useState<string | null>(null);

  const refreshTickets = useCallback(async (signal?: AbortSignal) => {
    setTicketError('');
    try {
      const res = await fetch('/api/sunat/tickets', { signal });
      if (!res.ok) throw new Error();
      const data = await res.json() as { tickets: SunatReceipt[] };
      if (!signal?.aborted) setTickets(data.tickets);
    } catch {
      if (!signal?.aborted) setTicketError('Tiket gagal dimuat. Coba perbarui status.');
    }
  }, []);

  useEffect(() => {
    if (tab !== 'sunat') return;
    const controller = new AbortController();
    void refreshTickets(controller.signal);
    return () => controller.abort();
  }, [tab, refreshTickets]);

  async function handleSunatSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWave) return;
    setSunatMessage(null);
    setBusy(true);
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
        setSunatMessage({ type: 'err', text: data.error || 'Pendaftaran gagal.' });
      } else {
        onStateUpdated(data.state);
        setTickets((items) => [data.registration, ...items.filter((item) => item.id !== data.registration.id)]);
        void refreshTickets();
        setNamaAnak('');
        setNikAnak('');
        setAsalGampong('');
        setPersetujuanWali(false);
        setSunatMessage({
          type: 'ok',
          text:
            data.registration.statusBayar === 'Tagihan Keluar'
              ? `Terdaftar! Kuota minimal gelombang sudah tercapai sehingga tagihan Rp 500.000 telah diterbitkan untuk nomor antre ${data.registration.nomorAntre}.`
              : `Terdaftar! Menunggu kuota minimal gelombang tercapai sebelum tagihan diterbitkan.`,
        });
      }
    } catch {
      setSunatMessage({ type: 'err', text: 'Gagal mengirim pendaftaran. Periksa koneksi dan coba lagi.' });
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
        onStateUpdated(data.state);
        setTickets((items) => items.map((item) => item.id === registrationId ? data.registration : item));
        setSunatMessage({
          type: 'ok',
          text: 'Pembayaran simulasi tercatat. Kode tiket tersedia di daftar antrean.',
        });
      } else {
        setSunatMessage({ type: 'err', text: data.error || 'Pembayaran gagal.' });
      }
    } catch {
      setSunatMessage({ type: 'err', text: 'Gagal menghubungi layanan pembayaran. Silakan coba lagi.' });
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
        setAsalPelajar('');
        setWaPelajar('');
        setBswMessage('Pengajuan pendampingan berkas dikirim. Pendamping ditugaskan untuk memeriksa dokumen Anda.');
      } else {
        setBswMessage(data.error || 'Pengajuan gagal.');
      }
    } catch {
      setBswMessage('Gagal mengirim pengajuan. Periksa koneksi dan coba lagi.');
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
        setHumanisForm((prev) => ({ ...prev, nama: '', asalGampong: '', wa: '' }));
        setHumMessage(`Pendaftaran sebagai ${humanisForm.peran} berhasil dicatat.`);
      } else {
        setHumMessage(data.error || 'Pendaftaran gagal.');
      }
    } catch {
      setHumMessage('Gagal mengirim pendaftaran. Periksa koneksi dan coba lagi.');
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
          <p className="type-eyebrow text-[#14532D]">
            Kabupaten Aceh Barat
          </p>
          <h1 className="type-page-title text-stone-900 mt-1.5">
            Pendaftaran Program Warga
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('sunat')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'sunat' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Stethoscope className="w-4 h-4" strokeWidth={1.75} />
            Tiket Sunat
          </button>
          <button
            type="button"
            onClick={() => setTab('kesehatan')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'kesehatan' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Cek Kesehatan
          </button>
          <button
            type="button"
            onClick={() => setTab('beasiswa')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'beasiswa' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <GraduationCap className="w-4 h-4" strokeWidth={1.75} />
            Pendampingan Beasiswa
          </button>
          <button
            type="button"
            onClick={() => setTab('humanis')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer ${
              tab === 'humanis' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <HeartHandshake className="w-4 h-4" strokeWidth={1.75} />
            Kegiatan Humanis
          </button>
        </div>
      </div>

      {/* TAB 1: SUNAT & CEK KESEHATAN */}
      {tab === 'kesehatan' && <HealthRegistrationForm waves={state.sunatWaves} />}

      {tab === 'sunat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form Daftar Anak */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="type-modal-title text-stone-900">
                Pendaftaran Sunat Cauter Anak
              </h2>
              <p className="type-body-sm text-stone-600 mt-1.5">
                NIK anak diperiksa otomatis agar tidak ada pendaftaran ganda. Pendaftaran langsung masuk ke gelombang aktif berikutnya; tagihan Rp 500.000 baru diterbitkan setelah kuota minimal tercapai.
              </p>
            </div>

            {sunatMessage && (
              <div
                className={`p-3.5 rounded-lg text-sm border ${
                  sunatMessage.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {sunatMessage.text}
              </div>
            )}

            <form onSubmit={handleSunatSubmit} className="space-y-4">
              <AcehBaratGampongPicker
                idPrefix="warga-sunat"
                value={asalGampong}
                onChange={setAsalGampong}
                required
              />

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block type-label text-stone-700 mb-1">Nama Lengkap Anak</label>
                  <input
                    type="text"
                    required
                    value={namaAnak}
                    onChange={(e) => setNamaAnak(e.target.value)}
                    placeholder="Contoh: Teuku Alif"
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Usia (Thn)</label>
                  <input
                    type="number"
                    min={4}
                    max={15}
                    required
                    value={usia}
                    onChange={(e) => setUsia(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block type-label text-stone-700 mb-1">NIK Anak (16 digit)</label>
                <input
                  type="text"
                  required
                  value={nikAnak}
                  onChange={(e) => setNikAnak(e.target.value)}
                  placeholder="110501xxxxxxxxxx"
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block type-label text-stone-700 mb-1">Nama Orang Tua / Wali</label>
                  <input
                    type="text"
                    required
                    value={namaWali}
                    onChange={(e) => setNamaWali(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={noWaWali}
                    onChange={(e) => setNoWaWali(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 pt-1 type-body-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={persetujuanWali}
                  onChange={(e) => setPersetujuanWali(e.target.checked)}
                  className="mt-1 rounded border-stone-300 text-[#14532D] focus:ring-[#14532D]"
                />
                <span>
                  Saya selaku orang tua/wali sah menyetujui tindakan medis sunat cauter dan pengelolaan data peserta secara terbatas oleh tim medis yayasan.
                </span>
              </label>

              <button
                type="submit"
                disabled={busy || !activeWave}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {busy ? 'Memeriksa NIK & Kuota...' : 'Daftarkan Anak'}
              </button>
            </form>
          </div>

          {/* Tiket, Kuota Gelombang & Pembayaran */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {state.sunatWaves.map((w) => {
                const count = sunatParticipantCount(state, w.id);
                const pct = Math.min(100, Math.round((count / w.kuotaMinimal) * 100));
                return (
                  <div key={w.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-2.5">
                    <div className="type-caption text-stone-600">
                      <span className="technical-text text-stone-600">{formatTanggalId(w.tanggal)}</span> · {w.status}
                    </div>
                    <h3 className="type-card-title text-stone-900">{w.nama}</h3>
                    <div className="text-sm text-stone-600">{w.lokasi}</div>
                    <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#14532D]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between technical-text text-stone-700">
                      <span>Terisi: {count}/{w.kuotaMaksimal}</span>
                      <span>Min: {w.kuotaMinimal}</span>
                    </div>
                    <div className="type-caption text-stone-600 pt-2 border-t border-stone-100">
                      Biaya riil <span className="font-mono">{formatRupiah(w.biayaRiilPerAnak)}</span> · Iuran warga{' '}
                      <span className="font-mono">{formatRupiah(w.iuranWarga)}</span> · Sisa disubsidi {w.sponsorNama}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <h3 className="type-modal-title text-stone-900">
                  Tiket Pendaftaran Sunat
                </h3>
                <button type="button" onClick={() => void refreshTickets()} className="text-sm font-medium text-[#14532D] hover:underline">
                  Perbarui status
                </button>
              </div>
              <div className="divide-y divide-stone-100">
                {ticketError && <p role="alert" className="p-4 text-sm text-red-700">{ticketError}</p>}
                {!ticketError && tickets.length === 0 && <p className="p-4 text-sm text-stone-600">Tiket tampil di sini setelah Anda mendaftar melalui peramban ini.</p>}
                {tickets.map((r) => (
                  <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="technical-text text-stone-600">
                        Antre {r.nomorAntre} · Tiket: {r.kodeTiketWa}
                      </div>
                      <div className="font-medium text-sm text-stone-900 mt-1">
                        {r.namaAnak}
                      </div>
                      <div className="type-caption text-stone-600">{state.sunatWaves.find((wave) => wave.id === r.gelombangId)?.nama}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r.statusBayar === 'Lunas' && (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D]">
                          <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                          Lunas & Terjadwal
                        </span>
                      )}
                      {r.statusBayar === 'Menunggu Kuota' && (
                        <span className="text-sm text-stone-600">Menunggu kuota minimal</span>
                      )}
                      {r.statusBayar === 'Tagihan Keluar' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handlePaySunat(r.id, 'QRIS')}
                            className="px-3 py-1.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                          >
                            Simulasi QRIS
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handlePaySunat(r.id, 'Virtual Account')}
                            className="px-3 py-1.5 text-sm font-medium text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                          >
                            Simulasi VA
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
              <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
                {['Semua', 'Santri Dayah', 'SMA/MA', 'Mahasiswa S1', 'Tahfidz'].map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJenjangFilter(j)}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md cursor-pointer whitespace-nowrap ${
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
                className="text-sm font-medium text-stone-600 hover:text-stone-900 underline cursor-pointer"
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
                    <div className="type-caption text-stone-600 flex flex-wrap gap-2">
                      <span className="font-medium text-[#14532D]">{b.jenjang}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.penyelenggara}</span>
                      <span aria-hidden="true">·</span>
                      <span className="technical-text text-stone-600">Tenggat {formatTanggalId(b.tenggat)}</span>
                    </div>
                    <h3 className="type-card-title text-stone-900">{b.nama}</h3>
                    <p className="type-body-sm text-stone-600">{b.deskripsi}</p>
                    <div className="type-caption text-stone-600">Sumber resmi: {b.sumberResmi}</div>
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      {!isPastDeadline(b.tenggat) && (
                        <button
                          type="button"
                          onClick={() => setSelectedBeasiswaId(b.id)}
                          className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                        >
                          Ajukan Pendampingan Berkas
                        </button>
                      )}
                      <a
                        href={b.tautanResmi}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 hover:underline"
                      >
                        Portal Resmi <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <h2 className="type-modal-title text-stone-900">
                Ajukan Pendampingan Berkas
              </h2>
              {bswMessage && (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                  {bswMessage}
                </div>
              )}
              <form onSubmit={handleBeasiswaApply} className="space-y-3.5">
                <AcehBaratGampongPicker
                  idPrefix="warga-beasiswa"
                  value={asalPelajar}
                  onChange={setAsalPelajar}
                  required
                />
                <div>
                  <label className="block type-label text-stone-700 mb-1">Program Beasiswa</label>
                  <select
                    value={selectedBeasiswaId}
                    onChange={(e) => setSelectedBeasiswaId(e.target.value)}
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
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={waPelajar}
                    onChange={(e) => setWaPelajar(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                >
                  Kirim Permohonan Pendampingan
                </button>
              </form>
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
                <div className="type-caption text-stone-600">
                  {act.status} · <span className="technical-text">{formatTanggalId(act.tanggal)}</span> · Didanai oleh {act.sponsorNama}
                </div>
                <h2 className="type-card-title text-stone-900">{act.judul}</h2>
                <p className="type-body-sm text-stone-600">{act.deskripsi}</p>
                <div className="type-caption text-stone-700 pt-2.5 border-t border-stone-100 flex flex-wrap gap-4">
                  <span>Lokasi: {act.lokasi}</span>
                  <span>
                    Terdaftar: <span className="technical-text font-medium">
                      {(state.publicStats?.humanis[act.id]?.relawan ?? 0) + (state.publicStats?.humanis[act.id]?.penerima ?? 0)}
                    </span> warga (Kuota relawan{' '}
                    <span className="technical-text">{act.kuotaRelawan}</span>, penerima{' '}
                    <span className="technical-text">{act.kuotaPenerima}</span>)
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4 h-fit">
            <h2 className="type-modal-title text-stone-900">
              Daftar Relawan atau Penerima Manfaat
            </h2>
            <p className="type-body-sm text-stone-600">
              Seluruh kegiatan humanis gampong didanai sponsor mitra tanpa penggalangan dana publik.
            </p>
            {humMessage && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                {humMessage}
              </div>
            )}
            <form onSubmit={handleHumanisJoin} className="space-y-3.5">
              <AcehBaratGampongPicker
                idPrefix="warga-humanis"
                value={humanisForm.asalGampong}
                onChange={(val) => setHumanisForm((p) => ({ ...p, asalGampong: val }))}
                required
              />
              <div>
                <label className="block type-label text-stone-700 mb-1">Pilih Kegiatan</label>
                <select
                  value={humanisForm.activityId}
                  onChange={(e) => setHumanisForm((p) => ({ ...p, activityId: e.target.value }))}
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
                <label className="block type-label text-stone-700 mb-1">Peran Pendaftaran</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Relawan', 'Penerima'] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setHumanisForm((p) => ({ ...p, peran: role }))}
                      className={`py-2 text-sm font-medium rounded-lg border cursor-pointer ${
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
                <label className="block type-label text-stone-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={humanisForm.nama}
                  onChange={(e) => setHumanisForm((p) => ({ ...p, nama: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block type-label text-stone-700 mb-1">Nomor WhatsApp</label>
                <input
                  type="text"
                  required
                  value={humanisForm.wa}
                  onChange={(e) => setHumanisForm((p) => ({ ...p, wa: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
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
