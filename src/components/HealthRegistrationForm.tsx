import { useState, type FormEvent } from 'react';
import type { PlatformState } from '../types.ts';
import { formatTanggalId, isPastDeadline } from '../utils/formatters.ts';
import { AcehBaratGampongPicker } from './AcehBaratGampongPicker.tsx';

export function HealthRegistrationForm({ waves }: { waves: PlatformState['sunatWaves'] }) {
  const available = waves.filter((wave) => wave.status !== 'Selesai' && !isPastDeadline(wave.tanggal));
  const [village, setVillage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ message: string; error?: boolean }>();

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setResult(undefined);
    try {
      const res = await fetch('/api/health/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), asalGampong: village }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pendaftaran gagal.');
      form.reset();
      setVillage('');
      setResult({ message: `Pendaftaran tercatat. Kode ${data.id} · ${formatTanggalId(data.tanggal)} · ${data.lokasi}` });
    } catch (error) {
      setResult({ message: error instanceof Error ? error.message : 'Pendaftaran gagal. Silakan coba lagi.', error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="max-w-2xl space-y-4 rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
      <h2 className="type-section-title">Pendaftaran Cek Kesehatan</h2>
      {available.length === 0 ? <p className="type-body-sm text-stone-600">Belum ada sesi cek kesehatan yang tersedia.</p> : (
        <form onSubmit={register} className="space-y-3">
          <label className="block type-label">Sesi cek kesehatan
            <select name="gelombangId" required className="mt-1.5 block w-full rounded-lg border border-stone-300 bg-white p-2.5 text-sm">
              {available.map((wave) => <option key={wave.id} value={wave.id}>{formatTanggalId(wave.tanggal)} · {wave.lokasi}</option>)}
            </select>
          </label>
          <label className="block type-label">Nama peserta
            <input name="nama" required maxLength={100} className="mt-1.5 block w-full rounded-lg border border-stone-300 p-2.5 text-sm" />
          </label>
          <AcehBaratGampongPicker idPrefix="health-registration" label="Asal gampong" value={village} onChange={setVillage} required />
          <label className="block type-label">Nomor WhatsApp
            <input name="whatsapp" type="tel" required maxLength={24} className="mt-1.5 block w-full rounded-lg border border-stone-300 p-2.5 text-sm" />
          </label>
          <button type="submit" disabled={busy} className="rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">
            Daftar Cek Kesehatan
          </button>
        </form>
      )}
      {result && <p role={result.error ? 'alert' : 'status'} className={result.error ? 'text-sm text-red-700' : 'text-sm text-[#14532D]'}>{result.message}</p>}
    </section>
  );
}
