import { useState, type FormEvent } from 'react';

export function ContactForm({ program }: { program?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError('');
    setSent(false);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), program }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Pesan gagal dikirim.');
        return;
      }
      form.reset();
      setSent(true);
    } catch {
      setError('Pesan gagal dikirim. Periksa koneksi lalu coba kembali.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm';
  return (
    <form onSubmit={send} className="space-y-3">
      <label className="block type-label">Nama
        <input name="nama" autoComplete="name" required maxLength={100} className={field} />
      </label>
      <label className="block type-label">Nomor WhatsApp
        <input name="wa" type="tel" autoComplete="tel" required maxLength={24} className={field} />
      </label>
      <label className="block type-label">Pesan
        <textarea name="pesan" required maxLength={1000} rows={3} className={field} />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {sent && <p role="status" className="text-sm font-medium text-[#14532D]">Pesan diterima sekretariat.</p>}
      <button type="submit" disabled={busy} className="rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60">
        {busy ? 'Mengirim…' : 'Kirim Pesan'}
      </button>
    </form>
  );
}
