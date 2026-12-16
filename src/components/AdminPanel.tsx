import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  History,
  KeyRound,
  Landmark,
  Lock,
  Newspaper,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserCog,
} from 'lucide-react';
import type {
  AdminSession,
  CalendarCategory,
  PlatformState,
} from '../types.ts';
import { formatRupiah, formatTanggalId, isPastDeadline } from '../utils/formatters.ts';

interface AdminPanelProps {
  state: PlatformState;
  session: AdminSession;
  onStateUpdated: (next: PlatformState) => void;
  onLockSession: (reason?: string) => void;
}

type AdminTab =
  | 'antrean'
  | 'verifikasi'
  | 'kasus_hukum'
  | 'berita'
  | 'sunat_beasiswa'
  | 'kalender_induk'
  | 'keuangan'
  | 'sponsor'
  | 'riwayat'
  | 'keputusan'
  | 'keamanan';

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

const IDLE_LOCK_MS = 10 * 60 * 1000;

export function AdminPanel({
  state,
  session,
  onStateUpdated,
  onLockSession,
}: AdminPanelProps) {
  const isAdminInduk = session.role === 'admin_induk';
  const isAdvokat = session.role === 'mitra_advokat';
  const isAdminProgram = session.role === 'admin_program';

  const [tab, setTab] = useState<AdminTab>(isAdvokat ? 'kasus_hukum' : 'antrean');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // Session & idle countdown
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastActivityMs, setLastActivityMs] = useState(() => Date.now());

  // Mitra Advokat response drafts
  const [advResponseMap, setAdvResponseMap] = useState<Record<string, string>>({});

  // Transfer access state
  const [transferGampongId, setTransferGampongId] = useState(state.gampongs[0]?.id || 'gmp-1');
  const [newKeuchik, setNewKeuchik] = useState('');
  const [newOperator, setNewOperator] = useState('');
  const [newSk, setNewSk] = useState('');

  // New Sunat Wave
  const [waveName, setWaveName] = useState('');
  const [waveDate, setWaveDate] = useState('2027-02-07');
  const [waveLoc, setWaveLoc] = useState('Balai Kemaslahatan Kecamatan');
  const [waveMin, setWaveMin] = useState('10');

  // New Scholarship
  const [bswName, setBswName] = useState('');
  const [bswOrg, setBswOrg] = useState('');
  const [bswJenjang, setBswJenjang] = useState<'Santri Dayah' | 'SMA/MA' | 'Mahasiswa S1' | 'Tahfidz'>('Santri Dayah');
  const [bswUrl, setBswUrl] = useState('https://');
  const [bswSource, setBswSource] = useState('');
  const [bswDeadline, setBswDeadline] = useState('2027-03-01');

  // Kalender Induk
  const [indukDate, setIndukDate] = useState('2027-02-18');
  const [indukTitle, setIndukTitle] = useState('');
  const [indukCat, setIndukCat] = useState<CalendarCategory>('Hari Besar');

  // Keuangan filter
  const [financeFilter, setFinanceFilter] = useState<string>('Semua');

  useEffect(() => {
    setTab(isAdvokat ? 'kasus_hukum' : 'antrean');
  }, [session.role, isAdvokat]);

  // Idle auto-lock & expiry monitor
  useEffect(() => {
    const bump = () => setLastActivityMs(Date.now());
    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, bump));
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= session.expiresAt) {
        onLockSession('Masa berlaku sesi pengelola berakhir. Silakan autentikasi ulang.');
        return;
      }
      if (current - lastActivityMs >= IDLE_LOCK_MS) {
        onLockSession('Sesi dikunci otomatis karena tidak ada aktivitas selama 10 menit.');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session.expiresAt, lastActivityMs, onLockSession]);

  const adminFetch = useCallback(
    async (url: string, init?: RequestInit): Promise<Response | null> => {
      const headers = new Headers(init?.headers || {});
      headers.set('Authorization', `Bearer ${session.token}`);
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        onLockSession('Sesi pengelola tidak valid atau sudah kedaluwarsa di server.');
        return null;
      }
      return res;
    },
    [session.token, onLockSession]
  );

  // Queue counts (Section 4.C)
  const emergencyOrEscalatedCases = state.legalCases.filter(
    (c) => (c.tingkat === 'Darurat' || c.status === 'Dieskalasi') && c.status !== 'Selesai'
  );
  const pendingTransactions = state.transactions.filter(
    (t) => t.status === 'menunggu' || t.status === 'gagal'
  );
  const pendingNews = state.news.filter((n) => n.status === 'Menunggu Pemeriksaan');
  const wavesBelowQuota = state.sunatWaves.filter((w) => {
    const cnt = state.sunatRegistrations.filter((r) => r.gelombangId === w.id).length;
    return cnt < w.kuotaMinimal;
  });
  const gampongsNeedingAttention = state.gampongs.filter(
    (g) => g.statusVerifikasi === 'Menunggu SK' || g.siagaHukumSub === 'Masa tenggang'
  );

  const allMenuItems: {
    id: AdminTab;
    label: string;
    icon: typeof Activity;
    roles: AdminSession['role'][];
  }[] = [
    { id: 'antrean', label: 'Antrean Dasbor', icon: ShieldAlert, roles: ['admin_induk', 'admin_program'] },
    { id: 'verifikasi', label: 'Verifikasi SK & Akses', icon: UserCog, roles: ['admin_induk', 'admin_program'] },
    {
      id: 'kasus_hukum',
      label: isAdvokat ? 'Tugas Advokat' : 'Kasus Hukum',
      icon: Scale,
      roles: ['admin_induk', 'admin_program', 'mitra_advokat'],
    },
    { id: 'berita', label: 'Moderasi Berita', icon: Newspaper, roles: ['admin_induk', 'admin_program'] },
    { id: 'sunat_beasiswa', label: 'Sunat & Beasiswa', icon: Stethoscope, roles: ['admin_induk', 'admin_program'] },
    { id: 'kalender_induk', label: 'Kalender Induk', icon: Calendar, roles: ['admin_induk', 'admin_program'] },
    { id: 'keuangan', label: 'Keuangan Pusat', icon: Landmark, roles: ['admin_induk', 'admin_program'] },
    { id: 'sponsor', label: 'Laporan Sponsor', icon: Award, roles: ['admin_induk', 'admin_program'] },
    {
      id: 'riwayat',
      label: 'Riwayat Aktivitas',
      icon: History,
      roles: ['admin_induk', 'admin_program', 'mitra_advokat'],
    },
    { id: 'keputusan', label: 'Tahapan & Keputusan', icon: BookOpenCheck, roles: ['admin_induk'] },
    {
      id: 'keamanan',
      label: 'Keamanan & Audit',
      icon: ShieldCheck,
      roles: ['admin_induk', 'admin_program', 'mitra_advokat'],
    },
  ];

  const menuItems = allMenuItems.filter((item) => item.roles.includes(session.role));

  async function executeVerifyGampong(id: string, statusVerifikasi: 'Terverifikasi' | 'Dicabut') {
    setBusy(true);
    try {
      const res = await adminFetch(`/api/gampong/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ statusVerifikasi }),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNotice({ type: 'ok', text: `Status verifikasi diperbarui menjadi ${statusVerifikasi}.` });
      } else {
        setNotice({ type: 'err', text: data.error || 'Gagal memperbarui status SK.' });
      }
    } finally {
      setBusy(false);
    }
  }

  function requestVerifyGampong(gampongNama: string, id: string, statusVerifikasi: 'Terverifikasi' | 'Dicabut') {
    if (statusVerifikasi === 'Dicabut') {
      setConfirmDialog({
        title: `Cabut Akses ${gampongNama}?`,
        description:
          'Pencabutan SK menghentikan hak pengajuan layanan gampong dan dicatat permanen ke Riwayat Aktivitas.',
        confirmLabel: 'Ya, Cabut Akses Gampong',
        danger: true,
        onConfirm: async () => {
          await executeVerifyGampong(id, 'Dicabut');
        },
      });
      return;
    }
    executeVerifyGampong(id, statusVerifikasi);
  }

  async function executeTransferAccess() {
    setBusy(true);
    try {
      const res = await adminFetch(`/api/gampong/${transferGampongId}/transfer-access`, {
        method: 'POST',
        body: JSON.stringify({
          keuchikNama: newKeuchik || undefined,
          operatorNama: newOperator || undefined,
          skNomor: newSk || undefined,
          catatan: 'Pengalihan akses pergantian perangkat.',
        }),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNewKeuchik('');
        setNewOperator('');
        setNewSk('');
        setNotice({ type: 'ok', text: 'Akses gampong dialihkan dan tercatat di Riwayat Aktivitas.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Gagal mengalihkan akses gampong.' });
      }
    } finally {
      setBusy(false);
    }
  }

  function handleTransferAccessSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetGampong = state.gampongs.find((g) => g.id === transferGampongId);
    setConfirmDialog({
      title: `Konfirmasi Pengalihan Akses ${targetGampong?.nama || ''}`,
      description: `Akses akun akan dipindahkan${newKeuchik ? ` ke Keuchik ${newKeuchik}` : ''}${newOperator ? ` / Operator ${newOperator}` : ''}. Tindakan ini terekam di jejak audit server.`,
      confirmLabel: 'Konfirmasi & Alihkan Akses',
      onConfirm: executeTransferAccess,
    });
  }

  async function handleCaseAction(caseId: string, action: 'respond' | 'escalate' | 'resolve') {
    setBusy(true);
    try {
      const res = await adminFetch(`/api/legal-cases/${caseId}/action`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          catatan: advResponseMap[caseId],
        }),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setAdvResponseMap((prev) => ({ ...prev, [caseId]: '' }));
        setNotice({
          type: 'ok',
          text:
            action === 'escalate'
              ? 'Kasus dieskalasi ke advokat berikutnya dan Admin Induk diberi notifikasi.'
              : 'Pembaruan kasus hukum disimpan.',
        });
      } else {
        setNotice({ type: 'err', text: data.error || 'Aksi kasus hukum ditolak server.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function moderateNews(id: string, body: { status?: string; sorotan?: boolean }) {
    setBusy(true);
    try {
      const res = await adminFetch(`/api/news/${id}/moderate`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNotice({ type: 'ok', text: 'Status moderasi berita diperbarui.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Moderasi berita gagal.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateWave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminFetch('/api/sunat/waves', {
        method: 'POST',
        body: JSON.stringify({
          nama: waveName,
          tanggal: waveDate,
          lokasi: waveLoc,
          kuotaMinimal: Number(waveMin),
          kuotaMaksimal: Number(waveMin) + 10,
          sponsorId: state.sponsors[0]?.id,
        }),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setWaveName('');
        setNotice({ type: 'ok', text: 'Gelombang sunat & cek kesehatan baru dibuka.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Gagal membuka gelombang baru.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateScholarship(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminFetch('/api/beasiswa', {
        method: 'POST',
        body: JSON.stringify({
          nama: bswName,
          penyelenggara: bswOrg,
          jenjang: bswJenjang,
          tautanResmi: bswUrl,
          sumberResmi: bswSource,
          tenggat: bswDeadline,
          deskripsi: 'Info beasiswa resmi terkurasi oleh pengelola program pendidikan Yayasan Pemuda Santri.',
        }),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setBswName('');
        setBswOrg('');
        setBswSource('');
        setNotice({ type: 'ok', text: 'Info beasiswa baru ditambahkan dengan tautan resmi tervalidasi.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Gagal menerbitkan info beasiswa.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAddIndukEvent(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminFetch('/api/calendar', {
        method: 'POST',
        body: JSON.stringify({
          tanggal: indukDate,
          judul: indukTitle,
          kategori: indukCat,
          lokasi: 'Kabupaten Aceh Barat',
          catatan: 'Ditetapkan oleh Admin Kalender Induk.',
        }),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setIndukTitle('');
        setNotice({ type: 'ok', text: 'Agenda kalender induk ditambahkan.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Gagal menambah agenda kalender induk.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function updateOwnerDecision(patch: Partial<PlatformState['ownerDecisions']>) {
    setBusy(true);
    try {
      const res = await adminFetch('/api/owner-decisions', {
        method: 'POST',
        body: JSON.stringify(patch),
      });
      if (!res) return;
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNotice({ type: 'ok', text: 'Keputusan konfigurasi yayasan diperbarui.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Gagal memperbarui keputusan platform.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function executeExportCsv() {
    setBusy(true);
    try {
      const res = await adminFetch('/api/finance/export-csv');
      if (!res) return;
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ type: 'err', text: data.error || 'Gagal mengekspor Buku Kas Pusat.' });
        return;
      }
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `buku-kas-yayasan-pemuda-santri-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Refresh state to surface new export audit log
      const refresh = await adminFetch('/api/admin/state');
      if (refresh && refresh.ok) {
        const payload = await refresh.json();
        if (payload.state) onStateUpdated(payload.state);
      }
      setNotice({ type: 'ok', text: 'Buku Kas Pusat berhasil diekspor (terlindungi dari injeksi formula Excel).' });
    } finally {
      setBusy(false);
    }
  }

  function requestExportCsv() {
    setConfirmDialog({
      title: 'Ekspor Buku Kas Pusat ke CSV?',
      description:
        'File ekspor berisi rincian seluruh transaksi keuangan yayasan. Tindakan pengunduhan ini dicatat ke log audit keamanan.',
      confirmLabel: 'Unduh CSV Aman',
      onConfirm: executeExportCsv,
    });
  }

  const activeAdv = state.advokats.find((a) => a.id === session.advokatId);
  const roleTitle = isAdminInduk
    ? 'Admin Induk (Owner / Pengurus Inti)'
    : isAdvokat
      ? `Mitra Advokat · ${activeAdv?.nama || 'Terbatas'}`
      : 'Admin Per Program';

  const remainingMs = Math.max(0, session.expiresAt - nowMs);
  const remMin = Math.floor(remainingMs / 60000);
  const remSec = Math.floor((remainingMs % 60000) / 1000);

  const visibleTransactions = state.transactions.filter(
    (t) => financeFilter === 'Semua' || t.kodeProgram === financeFilter
  );

  const securityLogs = state.auditLogs.filter(
    (l) =>
      l.peranAktor === 'Sistem Keamanan' ||
      l.peranAktor === 'Sistem RBAC' ||
      l.aksi.includes('Akses') ||
      l.aksi.includes('Ekspor')
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Security Session Strip */}
      <div className="bg-white border border-stone-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-stone-700">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Sesi Pengelola Terverifikasi
          </span>
          <span className="text-stone-300">·</span>
          <span className="font-medium text-stone-900">{roleTitle}</span>
          <span className="text-stone-300">·</span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-stone-600">
            <Clock className="w-3.5 h-3.5" />
            Sisa sesi {remMin}:{String(remSec).padStart(2, '0')}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onLockSession('Sesi pengelola dikunci secara manual.')}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 bg-red-50/70 hover:bg-red-100 rounded-lg cursor-pointer shrink-0"
        >
          <Lock className="w-3.5 h-3.5" />
          Kunci Sesi
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-stone-200 rounded-xl p-4 space-y-4">
          <div className="pb-3 border-b border-stone-200">
            <div className="text-[11px] uppercase tracking-wider text-stone-500">Panel Pengelola</div>
            <div className="font-semibold text-sm text-stone-900 mt-1">{roleTitle}</div>
          </div>

          <nav className="space-y-1">
            {menuItems.map((m) => {
              const Icon = m.icon;
              const active = tab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setTab(m.id);
                    setNotice(null);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    active ? 'bg-[#14532D] text-white' : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-6">
          {notice && (
            <div
              className={`p-4 rounded-xl text-xs border flex items-start gap-2.5 ${
                notice.type === 'err'
                  ? 'bg-red-50 border-red-200 text-red-950'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-950'
              }`}
            >
              {notice.type === 'err' ? (
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* 1. ANTREAN DASBOR PENGELOLA */}
          {tab === 'antrean' && !isAdvokat && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  Antrean Dasbor Pengelola
                </h1>
                <p className="text-xs text-stone-600 mt-1">
                  Lima antrean prioritas yang memerlukan perhatian pengelola yayasan hari ini.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-2">
                  <div className="text-xs font-medium text-stone-500">1. Kasus Darurat & Lewat Batas</div>
                  <div className="font-mono text-2xl font-semibold text-red-700">
                    {emergencyOrEscalatedCases.length} kasus
                  </div>
                  <div className="text-xs text-stone-600">
                    {emergencyOrEscalatedCases.map((c) => c.nomorKasus).join(', ') || 'Tidak ada antrean darurat'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('kasus_hukum')}
                    className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                  >
                    Buka Antrean Kasus →
                  </button>
                </div>

                <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-2">
                  <div className="text-xs font-medium text-stone-500">2. Pembayaran Gagal / Menggantung</div>
                  <div className="font-mono text-2xl font-semibold text-amber-700">
                    {isAdminInduk ? `${pendingTransactions.length} transaksi` : 'Terkunci (Admin Induk)'}
                  </div>
                  <div className="text-xs text-stone-600">
                    {isAdminInduk
                      ? pendingTransactions.map((t) => t.pembayar).join(', ') || 'Semua transaksi lancar'
                      : 'Detail keuangan hanya terbuka untuk Admin Induk.'}
                  </div>
                  {isAdminInduk && (
                    <button
                      type="button"
                      onClick={() => setTab('keuangan')}
                      className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                    >
                      Periksa Buku Kas →
                    </button>
                  )}
                </div>

                <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-2">
                  <div className="text-xs font-medium text-stone-500">3. Berita Menunggu Diperiksa</div>
                  <div className="font-mono text-2xl font-semibold text-stone-900">
                    {pendingNews.length} berita
                  </div>
                  <div className="text-xs text-stone-600">
                    {pendingNews.map((n) => n.gampongNama).join(', ') || 'Tidak ada berita menunggu'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('berita')}
                    className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                  >
                    Moderasi Berita →
                  </button>
                </div>

                <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-2">
                  <div className="text-xs font-medium text-stone-500">4. Gelombang Sunat Belum Capai Kuota</div>
                  <div className="font-mono text-2xl font-semibold text-stone-900">
                    {wavesBelowQuota.length} gelombang
                  </div>
                  <div className="text-xs text-stone-600">
                    {wavesBelowQuota.map((w) => w.nama).join(', ') || 'Semua gelombang memenuhi kuota'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('sunat_beasiswa')}
                    className="text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
                  >
                    Kelola Gelombang →
                  </button>
                </div>

                <div className="md:col-span-2 bg-white border border-stone-200 rounded-xl p-5 space-y-2">
                  <div className="text-xs font-medium text-stone-500">
                    5. Gampong Langganan Hampir Habis / Menunggu Verifikasi SK
                  </div>
                  <div className="divide-y divide-stone-100 text-xs pt-1">
                    {gampongsNeedingAttention.map((g) => (
                      <div key={g.id} className="py-2 flex justify-between items-center">
                        <span className="font-medium text-stone-900">{g.nama}</span>
                        <span className="text-stone-600">
                          SK: {g.statusVerifikasi} · Siaga Hukum: {g.siagaHukumSub}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. VERIFIKASI SK & PENGALIHAN AKSES */}
          {tab === 'verifikasi' && (
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Verifikasi Gampong & SK Keuchik
                </h2>
                {!isAdminInduk && (
                  <div className="p-3 rounded-lg bg-[#FAF8F4] border border-stone-200 text-xs text-stone-700">
                    Anda masuk sebagai {roleTitle}. Pengesahan, pencabutan SK, dan pengalihan akses dikunci khusus untuk Admin Induk di server.
                  </div>
                )}
                <div className="divide-y divide-stone-100">
                  {state.gampongs.map((g) => (
                    <div key={g.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-sm text-stone-900">{g.nama}</div>
                        <div className="text-stone-600">
                          Keuchik: {g.keuchikNama} · Operator: {g.operatorNama} · {g.skNomor}
                        </div>
                        <div className="font-mono text-[#14532D] mt-0.5">Status: {g.statusVerifikasi}</div>
                      </div>
                      {isAdminInduk && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => requestVerifyGampong(g.nama, g.id, 'Terverifikasi')}
                            className="px-3 py-1.5 font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                          >
                            Verifikasi SK
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => requestVerifyGampong(g.nama, g.id, 'Dicabut')}
                            className="px-3 py-1.5 font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                          >
                            Cabut Akses
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {isAdminInduk && (
                <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-display text-xl font-semibold text-stone-900">
                    Pengalihan Akses Pergantian Keuchik / Perangkat
                  </h3>
                  <form onSubmit={handleTransferAccessSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-stone-700 mb-1">Pilih Gampong</label>
                      <select
                        value={transferGampongId}
                        onChange={(e) => setTransferGampongId(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF8F4] border border-stone-300 rounded-lg"
                      >
                        {state.gampongs.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newKeuchik}
                      onChange={(e) => setNewKeuchik(e.target.value)}
                      placeholder="Nama Keuchik Baru (opsional)"
                      className="px-3 py-2 border border-stone-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newOperator}
                      onChange={(e) => setNewOperator(e.target.value)}
                      placeholder="Nama Operator Baru (opsional)"
                      className="px-3 py-2 border border-stone-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newSk}
                      onChange={(e) => setNewSk(e.target.value)}
                      placeholder="Nomor SK Pengangkatan Baru"
                      className="sm:col-span-2 px-3 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="sm:col-span-2 py-2.5 font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800 cursor-pointer"
                    >
                      Alihkan Akses & Catat di Riwayat Aktivitas
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* 3. KASUS HUKUM (KERAHASIAAN TERJAGA DI SERVER!) */}
          {tab === 'kasus_hukum' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    {isAdvokat ? `Tugas Mitra Advokat · ${activeAdv?.nama || ''}` : 'Pemantauan Kasus Hukum (Kerahasiaan Terjaga)'}
                  </h2>
                  <p className="text-xs text-stone-600 mt-1">
                    {isAdvokat
                      ? 'Server hanya mengirimkan kasus yang ditugaskan kepada identitas advokat Anda beserta rincian perkaranya.'
                      : 'Sesuai aturan kerahasiaan, server menyensor uraian dan catatan perkara untuk Admin Induk serta Admin Program.'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {state.legalCases.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#FAF8F4] border border-stone-200 text-xs text-stone-600">
                    Tidak ada kasus hukum aktif pada cakupan peran Anda saat ini.
                  </div>
                ) : (
                  state.legalCases.map((c) => (
                    <div key={c.id} className="p-4 border border-stone-200 rounded-xl space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-sm text-stone-900">
                          {c.nomorKasus} · {c.gampongNama}
                        </span>
                        <span className="font-semibold text-[#14532D]">
                          Tingkat: {c.tingkat} · Status: {c.status}
                        </span>
                      </div>
                      <div className="text-stone-600">
                        Kategori: {c.kategori} · Advokat: {c.advokatNama} · Eskalasi: {c.escalatedCount}x
                      </div>

                      {isAdvokat ? (
                        <div className="space-y-3 pt-2 border-t border-stone-100">
                          <div className="p-3 bg-[#FAF8F4] rounded-lg text-stone-800 leading-relaxed">
                            <span className="font-semibold block mb-1">Uraian Rahasia Gampong:</span>
                            {c.ringkasanRahasia}
                          </div>
                          {c.catatanAdvokat.length > 0 && (
                            <div className="space-y-1.5">
                              {c.catatanAdvokat.map((ct, i) => (
                                <div key={i} className="p-2.5 bg-stone-50 border border-stone-200 rounded-lg">
                                  <span className="font-semibold text-stone-900">{ct.penulis}</span>{' '}
                                  <span className="text-stone-500">({ct.waktu}):</span> {ct.isi}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={advResponseMap[c.id] || ''}
                              onChange={(e) =>
                                setAdvResponseMap((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                              placeholder="Tulis catatan hukum atau arahan dokumen..."
                              className="flex-1 px-3 py-2 border border-stone-300 rounded-lg"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCaseAction(c.id, 'respond')}
                              className="px-3.5 py-2 font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                            >
                              Kirim Tanggapan
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCaseAction(c.id, 'resolve')}
                              className="px-3.5 py-2 font-semibold text-stone-800 border border-stone-300 rounded-lg cursor-pointer"
                            >
                              Selesaikan
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                          <span className="inline-flex items-center gap-1.5 italic text-stone-500">
                            <Lock className="w-3.5 h-3.5" />
                            {c.ringkasanRahasia}
                          </span>
                          {isAdminInduk && c.status !== 'Selesai' && c.status !== 'Ditolak' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCaseAction(c.id, 'escalate')}
                              className="px-3 py-1.5 font-semibold text-amber-800 border border-amber-300 rounded-lg hover:bg-amber-50 cursor-pointer"
                            >
                              Eskalasi ke Advokat Berikutnya
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* 4. MODERASI BERITA */}
          {tab === 'berita' && !isAdvokat && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Moderasi Berita & Pilihan Sorotan
                </h2>
                <p className="text-xs text-stone-600 mt-1">
                  Gampong yang lolos pemeriksaan 5 kali otomatis mendapatkan status Terpercaya (terbit langsung).
                </p>
              </div>
              <div className="divide-y divide-stone-200">
                {state.news.map((n) => (
                  <div key={n.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="text-stone-500">
                        {n.gampongNama} · {n.jenis} · Status: <span className="font-semibold text-stone-900">{n.status}</span>
                      </div>
                      <div className="font-semibold text-sm text-stone-900">{n.judul}</div>
                      <div className="text-stone-600">{n.ringkasan}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {n.status !== 'Terbit' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => moderateNews(n.id, { status: 'Terbit' })}
                          className="px-3 py-1.5 font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                        >
                          Setujui & Terbitkan
                        </button>
                      )}
                      {n.status === 'Menunggu Pemeriksaan' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => moderateNews(n.id, { status: 'Ditolak' })}
                          className="px-3 py-1.5 font-semibold text-red-700 border border-red-200 rounded-lg cursor-pointer"
                        >
                          Tolak
                        </button>
                      )}
                      {n.status === 'Terbit' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => moderateNews(n.id, { sorotan: !n.sorotan })}
                          className={`px-3 py-1.5 font-semibold rounded-lg border cursor-pointer ${
                            n.sorotan
                              ? 'bg-stone-900 text-white border-stone-900'
                              : 'bg-white text-stone-700 border-stone-300'
                          }`}
                        >
                          {n.sorotan ? 'Sorotan Aktif' : 'Jadikan Sorotan'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. SUNAT & BEASISWA */}
          {tab === 'sunat_beasiswa' && !isAdvokat && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold text-stone-900">
                  Buka Gelombang Sunat & Cek Kesehatan
                </h2>
                <form onSubmit={handleCreateWave} className="space-y-3 text-xs">
                  <input
                    type="text"
                    required
                    value={waveName}
                    onChange={(e) => setWaveName(e.target.value)}
                    placeholder="Nama Gelombang (mis. Gelombang XIV Woyla)"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={waveDate}
                      onChange={(e) => setWaveDate(e.target.value)}
                      className="px-3 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      value={waveMin}
                      onChange={(e) => setWaveMin(e.target.value)}
                      placeholder="Kuota Minimal"
                      className="px-3 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={waveLoc}
                    onChange={(e) => setWaveLoc(e.target.value)}
                    placeholder="Lokasi pelaksanaan"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                  >
                    Buka Gelombang Baru
                  </button>
                </form>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-xl font-semibold text-stone-900">
                  Tambah Info Beasiswa (Sumber Resmi & Tenggat)
                </h2>
                <form onSubmit={handleCreateScholarship} className="space-y-3 text-xs">
                  <input
                    type="text"
                    required
                    value={bswName}
                    onChange={(e) => setBswName(e.target.value)}
                    placeholder="Nama Program Beasiswa"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={bswOrg}
                      onChange={(e) => setBswOrg(e.target.value)}
                      placeholder="Penyelenggara"
                      className="px-3 py-2 border border-stone-300 rounded-lg"
                    />
                    <select
                      value={bswJenjang}
                      onChange={(e) => setBswJenjang(e.target.value as typeof bswJenjang)}
                      className="px-3 py-2 border border-stone-300 rounded-lg"
                    >
                      <option value="Santri Dayah">Santri Dayah</option>
                      <option value="SMA/MA">SMA/MA</option>
                      <option value="Mahasiswa S1">Mahasiswa S1</option>
                      <option value="Tahfidz">Tahfidz</option>
                    </select>
                  </div>
                  <input
                    type="url"
                    required
                    value={bswUrl}
                    onChange={(e) => setBswUrl(e.target.value)}
                    placeholder="Tautan Resmi (https://...)"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={bswSource}
                      onChange={(e) => setBswSource(e.target.value)}
                      placeholder="Nomor / Sumber Resmi"
                      className="px-3 py-2 border border-stone-300 rounded-lg"
                    />
                    <input
                      type="date"
                      required
                      value={bswDeadline}
                      onChange={(e) => setBswDeadline(e.target.value)}
                      className="px-3 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                  >
                    Terbitkan Info Beasiswa
                  </button>
                </form>

                <div className="pt-2 border-t border-stone-100 text-xs text-stone-500">
                  Beasiswa lewat tenggat diarsipkan otomatis:{' '}
                  {state.scholarships.filter((s) => isPastDeadline(s.tenggat)).length} program.
                </div>
              </div>
            </div>
          )}

          {/* 6. KALENDER INDUK */}
          {tab === 'kalender_induk' && !isAdvokat && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                Pengaturan Kalender Induk (Hari Besar & Momen Sensitif)
              </h2>
              <form onSubmit={handleAddIndukEvent} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <input
                  type="date"
                  required
                  value={indukDate}
                  onChange={(e) => setIndukDate(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-lg font-mono"
                />
                <select
                  value={indukCat}
                  onChange={(e) => setIndukCat(e.target.value as CalendarCategory)}
                  className="px-3 py-2 border border-stone-300 rounded-lg"
                >
                  <option value="Hari Besar">Hari Besar</option>
                  <option value="Momen Sensitif">Momen Sensitif</option>
                  <option value="Agenda Yayasan">Agenda Yayasan</option>
                </select>
                <input
                  type="text"
                  required
                  value={indukTitle}
                  onChange={(e) => setIndukTitle(e.target.value)}
                  placeholder="Nama Hari Besar / Momen"
                  className="sm:col-span-2 px-3 py-2 border border-stone-300 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-4 py-2.5 font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
                >
                  Tambahkan ke Mesin Kalender Bersama
                </button>
              </form>
            </div>
          )}

          {/* 7. KEUANGAN & BUKU KAS PUSAT */}
          {tab === 'keuangan' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              {!isAdminInduk ? (
                <div className="py-6 text-center space-y-2">
                  <Lock className="w-8 h-8 text-stone-400 mx-auto" />
                  <h2 className="font-display text-xl font-semibold text-stone-900">
                    Akses Buku Kas Pusat Dibatasi
                  </h2>
                  <p className="text-xs text-stone-600 max-w-md mx-auto">
                    Sesuai aturan tata kelola, hanya Admin Induk / Pengurus Inti yang berwenang membuka rincian transaksi dan mengekspor laporan keuangan.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-stone-900">
                        Satu Buku Kas Pusat & Subsidi Sponsor
                      </h2>
                      <p className="text-xs text-stone-600 mt-1">
                        Seluruh transaksi QRIS/VA tercatat otomatis. Ekspor CSV dilengkapi pengaman anti-formula spreadsheet.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={requestExportCsv}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Ekspor ke Excel (CSV)
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {['Semua', 'SH-SUB', 'SNT-REG', 'HUM-SPN'].map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setFinanceFilter(code)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                          financeFilter === code
                            ? 'bg-stone-900 text-white border-stone-900'
                            : 'bg-white text-stone-700 border-stone-300'
                        }`}
                      >
                        {code === 'Semua' ? 'Semua Kode Program' : code}
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto border border-stone-200 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[#FAF8F4] border-b border-stone-200 text-stone-600">
                        <tr>
                          <th className="py-3 px-4">Tanggal</th>
                          <th className="py-3 px-4">Kode</th>
                          <th className="py-3 px-4">Program & Pembayar</th>
                          <th className="py-3 px-4 text-right">Nominal</th>
                          <th className="py-3 px-4 text-right">Subsidi Sponsor</th>
                          <th className="py-3 px-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {visibleTransactions.map((t) => (
                          <tr key={t.id}>
                            <td className="py-3 px-4 font-mono tabular-nums text-stone-600 whitespace-nowrap">
                              {formatTanggalId(t.tanggal)}
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-stone-800">{t.kodeProgram}</td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-stone-900">{t.programNama}</div>
                              <div className="text-stone-500">
                                {t.pembayar} · {t.metode}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-stone-900">
                              {formatRupiah(t.nominal)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-[#14532D]">
                              {t.subsidiSponsor > 0 ? formatRupiah(t.subsidiSponsor) : '-'}
                            </td>
                            <td className="py-3 px-4 font-semibold capitalize">{t.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 8. LAPORAN OTOMATIS SPONSOR */}
          {tab === 'sponsor' && !isAdvokat && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                Laporan Dampak Otomatis Siap Kirim ke Sponsor
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.sponsors.map((sp) => {
                  const totalSubsidi = state.transactions
                    .filter((t) => t.sponsorNama === sp.nama)
                    .reduce((acc, t) => acc + t.subsidiSponsor, 0);
                  return (
                    <div key={sp.id} className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[#14532D] text-white font-mono font-semibold flex items-center justify-center">
                          {sp.logoInisial}
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-stone-900">{sp.nama}</div>
                          <div className="text-stone-500">{sp.bidang}</div>
                        </div>
                      </div>
                      <div className="text-stone-700">Program didanai: {sp.programDidanai.join(', ')}</div>
                      <div className="p-3 bg-[#FAF8F4] rounded-lg font-mono text-stone-800 space-y-1">
                        <div>Total Komitmen: {formatRupiah(sp.totalKontribusi)}</div>
                        <div>
                          Subsidi Tercatat di Buku Kas:{' '}
                          {isAdminInduk ? formatRupiah(totalSubsidi) : 'Terverifikasi Admin Induk'}
                        </div>
                        <div>Dokumentasi: Siap dilampirkan (jumlah peserta & foto kegiatan)</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 9. RIWAYAT AKTIVITAS */}
          {tab === 'riwayat' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-stone-900">
                Riwayat Aktivitas & Jejak Audit Sistem
              </h2>
              <div className="divide-y divide-stone-100 text-xs">
                {state.auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-stone-900">{log.aksi}</span>
                      <span className="text-stone-500"> · Target: {log.target}</span>
                      <div className="text-stone-600 mt-0.5">{log.detail}</div>
                    </div>
                    <div className="text-right font-mono text-[11px] text-stone-500 shrink-0">
                      <div>{log.waktu}</div>
                      <div>{log.aktor} ({log.peranAktor})</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. TAHAPAN BANGUN & KEPUTUSAN OWNER */}
          {tab === 'keputusan' && isAdminInduk && (
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-stone-900">
                  Tahapan Pembangunan Platform
                </h2>
                <div className="divide-y divide-stone-200 text-xs">
                  <div className="py-3">
                    <span className="font-semibold text-[#14532D]">Tahap 1 · Fondasi:</span> Situs yayasan, data gampong, akun gampong & admin induk, halaman gampong, berita, kalender bersama.
                  </div>
                  <div className="py-3">
                    <span className="font-semibold text-[#14532D]">Tahap 2 · Layanan Utama:</span> Siaga Hukum dengan pemilahan otomatis & langganan, sunat dengan kuota & pembayaran, beasiswa.
                  </div>
                  <div className="py-3">
                    <span className="font-semibold text-[#14532D]">Tahap 3 · Pengembangan:</span> Penyusunan program & rekomendasi, program humanis, BUMG, laporan sponsor, dasbor dampak.
                  </div>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 text-xs">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-[#14532D]" />
                  <h2 className="font-display text-xl font-semibold text-stone-900">
                    Konfigurasi Keputusan Owner Yayasan
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 border border-stone-200 rounded-xl space-y-2">
                    <div className="font-semibold text-stone-900">1. Wilayah Layanan</div>
                    <select
                      value={state.ownerDecisions.wilayahLayanan}
                      onChange={(e) =>
                        updateOwnerDecision({
                          wilayahLayanan: e.target.value as PlatformState['ownerDecisions']['wilayahLayanan'],
                        })
                      }
                      className="w-full px-2.5 py-2 border border-stone-300 rounded-lg bg-[#FAF8F4]"
                    >
                      <option value="Aceh Barat (322 Gampong)">Hanya Aceh Barat (322 Gampong)</option>
                      <option value="Seluruh Aceh">Seluruh Aceh</option>
                    </select>
                  </div>

                  <div className="p-4 border border-stone-200 rounded-xl space-y-2">
                    <div className="font-semibold text-stone-900">2. Status Program Tambahan</div>
                    <select
                      value={state.ownerDecisions.statusProgramTambahan}
                      onChange={(e) =>
                        updateOwnerDecision({
                          statusProgramTambahan: e.target.value as PlatformState['ownerDecisions']['statusProgramTambahan'],
                        })
                      }
                      className="w-full px-2.5 py-2 border border-stone-300 rounded-lg bg-[#FAF8F4]"
                    >
                      <option value="Gratis untuk gampong terverifikasi">Gratis untuk gampong terverifikasi</option>
                      <option value="Ikut terkunci bersama Siaga Hukum">Ikut terkunci bersama Siaga Hukum</option>
                    </select>
                  </div>

                  <div className="p-4 border border-stone-200 rounded-xl space-y-2">
                    <div className="font-semibold text-stone-900">3. Nama Resmi & Domain</div>
                    <input
                      type="text"
                      value={state.ownerDecisions.namaResmiDomain}
                      onChange={(e) => updateOwnerDecision({ namaResmiDomain: e.target.value })}
                      className="w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 11. KEAMANAN & AUDIT */}
          {tab === 'keamanan' && (
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-stone-900">
                      Keamanan Panel & Pengawasan Akses
                    </h2>
                    <p className="text-xs text-stone-600 mt-1">
                      Token sesi hanya tersimpan di memori aplikasi aktif (tidak disimpan di penyimpanan peramban) dan diverifikasi pada setiap permintaan ke server.
                    </p>
                  </div>
                  <KeyRound className="w-6 h-6 text-[#14532D] shrink-0" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1">
                    <div className="text-stone-500">Peran Sesi Aktif</div>
                    <div className="font-semibold text-stone-900">{roleTitle}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1">
                    <div className="text-stone-500">Sisa Waktu Token Server</div>
                    <div className="font-mono font-semibold text-[#14532D]">
                      {remMin}m {String(remSec).padStart(2, '0')}d
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-1">
                    <div className="text-stone-500">Kunci Otomatis Idle</div>
                    <div className="font-semibold text-stone-900">Aktif (10 Menit Tanpa Aktivitas)</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-stone-900">
                  Matriks Pembatasan Hak Akses (Server-Enforced)
                </h3>
                <div className="overflow-x-auto border border-stone-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#FAF8F4] border-b border-stone-200 text-stone-600">
                      <tr>
                        <th className="py-3 px-4">Kewenangan</th>
                        <th className="py-3 px-4">Admin Induk</th>
                        <th className="py-3 px-4">Admin Program</th>
                        <th className="py-3 px-4">Mitra Advokat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-stone-900">Verifikasi SK & Pengalihan Akun Gampong</td>
                        <td className="py-2.5 px-4 text-[#14532D] font-semibold">Penuh</td>
                        <td className="py-2.5 px-4 text-stone-500">Lihat Saja</td>
                        <td className="py-2.5 px-4 text-stone-400">Ditolak</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-stone-900">Buku Kas Pusat & Ekspor CSV</td>
                        <td className="py-2.5 px-4 text-[#14532D] font-semibold">Penuh (Aman Formula)</td>
                        <td className="py-2.5 px-4 text-stone-400">Ditolak</td>
                        <td className="py-2.5 px-4 text-stone-400">Ditolak</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-stone-900">Isi Rahasia Perkara Siaga Hukum</td>
                        <td className="py-2.5 px-4 text-amber-800">Disensor (Status Saja)</td>
                        <td className="py-2.5 px-4 text-amber-800">Disensor</td>
                        <td className="py-2.5 px-4 text-[#14532D] font-semibold">Khusus Kasus Ditugaskan</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-stone-900">Moderasi Berita, Sunat & Beasiswa</td>
                        <td className="py-2.5 px-4 text-[#14532D] font-semibold">Penuh</td>
                        <td className="py-2.5 px-4 text-[#14532D] font-semibold">Penuh</td>
                        <td className="py-2.5 px-4 text-stone-400">Ditolak</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h3 className="font-display text-xl font-semibold text-stone-900">
                  Log Kejadian Keamanan & Pengalihan Sensitif
                </h3>
                <div className="divide-y divide-stone-100 text-xs">
                  {securityLogs.length === 0 ? (
                    <div className="py-4 text-stone-500">Belum ada peristiwa keamanan tercatat.</div>
                  ) : (
                    securityLogs.slice(0, 15).map((log) => (
                      <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-stone-900">{log.aksi}</span>
                          <span className="text-stone-500"> · {log.target}</span>
                          <div className="text-stone-600 mt-0.5">{log.detail}</div>
                        </div>
                        <div className="text-right font-mono text-[11px] text-stone-500 shrink-0">
                          <div>{log.waktu}</div>
                          <div>{log.aktor}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Two-Step Confirmation Dialog */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-stone-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  confirmDialog.danger ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-[#14532D]'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-stone-900">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {confirmDialog.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 text-xs font-semibold text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await fn();
                }}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer ${
                  confirmDialog.danger
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-[#14532D] hover:bg-[#0F3D24]'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
