import { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import type { PlatformState, UserRole } from '../../types.ts';
import { formatTanggalId } from '../../utils/formatters.ts';

interface Props {
  state: PlatformState;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole, gampongId?: string) => void;
}

const MONTHS = [
  { year: 2026, monthIndex: 11, label: 'Desember 2026', days: 31, startDayOffset: 1 }, // Dec 1 2026 is Tuesday (Mon=0 -> 1)
  { year: 2027, monthIndex: 0, label: 'Januari 2027', days: 31, startDayOffset: 4 }, // Jan 1 2027 is Friday (Mon=0 -> 4)
];

export function ProgramKalenderPage({ state, onQuickAccess }: Props) {
  const [monthCursor, setMonthCursor] = useState(0);
  const [selectedDate, setSelectedDate] = useState('2026-12-26');
  const [selectedGampongId, setSelectedGampongId] = useState(state.gampongs[0]?.id || 'gmp-1');
  const [checkResult, setCheckResult] = useState<{
    conflicts: { tanggal: string; judul: string; kategori: string }[];
    suggestions: string[];
  } | null>(null);

  const currentMonth = MONTHS[monthCursor];

  const eventsByDate = useMemo(() => {
    const map: Record<string, typeof state.calendarEvents> = {};
    for (const ev of state.calendarEvents) {
      if (!map[ev.tanggal]) map[ev.tanggal] = [];
      map[ev.tanggal].push(ev);
    }
    return map;
  }, [state.calendarEvents]);

  async function inspectDate(iso: string) {
    setSelectedDate(iso);
    const res = await fetch('/api/calendar/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tanggal: iso, gampongId: selectedGampongId }),
    });
    if (res.ok) {
      setCheckResult(await res.json());
    }
  }

  const dayCells = Array.from({ length: currentMonth.days }, (_, idx) => {
    const dayNum = idx + 1;
    const mm = String(currentMonth.monthIndex + 1).padStart(2, '0');
    const dd = String(dayNum).padStart(2, '0');
    return {
      dayNum,
      iso: `${currentMonth.year}-${mm}-${dd}`,
    };
  });

  const selectedDayEvents = eventsByDate[selectedDate] || [];

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-wider text-[#14532D]">
            Program 06 · Mesin Kalender Induk & Gampong
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 mt-2 leading-tight">
            Kalender Kegiatan Gampong & Deteksi Bentrok Otomatis
          </h1>
          <p className="text-sm text-stone-600 mt-2 leading-relaxed">
            Satu mesin kalender dipakai bersama oleh Penyusunan Program dan agenda gampong. Klik tanggal mana saja pada kisi kalender untuk memeriksa hari besar, momen sensitif, dan bentrok acara gampong lain.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onQuickAccess('gampong', 'operator', selectedGampongId)}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] shrink-0 cursor-pointer"
        >
          Tambah Acara di Portal Gampong
        </button>
      </section>

      {/* Interactive Monthly Grid + Conflict Detector Side Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              {currentMonth.label}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={monthCursor === 0}
                onClick={() => setMonthCursor(0)}
                className="p-2 rounded-lg border border-stone-200 disabled:opacity-40 hover:bg-stone-100 cursor-pointer"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={monthCursor === MONTHS.length - 1}
                onClick={() => setMonthCursor(1)}
                className="p-2 rounded-lg border border-stone-200 disabled:opacity-40 hover:bg-stone-100 cursor-pointer"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday labels */}
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-stone-500 border-b border-stone-200 pb-2">
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          {/* Calendar Cells */}
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: currentMonth.startDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-20 rounded-lg bg-stone-50/60" />
            ))}
            {dayCells.map((cell) => {
              const evs = eventsByDate[cell.iso] || [];
              const isSelected = selectedDate === cell.iso;
              const hasSensitive = evs.some((e) => e.kategori === 'Momen Sensitif' || e.kategori === 'Hari Besar');
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => inspectDate(cell.iso)}
                  className={`h-20 p-2 rounded-lg border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#14532D] bg-[#FAF8F4] ring-1 ring-[#14532D]'
                      : hasSensitive
                        ? 'border-amber-200 bg-amber-50/40 hover:border-amber-400'
                        : 'border-stone-200 bg-white hover:border-stone-400'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-stone-800">{cell.dayNum}</span>
                  <div className="space-y-0.5 overflow-hidden">
                    {evs.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`text-[10px] leading-tight truncate font-medium ${
                          ev.kategori === 'Momen Sensitif'
                            ? 'text-red-700'
                            : ev.kategori === 'Agenda Yayasan'
                              ? 'text-[#14532D]'
                              : 'text-stone-700'
                        }`}
                      >
                        {ev.judul}
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Conflict Checker Panel */}
        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
          <div>
            <div className="text-xs font-mono text-stone-500">Pemeriksaan Tanggal</div>
            <h3 className="font-display text-2xl font-semibold text-stone-900 mt-1">
              {formatTanggalId(selectedDate)}
            </h3>
          </div>

          <div className="text-xs">
            <label className="block font-medium text-stone-700 mb-1">Simulasikan dari Gampong:</label>
            <select
              value={selectedGampongId}
              onChange={(e) => {
                setSelectedGampongId(e.target.value);
                inspectDate(selectedDate);
              }}
              className="w-full px-3 py-2 bg-[#FAF8F4] border border-stone-300 rounded-lg"
            >
              {state.gampongs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nama}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => inspectDate(selectedDate)}
            className="w-full py-2.5 text-xs font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800 cursor-pointer flex items-center justify-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            Cek Bentrok Tanggal Ini
          </button>

          {checkResult && checkResult.conflicts.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                Bentrok Terdeteksi
              </div>
              <ul className="list-disc list-inside space-y-1">
                {checkResult.conflicts.map((c, idx) => (
                  <li key={idx}>
                    {c.kategori}: {c.judul}
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <span className="font-semibold">Saran tanggal aman:</span>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {checkResult.suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => inspectDate(s)}
                      className="px-2.5 py-1 bg-white border border-amber-400 rounded font-mono text-[11px] hover:bg-amber-100 cursor-pointer"
                    >
                      {formatTanggalId(s)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {checkResult && checkResult.conflicts.length === 0 && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Tanggal ini aman dan tidak bertabrakan dengan hari besar, momen sensitif, maupun agenda gampong lain.</span>
            </div>
          )}

          <div className="pt-3 border-t border-stone-200 space-y-2 text-xs">
            <div className="font-semibold text-stone-900">Agenda Tercatat pada Tanggal Ini:</div>
            {selectedDayEvents.length === 0 ? (
              <div className="text-stone-500">Belum ada kegiatan terjadwal.</div>
            ) : (
              selectedDayEvents.map((ev) => (
                <div key={ev.id} className="p-3 rounded-lg bg-[#FAF8F4] border border-stone-200 space-y-0.5">
                  <div className="font-semibold text-stone-900">{ev.judul}</div>
                  <div className="text-stone-600">{ev.kategori} · {ev.lokasi}</div>
                  {ev.catatan && <div className="text-stone-500">{ev.catatan}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
