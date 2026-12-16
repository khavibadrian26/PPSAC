import { PROGRAM_CATALOG } from '../../data/seedData.ts';
import type { PlatformState, UserRole } from '../../types.ts';
import { ProgramSiagaHukumPage } from './ProgramSiagaHukumPage.tsx';
import { ProgramSunatPage } from './ProgramSunatPage.tsx';
import { ProgramBeasiswaPage } from './ProgramBeasiswaPage.tsx';
import { ProgramGampongDigitalPage } from './ProgramGampongDigitalPage.tsx';
import { ProgramPenyusunanPage } from './ProgramPenyusunanPage.tsx';
import { ProgramKalenderPage } from './ProgramKalenderPage.tsx';
import { ProgramHumanisPage } from './ProgramHumanisPage.tsx';
import { ProgramBumgPage } from './ProgramBumgPage.tsx';

interface ProgramPageRouterProps {
  programSlug: string;
  state: PlatformState;
  onStateUpdated: (next: PlatformState) => void;
  onSelectProgramSlug: (slug: string | null) => void;
  onSelectGampongSlug: (slug: string) => void;
  onQuickAccess: (area: 'warga' | 'gampong', role: UserRole, gampongId?: string) => void;
  onOpenPortalModal: () => void;
}

export function ProgramPageRouter({
  programSlug,
  state,
  onStateUpdated,
  onSelectProgramSlug,
  onSelectGampongSlug,
  onQuickAccess,
  onOpenPortalModal,
}: ProgramPageRouterProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Compact Program Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <button
          type="button"
          onClick={() => onSelectProgramSlug(null)}
          className="text-xs font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          ← Semua 8 Program
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {PROGRAM_CATALOG.map((p) => {
            const active = p.slug === programSlug;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => onSelectProgramSlug(p.slug)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-400'
                }`}
              >
                {p.kode}. {p.nama}
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Dedicated Program Page */}
      {programSlug === 'siaga-hukum' && (
        <ProgramSiagaHukumPage
          state={state}
          onQuickAccess={onQuickAccess}
          onOpenPortalModal={onOpenPortalModal}
        />
      )}
      {programSlug === 'sunat-kesehatan' && (
        <ProgramSunatPage
          state={state}
          onStateUpdated={onStateUpdated}
          onQuickAccess={onQuickAccess}
        />
      )}
      {programSlug === 'beasiswa-pendidikan' && (
        <ProgramBeasiswaPage state={state} onStateUpdated={onStateUpdated} />
      )}
      {programSlug === 'gampong-digital' && (
        <ProgramGampongDigitalPage
          state={state}
          onSelectGampongSlug={onSelectGampongSlug}
          onQuickAccess={onQuickAccess}
        />
      )}
      {programSlug === 'penyusunan-program' && (
        <ProgramPenyusunanPage state={state} onQuickAccess={onQuickAccess} />
      )}
      {programSlug === 'kalender-kegiatan' && (
        <ProgramKalenderPage state={state} onQuickAccess={onQuickAccess} />
      )}
      {programSlug === 'program-humanis' && (
        <ProgramHumanisPage state={state} onStateUpdated={onStateUpdated} />
      )}
      {programSlug === 'pendampingan-bumg' && (
        <ProgramBumgPage
          state={state}
          onSelectGampongSlug={onSelectGampongSlug}
          onQuickAccess={onQuickAccess}
        />
      )}
    </div>
  );
}
