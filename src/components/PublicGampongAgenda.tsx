import { useEffect, useState } from 'react';
import type { CalendarEventItem } from '../types.ts';
import { formatTanggalId } from '../utils/formatters.ts';

type PublicEvent = Pick<CalendarEventItem, 'id' | 'tanggal' | 'judul' | 'lokasi'>;

export function PublicGampongAgenda({ gampongId }: { gampongId: string }) {
  const [events, setEvents] = useState<PublicEvent[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setEvents(null);
    setError(false);
    fetch(`/api/gampong/${encodeURIComponent(gampongId)}/agenda`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data: { events: PublicEvent[] }) => {
        if (!controller.signal.aborted) setEvents(data.events);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [gampongId]);

  if (error) return <p role="alert" className="text-sm text-red-700">Agenda gagal dimuat. Silakan muat ulang halaman.</p>;
  if (!events) return <p role="status" className="text-sm text-stone-600">Memuat agenda…</p>;
  if (!events.length) return <p className="text-sm text-stone-600">Belum ada agenda publik di gampong ini.</p>;
  return (
    <ul className="divide-y divide-stone-100">
      {events.map((event) => (
        <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm">
          <span className="font-medium text-stone-900">{event.judul}</span>
          <span className="text-stone-600">{formatTanggalId(event.tanggal)} · {event.lokasi}</span>
        </li>
      ))}
    </ul>
  );
}
