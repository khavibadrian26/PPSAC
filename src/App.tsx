import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { Header, type PublicSection } from './components/Header.tsx';
import { PortalSwitchModal } from './components/PortalSwitchModal.tsx';
import { PublicViews } from './components/PublicViews.tsx';
import { WargaPortal } from './components/WargaPortal.tsx';
import { GampongPortal } from './components/GampongPortal.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { AdminAuthGate } from './components/AdminAuthGate.tsx';
import { PROGRAM_CATALOG } from './data/seedData.ts';
import type { AdminRole, AdminSession, PlatformState, UserRole } from './types.ts';

function parsePathState(): {
  area: 'publik' | 'warga' | 'gampong' | 'pengelola';
  section: PublicSection;
  programSlug: string | null;
  gampongSlug: string | null;
} {
  const path = window.location.pathname;
  if (path.startsWith('/program/')) {
    const slug = path.replace('/program/', '').split('/')[0];
    if (PROGRAM_CATALOG.some((p) => p.slug === slug)) {
      return { area: 'publik', section: 'program', programSlug: slug, gampongSlug: null };
    }
  }
  if (path.startsWith('/gampong/')) {
    const slug = path.replace('/gampong/', '').split('/')[0];
    if (slug) {
      return { area: 'publik', section: 'gampong', programSlug: null, gampongSlug: slug };
    }
  }
  if (path === '/program') {
    return { area: 'publik', section: 'program', programSlug: null, gampongSlug: null };
  }
  if (path === '/gampong') {
    return { area: 'publik', section: 'gampong', programSlug: null, gampongSlug: null };
  }
  if (path === '/berita') {
    return { area: 'publik', section: 'berita', programSlug: null, gampongSlug: null };
  }
  if (path === '/kalender') {
    return { area: 'publik', section: 'kalender', programSlug: null, gampongSlug: null };
  }
  return { area: 'publik', section: 'beranda', programSlug: null, gampongSlug: null };
}

