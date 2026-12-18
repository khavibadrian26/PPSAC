import { useState } from 'react';
import type { PlatformState } from '../../types.ts';
import { PublicGampongAgenda } from '../PublicGampongAgenda.tsx';

export function ProgramKalenderPage({ state }: { state: PlatformState }) {
  const [gampongId, setGampongId] = useState(state.gampongs[0]?.id ?? '');
  const gampong = state.gampongs.find((item) => item.id === gampongId);

  return (
    <section className="space-y-5 rounded-xl border border-stone-200 bg-white p-5 sm:p-8">
      <div>
        <h1 className="type-page-title text-stone-900">Kalender Kegiatan Gampong</h1>
        <p className="type-body mt-2 text-stone-600">Pilih gampong untuk melihat jadwal kegiatan yang diumumkan kepada warga.</p>
      </div>
      {gampong ? (
        <>
          <label className="block max-w-md type-label text-stone-800">Pilih gampong
            <select value={gampongId} onChange={(event) => setGampongId(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-stone-300 bg-white p-2.5 text-sm">
              {state.gampongs.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
            </select>
          </label>
          <div className="border-t border-stone-200 pt-4">
            <h2 className="type-card-title mb-2">{gampong.nama}</h2>
            <PublicGampongAgenda key={gampong.id} gampongId={gampong.id} />
          </div>
        </>
      ) : <p className="text-sm text-stone-600">Belum ada kalender gampong yang tersedia.</p>}
    </section>
  );
}
