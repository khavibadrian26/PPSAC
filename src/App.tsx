import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Header, type PublicSection } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { PublicViews } from './components/PublicViews.tsx';
import { LoginPage } from './components/LoginPage.tsx';
import { ContactForm } from './components/ContactForm.tsx';
import { PROGRAM_CATALOG } from './data/seedData.ts';
import type { AdminSession, PlatformState, PortalRole, PortalSession, WargaService } from './types.ts';
import { isAdminRole, isGampongRole } from './types.ts';

const WargaPortal = lazy(() => import('./components/WargaPortal.tsx').then(({ WargaPortal }) => ({ default: WargaPortal })));
const GampongPortal = lazy(() => import('./components/GampongPortal.tsx').then(({ GampongPortal }) => ({ default: GampongPortal })));
const AdminPanel = lazy(() => import('./components/AdminPanel.tsx').then(({ AdminPanel }) => ({ default: AdminPanel })));

type SiteArea = 'masuk' | 'publik' | 'warga' | 'hubungi' | 'gampong' | 'pengelola' | 'mitra';
interface Route {
  area: SiteArea;
  section: PublicSection;
  programSlug: string | null;
  gampongSlug: string | null;
}
interface AuthState {
  session: PortalSession | null;
  demo: boolean;
}

function parseRoute(pathname: string): Route {
  const base: Route = { area: 'publik', section: 'beranda', programSlug: null, gampongSlug: null };
  switch (pathname) {
    case '/masuk': return { ...base, area: 'masuk' };
    case '/layanan-warga': return { ...base, area: 'warga' };
    case '/hubungi': return { ...base, area: 'hubungi' };
    case '/dashboard/gampong': return { ...base, area: 'gampong' };
    case '/dashboard/admin': return { ...base, area: 'pengelola' };
    case '/dashboard/mitra-hukum': return { ...base, area: 'mitra' };
    case '/program': return { ...base, section: 'program' };
    case '/gampong': return { ...base, section: 'gampong' };
    case '/berita': return { ...base, section: 'berita' };
    case '/kalender': return { ...base, section: 'kalender' };
  }
  const [, section, slug] = pathname.split('/');
  if (section === 'program' && PROGRAM_CATALOG.some((program) => program.slug === slug)) {
    return { ...base, section: 'program', programSlug: slug };
  }
  if (section === 'gampong' && slug) return { ...base, section: 'gampong', gampongSlug: slug };
  return base;
}

function dashboard(role: PortalRole): string {
  if (isGampongRole(role)) return '/dashboard/gampong';
  if (role === 'mitra_advokat') return '/dashboard/mitra-hukum';
  return '/dashboard/admin';
}

function currentLocation() {
  return window.location.pathname + window.location.search;
}