export default function App() {
  const initialRoute = parsePathState();

  const [state, setState] = useState<PlatformState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeArea, setActiveArea] = useState<'publik' | 'warga' | 'gampong' | 'pengelola'>(initialRoute.area);
  const [currentRole, setCurrentRole] = useState<UserRole>('publik');
  const [activePublicSection, setActivePublicSection] = useState<PublicSection>(initialRoute.section);
  const [selectedGampongSlug, setSelectedGampongSlug] = useState<string | null>(initialRoute.gampongSlug);
  const [selectedProgramSlug, setSelectedProgramSlug] = useState<string | null>(initialRoute.programSlug);
  const [selectedGampongId, setSelectedGampongId] = useState<string>('gmp-1');
  const [portalModalOpen, setPortalModalOpen] = useState(false);

  // Admin session & state kept strictly in React memory (never persisted to browser storage)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [adminState, setAdminState] = useState<PlatformState | null>(null);
  const [pendingAdminRole, setPendingAdminRole] = useState<AdminRole>('admin_induk');
  const [adminLockReason, setAdminLockReason] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/state')
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat data platform.');
        return res.json();
      })
      .then((data: PlatformState) => {
        if (active) setState(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Terjadi kesalahan memuat data.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function onPopState() {
      const next = parsePathState();
      setActiveArea(next.area);
      setActivePublicSection(next.section);
      setSelectedProgramSlug(next.programSlug);
      setSelectedGampongSlug(next.gampongSlug);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function syncUrl(urlPath: string) {
    if (window.location.pathname !== urlPath) {
      window.history.pushState({}, '', urlPath);
    }
  }

  function refreshPublicState() {
    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PlatformState | null) => {
        if (data) setState(data);
      })
      .catch(() => {});
  }

  function handleNavigatePublic(section: PublicSection) {
    setActiveArea('publik');
    setActivePublicSection(section);
    setSelectedGampongSlug(null);
    setSelectedProgramSlug(null);
    syncUrl(section === 'beranda' ? '/' : `/${section}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectProgramSlug(slug: string | null) {
    setActiveArea('publik');
    setActivePublicSection('program');
    setSelectedGampongSlug(null);
    setSelectedProgramSlug(slug);
    syncUrl(slug ? `/program/${slug}` : '/program');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectGampongSlug(slug: string | null) {
    setActiveArea('publik');
    setActivePublicSection('gampong');
    setSelectedProgramSlug(null);
    setSelectedGampongSlug(slug);
    syncUrl(slug ? `/gampong/${slug}` : '/gampong');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectAccess(
    area: 'publik' | 'warga' | 'gampong' | 'pengelola',
    role: UserRole,
    gampongId?: string
  ) {
    setActiveArea(area);
    setCurrentRole(role);
    if (gampongId) setSelectedGampongId(gampongId);

    if (area === 'pengelola') {
      const targetAdminRole: AdminRole =
        role === 'mitra_advokat' || role === 'admin_program' ? role : 'admin_induk';
      setPendingAdminRole(targetAdminRole);
      if (adminSession && adminSession.role !== targetAdminRole) {
        // Require explicit re-authentication when switching admin roles
        fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminSession.token}` },
        }).catch(() => {});
        setAdminSession(null);
        setAdminState(null);
      }
      setAdminLockReason(null);
    }

    if (area === 'publik') {
      syncUrl('/');
      setActivePublicSection('beranda');
      setSelectedProgramSlug(null);
      setSelectedGampongSlug(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLockAdminSession(reason?: string) {
    if (adminSession) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminSession.token}` },
        });
      } catch {
        // Ignore network errors while clearing local session state
      }
    }
    setAdminSession(null);
    setAdminState(null);
    setAdminLockReason(reason || 'Sesi pengelola telah dikunci.');
    refreshPublicState();
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4] p-6">
        <div className="bg-white border border-stone-200 rounded-xl p-6 max-w-md text-center space-y-3">
          <h1 className="font-display text-xl font-semibold text-stone-900">Tidak Dapat Memuat Data</h1>
          <p className="text-sm text-stone-600">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen bg-[#FAF8F4]">
        <div className="h-16 border-b border-stone-200 bg-[#FAF8F4]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6 animate-pulse">
          <div className="h-10 w-2/3 bg-stone-200 rounded" />
          <div className="h-64 bg-stone-200 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C1917]">
      <Header
        activeArea={activeArea}
        activePublicSection={activePublicSection}
        currentRole={currentRole}
        onNavigatePublic={handleNavigatePublic}
        onOpenPortalModal={() => setPortalModalOpen(true)}
      />

      <div className="flex-1">
        {activeArea === 'publik' && (
          <PublicViews
            state={state}
            section={activePublicSection}
            selectedGampongSlug={selectedGampongSlug}
            selectedProgramSlug={selectedProgramSlug}
            onStateUpdated={setState}
            onNavigateSection={handleNavigatePublic}
            onSelectGampongSlug={handleSelectGampongSlug}
            onSelectProgramSlug={handleSelectProgramSlug}
            onOpenPortalModal={() => setPortalModalOpen(true)}
            onQuickAccess={(area, role, gId) => handleSelectAccess(area, role, gId)}
          />
        )}

        {activeArea === 'warga' && (
          <WargaPortal state={state} onStateUpdated={setState} />
        )}

        {activeArea === 'gampong' && (
          <GampongPortal
            state={state}
            gampongId={selectedGampongId}
            role={currentRole}
            onStateUpdated={setState}
            onSwitchGampong={(id) => setSelectedGampongId(id)}
            onViewPublicGampong={(slug) => handleSelectGampongSlug(slug)}
          />
        )}

        {activeArea === 'pengelola' && (
          adminSession && adminState ? (
            <AdminPanel
              state={adminState}
              session={adminSession}
              onStateUpdated={(nextAdminState) => {
                setAdminState(nextAdminState);
                refreshPublicState();
              }}
              onLockSession={handleLockAdminSession}
            />
          ) : (
            <div className="space-y-4">
              {adminLockReason && (
                <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8">
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-amber-800 shrink-0" />
                    <span>{adminLockReason}</span>
                  </div>
                </div>
              )}
              <AdminAuthGate
                initialRole={pendingAdminRole}
                onAuthenticated={(session, nextAdminState) => {
                  setAdminSession(session);
                  setAdminState(nextAdminState);
                  setCurrentRole(session.role);
                  setAdminLockReason(null);
                }}
                onCancelPublic={() => handleNavigatePublic('beranda')}
              />
            </div>
          )
        )}
      </div>

      <footer className="border-t border-stone-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <div>
            <span className="font-semibold text-stone-900">Yayasan Pemuda Santri</span>
            <span className="mx-2">·</span>
            <span>{state.ownerDecisions.wilayahLayanan}</span>
            <span className="mx-2">·</span>
            <span className="font-mono">{state.ownerDecisions.namaResmiDomain}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigatePublic('program')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Program
            </button>
            <button
              type="button"
              onClick={() => handleNavigatePublic('gampong')}
              className="hover:text-stone-900 cursor-pointer"
            >
              Direktori Gampong
            </button>
            <button
              type="button"
              onClick={() => setPortalModalOpen(true)}
              className="font-semibold text-[#14532D] hover:underline cursor-pointer"
            >
              Masuk Portal
            </button>
          </div>
        </div>
      </footer>

      <PortalSwitchModal
        isOpen={portalModalOpen}
        onClose={() => setPortalModalOpen(false)}
        gampongs={state.gampongs}
        activeArea={activeArea}
        currentRole={currentRole}
        selectedGampongId={selectedGampongId}
        onSelectAccess={handleSelectAccess}
      />
    </div>
  );
}
