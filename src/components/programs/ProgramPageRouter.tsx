import type { PlatformState, WargaService } from '../../types.ts';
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
  onRegister: (service?: WargaService) => void;
}

export function ProgramPageRouter({
  programSlug,
  state,
  onStateUpdated,
  onSelectProgramSlug,
  onSelectGampongSlug,
  onRegister,
}: ProgramPageRouterProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <button type="button" onClick={() => onSelectProgramSlug(null)} className="text-sm font-medium text-[#14532D] hover:underline">
        ← Semua Program
      </button>

      {/* Render Dedicated Program Page */}
      {programSlug === 'siaga-hukum' && (
        <ProgramSiagaHukumPage
          state={state}
        />
      )}
      {programSlug === 'sunat-kesehatan' && (
        <ProgramSunatPage
          state={state}
          onStateUpdated={onStateUpdated}
          onViewTickets={() => onRegister('sunat')}
        />
      )}
      {programSlug === 'beasiswa-pendidikan' && (
        <ProgramBeasiswaPage state={state} onStateUpdated={onStateUpdated} />
      )}
      {programSlug === 'gampong-digital' && (
        <ProgramGampongDigitalPage
          state={state}
          onSelectGampongSlug={onSelectGampongSlug}
        />
      )}
      {programSlug === 'penyusunan-program' && (
        <ProgramPenyusunanPage state={state} />
      )}
      {programSlug === 'kalender-kegiatan' && (
        <ProgramKalenderPage state={state} />
      )}
      {programSlug === 'program-humanis' && (
        <ProgramHumanisPage state={state} onStateUpdated={onStateUpdated} />
      )}
      {programSlug === 'pendampingan-bumg' && (
        <ProgramBumgPage
          state={state}
          onSelectGampongSlug={onSelectGampongSlug}
        />
      )}
    </div>
  );
}