export default function App() {
  const [location, setLocation] = useState(currentLocation);
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [state, setState] = useState<PlatformState | null>(null);
  const [adminState, setAdminState] = useState<PlatformState | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const session = auth?.session ?? null;
  const url = new URL(location, window.location.origin);
  const route = parseRoute(url.pathname);
  const isDashboard = route.area === 'gampong' || route.area === 'pengelola' || route.area === 'mitra';
  const isAdminDashboard = route.area === 'pengelola' || route.area === 'mitra';
  const assignedDashboard = session ? dashboard(session.role) : null;
  let redirect: string | null = null;
  if (auth) {
    if (!session && isDashboard) redirect = '/masuk';
    if (session && isDashboard && url.pathname !== assignedDashboard) redirect = assignedDashboard;
    if (session && route.area === 'masuk') redirect = assignedDashboard;
  }

  const navigate = useCallback((destination: string, replace = false) => {
    if (destination === currentLocation()) return;
    if (replace) window.history.replaceState({}, '', destination);
    else window.history.pushState({}, '', destination);
    setLocation(currentLocation());
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    function onPopState() { setLocation(currentLocation()); }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (redirect) navigate(redirect, true);
  }, [redirect, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data: AuthState) => setAuth(data))
      .catch(() => {
        if (!controller.signal.aborted) setError('Gagal memeriksa sesi. Silakan muat ulang.');
      });
    return () => controller.abort();
  }, []);

  const clearSession = useCallback(() => {
    setAuth((previous) => previous && { ...previous, session: null });
    setState(null);
    setAdminState(null);
  }, []);

  const refreshPublicState = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch('/api/state', { signal });
      if (res.status === 401) {
        if (!signal?.aborted) clearSession();
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json() as PlatformState;
      if (!signal?.aborted) setState(data);
    } catch {
      if (!signal?.aborted) setError('Gagal memuat data platform. Silakan muat ulang.');
    }
  }, [clearSession]);

  useEffect(() => {
    if (!auth) return;
    const controller = new AbortController();
    void refreshPublicState(controller.signal);
    return () => controller.abort();
  }, [auth, session, refreshPublicState]);

  useEffect(() => {
    if (!session || !isAdminRole(session.role) || !isAdminDashboard || redirect) return;
    const controller = new AbortController();
    fetch('/api/admin/state', { signal: controller.signal })
      .then((res) => {
        if (res.status === 401) {
          if (!controller.signal.aborted) clearSession();
          return null;
        }
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data: { state: PlatformState } | null) => {
        if (data && !controller.signal.aborted) setAdminState(data.state);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Gagal memuat data dasbor. Silakan muat ulang.');
      });
    return () => controller.abort();
  }, [session, isAdminDashboard, redirect, clearSession]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      clearSession();
      setNotice('Sesi berakhir. Silakan masuk kembali.');
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session, clearSession]);

  const signOut = useCallback(async (message = '') => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) throw new Error();
      clearSession();
      setNotice(message);
      navigate('/masuk', true);
    } catch {
      setNotice('Tidak dapat keluar. Periksa koneksi dan coba lagi.');
    }
  }, [clearSession, navigate]);

  function signIn(next: PortalSession) {
    setAuth((previous) => previous && { ...previous, session: next });
    setNotice('');
    setError('');
    setState(null);
    setAdminState(null);
    navigate(dashboard(next.role), true);
  }

  function openDashboard() {
    navigate(session ? dashboard(session.role) : '/masuk');
  }

  function register(service?: WargaService) {
    navigate(service ? `/layanan-warga?layanan=${service}` : '/layanan-warga');
  }

  function showGampong(slug: string | null) {
    navigate(slug ? `/gampong/${slug}` : '/gampong');
  }

  if (route.area === 'masuk' && auth && !redirect) {
    return <LoginPage onAuthenticated={signIn} notice={notice} onBack={() => navigate('/')} />;
  }

  if (error) {
    return (
      <main className="min-h-screen grid place-items-center bg-[#FAF8F4] p-6">
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-6 text-center">
          <h1 className="type-modal-title">Tidak Dapat Memuat Data</h1>
          <p role="alert" className="text-sm text-stone-600">{error}</p>
          <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-[#14532D] px-4 py-2 text-sm text-white">Muat Ulang</button>
        </div>
      </main>
    );
  }

  const loading = <p role="status" className="mx-auto max-w-7xl p-6 text-sm text-stone-600">Memuat…</p>;
  if (!auth || !state || redirect || route.area === 'masuk') return loading;

  const adminSession: AdminSession | null = session && isAdminRole(session.role) ? { ...session, role: session.role } : null;
  const accountGampong = session && state.gampongs.find((gampong) => gampong.id === session.gampongId);
  const contactProgram = route.area === 'hubungi' && PROGRAM_CATALOG.find((program) => program.slug === url.searchParams.get('program'));
  const navigatePublic = (section: PublicSection) => navigate(section === 'beranda' ? '/' : `/${section}`);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C1917]">
      <Header
        activeArea={route.area === 'hubungi' ? 'publik' : route.area}
        activePublicSection={route.section}
        signedIn={Boolean(session)}
        wilayahLabel={state.ownerDecisions.wilayahLayanan === 'Aceh Barat (322 Gampong)' ? 'Aceh Barat' : state.ownerDecisions.wilayahLayanan}
        onNavigatePublic={navigatePublic}
        onQuickAccessWarga={() => register()}
        onOpenDashboard={openDashboard}
        onSignOut={() => void signOut()}
      />
      {auth.demo && (
        <p className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-sm text-amber-950">
          Mode uji coba. Gunakan identitas fiktif. Pembayaran, tiket WhatsApp, dan penyusunan draf berjalan sebagai simulasi.
        </p>
      )}
      {notice && <p role="status" className="mx-auto max-w-7xl px-4 py-2 text-sm text-stone-700">{notice}</p>}

      <div className="flex-1">
        <Suspense fallback={loading}>
          {route.area === 'publik' && (
            <PublicViews
              state={state}
              section={route.section}
              selectedGampongSlug={route.gampongSlug}
              selectedProgramSlug={route.programSlug}
              onStateUpdated={setState}
              onNavigateSection={navigatePublic}
              onSelectGampongSlug={showGampong}
              onSelectProgramSlug={(slug) => navigate(slug ? `/program/${slug}` : '/program')}
              onRegister={register}
            />
          )}
          {route.area === 'warga' && (
            <WargaPortal key={url.search} initialService={url.searchParams.get('layanan')} state={state} onStateUpdated={setState} />
          )}
          {route.area === 'hubungi' && (
            <main className="mx-auto w-full max-w-lg space-y-4 p-5 sm:py-10">
              <h1 className="type-page-title text-stone-900">Hubungi Sekretariat</h1>
              {contactProgram && <p className="text-sm text-stone-600">{contactProgram.nama}</p>}
              <ContactForm key={url.search} program={contactProgram ? contactProgram.slug : undefined} />
            </main>
          )}
          {route.area === 'gampong' && session && isGampongRole(session.role) && (
            accountGampong ? (
              <GampongPortal
                key={session.username}
                state={state}
                gampong={accountGampong}
                role={session.role}
                onStateUpdated={setState}
                onViewPublicGampong={showGampong}
              />
            ) : <p role="alert" className="p-6 text-sm text-stone-700">Gampong untuk akun ini tidak ditemukan.</p>
          )}
          {isAdminDashboard && adminSession && (
            adminState ? (
              <AdminPanel
                key={adminSession.username}
                state={adminState}
                session={adminSession}
                onStateUpdated={(nextState) => {
                  setAdminState(nextState);
                  void refreshPublicState();
                }}
                onLockSession={signOut}
              />
            ) : loading
          )}
        </Suspense>
      </div>

      <Footer
        wilayahLayanan={state.ownerDecisions.wilayahLayanan}
        namaResmiDomain={state.ownerDecisions.namaResmiDomain}
        onNavigatePublic={navigatePublic}
        onQuickAccess={() => register()}
      />
    </div>
  );
}
