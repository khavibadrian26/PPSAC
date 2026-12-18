import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  HeartHandshake,
  Lock,
  Newspaper,
  Scale,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { IMAGE_PATHS } from '../data/seedData.ts';
import type {
  BeritaJenis,
  Gampong,
  GampongRole,
  LegalCase,
  LegalCategory,
  PlatformState,
} from '../types.ts';
import {
  calculateProfileCompleteness,
  formatRupiah,
  formatTanggalId,
} from '../utils/formatters.ts';

interface GampongPortalProps {
  state: PlatformState;
  gampong: Gampong;
  role: GampongRole;
  onStateUpdated: (next: PlatformState) => void;
  onViewPublicGampong: (slug: string) => void;
}

type GampongTab =
  | 'dasbor'
  | 'profil'
  | 'berita'
  | 'kalender'
  | 'program_plan'
  | 'humanis'
  | 'bumg'
  | 'siaga_hukum'
  | 'langganan'
  | 'pengguna';

const SOP_BY_CATEGORY: Record<LegalCategory, string[]> = {
  'Panggilan APH': [
    'Surat Panggilan Resmi Kepolisian / Kejaksaan',
    'SK Pengangkatan Keuchik / Perangkat Terkait',
    'Kronologi Singkat Peristiwa Kedinasan',
  ],
  'Temuan Inspektorat / BPK': [
    'Salinan LHP Inspektorat / BPK',
    'Dokumen RAB & SPJ Pekerjaan Terkait',
    'SK Penunjukan TPK',
  ],
  'Tata Kelola & Pengadaan': [
    'Dokumen RKPG / APBG Terkait',
    'Berita Acara Musyawarah Gampong',
  ],
  'BUMG & Aset': [
    'AD/ART BUMG atau Daftar Inventaris Aset',
    'SK Pengurus BUMG',
  ],
  'Batas Tanah & Konflik BPD': [
    'SK Keuchik & Berita Acara Aset',
    'Peta Sketsa Bidang Tanah Gampong',
    'Risalah Mediasi Awal Tuha Peut',
  ],
  'Urusan Pribadi': ['Pernyataan Konteks Permasalahan'],
};

export function GampongPortal({
  state,
  gampong,
  role,
  onStateUpdated,
  onViewPublicGampong,
}: GampongPortalProps) {
  const [tab, setTab] = useState<GampongTab>('dasbor');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Profil edit state
  const [penduduk, setPenduduk] = useState(String(gampong.penduduk));
  const [kk, setKk] = useState(String(gampong.kk));
  const [dusun, setDusun] = useState(String(gampong.dusun));
  const [luasHa, setLuasHa] = useState(String(gampong.luasHa));
  const [potensi, setPotensi] = useState(gampong.potensiUtama);
  const [masalah, setMasalah] = useState(gampong.masalahUtama);
  const [apbg, setApbg] = useState(gampong.apbgTahunan);

  // Berita 5 pertanyaan + AI state
  const [jenisBerita, setJenisBerita] = useState<BeritaJenis>('Musyawarah');
  const [apa, setApa] = useState('');
  const [kapan, setKapan] = useState('');
  const [diMana, setDiMana] = useState('');
  const [siapa, setSiapa] = useState('');
  const [hasil, setHasil] = useState('');
  const [judulBerita, setJudulBerita] = useState('');
  const [ringkasanBerita, setRingkasanBerita] = useState('');
  const [isiBerita, setIsiBerita] = useState('');
  const [fotoBerita, setFotoBerita] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Kalender state
  const [calTanggal, setCalTanggal] = useState('2026-12-26');
  const [calJudul, setCalJudul] = useState('');
  const [calLokasi, setCalLokasi] = useState(gampong.nama);
  const [calPublik, setCalPublik] = useState(false);
  const [calCheck, setCalCheck] = useState<{
    conflicts: { tanggal: string; judul: string; kategori: string }[];
    suggestions: string[];
  } | null>(null);

  // Penyusunan Program state
  const existingPlan = state.programPlans.find((p) => p.gampongId === gampong.id);
  const [planStep, setPlanStep] = useState(existingPlan?.tahapAktif || 1);
  const [planMusyawarah, setPlanMusyawarah] = useState(
    existingPlan?.hasilMusyawarah || 'Prioritas penguatan drainase dusun dan permodalan BUMG.'
  );
  const [planRkpg, setPlanRkpg] = useState(
    existingPlan?.prioritasRkpg || 'Ketahanan Pangan & Tata Kelola Aset Gampong'
  );
  const [planApbg, setPlanApbg] = useState(existingPlan?.paguApbg || gampong.apbgTahunan);
  const [planTanggal, setPlanTanggal] = useState(existingPlan?.tanggalTarget || '2027-01-15');
  const [planCalResult, setPlanCalResult] = useState<{ conflicts: { judul: string }[]; suggestions: string[] } | null>(null);

  // BUMG state
  const [prdNama, setPrdNama] = useState('');
  const [prdKat, setPrdKat] = useState('Produk Unggulan');
  const [prdHarga, setPrdHarga] = useState('');
  const [prdStok, setPrdStok] = useState('');
  const [prdDesc, setPrdDesc] = useState('');

  // Siaga Hukum state
  const [paketBulan, setPaketBulan] = useState<3 | 6 | 12>(6);
  const [metodeBayar, setMetodeBayar] = useState<'QRIS' | 'Virtual Account'>('QRIS');
  const [legalKategori, setLegalKategori] = useState<LegalCategory>('Tata Kelola & Pengadaan');
  const [legalTenggat, setLegalTenggat] = useState('7');
  const [legalRingkasan, setLegalRingkasan] = useState('');
  const [sopChecks, setSopChecks] = useState<boolean[]>([false, false, false]);
  const [scopedGampongCases, setScopedGampongCases] = useState<LegalCase[] | null>(null);

  const isKeuchik = role === 'keuchik';
  useEffect(() => {
    if (!isKeuchik) return;
    let active = true;
    fetch(`/api/gampong/${gampong.id}/legal-cases`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cases: LegalCase[] } | null) => {
        if (active && data?.cases) {
          setScopedGampongCases(data.cases);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [gampong.id, isKeuchik, state.legalCases.length]);

  const completeness = calculateProfileCompleteness(gampong);
  const isLocked = gampong.siagaHukumSub === 'Belum aktif' || gampong.siagaHukumSub === 'Terkunci';
  const gampongCases = scopedGampongCases || state.legalCases.filter((c) => c.gampongId === gampong.id);
  const sopList = SOP_BY_CATEGORY[legalKategori];
  const agenda = state.calendarEvents.filter((event) => event.kategori === 'Acara Gampong' && event.gampongId === gampong.id);
  const pendingNews = state.news.filter((item) => item.gampongId === gampong.id && item.status === 'Menunggu Pemeriksaan').length;

  const menuItems: { id: GampongTab; label: string; icon: typeof Building2; lockedBadge?: boolean }[] = [
    { id: 'dasbor', label: isKeuchik ? 'Dasbor Keuchik' : 'Dasbor Operator', icon: Building2 },
    ...(isKeuchik ? [
      { id: 'program_plan' as const, label: 'Penyusunan Program', icon: ClipboardList },
      { id: 'siaga_hukum' as const, label: 'Siaga Hukum', icon: Scale, lockedBadge: isLocked },
      { id: 'langganan' as const, label: 'Langganan & Tagihan', icon: CreditCard },
      { id: 'pengguna' as const, label: 'Pengguna Gampong', icon: Users },
    ] : [
      { id: 'profil' as const, label: 'Profil & Infografis', icon: FileText },
      { id: 'berita' as const, label: 'Tulis Berita AI', icon: Newspaper },
      { id: 'humanis' as const, label: 'Program Humanis', icon: HeartHandshake },
      { id: 'bumg' as const, label: 'Pendampingan BUMG', icon: Store },
    ]),
    { id: 'kalender', label: 'Kalender Gampong', icon: Calendar },
  ];

  async function saveProfil(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/gampong/${gampong.id}/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          penduduk: Number(penduduk),
          kk: Number(kk),
          dusun: Number(dusun),
          luasHa: Number(luasHa),
          potensiUtama: potensi,
          masalahUtama: masalah,
          apbgTahunan: apbg,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNotice({ type: 'ok', text: 'Profil, angka singkat, dan infografis gampong diperbarui ke halaman publik.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleAiComposeNews() {
    setNotice(null);
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/compose-news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gampongId: gampong.id,
          jenis: jenisBerita,
          apa,
          kapan,
          diMana,
          siapa,
          hasil,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error || 'Gagal menyusun berita dengan AI.' });
      } else {
        setJudulBerita(data.judul);
        setRingkasanBerita(data.ringkasan);
        setIsiBerita(data.isi);
        setNotice({
          type: 'ok',
          text: data.source === 'template'
            ? 'Draf dari templat siap. Periksa dan sunting draf sebelum dikirim.'
            : 'Draf berita selesai disusun oleh AI. Silakan periksa sebelum dikirim.',
        });
      }
    } catch {
      setNotice({ type: 'err', text: 'Gagal menyusun draf. Periksa koneksi dan coba lagi.' });
    } finally {
      setAiLoading(false);
    }
  }

  async function handlePublishNews(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gampongId: gampong.id,
          jenis: jenisBerita,
          judul: judulBerita,
          ringkasan: ringkasanBerita,
          isi: isiBerita,
          jawaban5W1H: { apa, kapan, diMana, siapa, hasil },
          fotoUrl: fotoBerita,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error });
      } else {
        onStateUpdated(data.state);
        setApa('');
        setKapan('');
        setDiMana('');
        setSiapa('');
        setHasil('');
        setJudulBerita('');
        setRingkasanBerita('');
        setIsiBerita('');
        setNotice({
          type: 'ok',
          text:
            data.berita.status === 'Terbit'
              ? 'Berita langsung terbit karena gampong Anda telah memiliki status Terpercaya (>= 5x lolos pemeriksaan).'
              : 'Berita dikirim ke antrean moderasi admin yayasan.',
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function checkCalendar(dateStr: string, forPlan = false) {
    const setResult = forPlan ? setPlanCalResult : setCalCheck;
    setResult(null);
    setNotice(null);
    try {
      const res = await fetch('/api/calendar/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tanggal: dateStr, gampongId: gampong.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pemeriksaan tanggal gagal.');
      setResult(data);
    } catch (error) {
      setNotice({ type: 'err', text: error instanceof Error ? error.message : 'Pemeriksaan tanggal gagal.' });
    }
  }

  async function submitCalendarEvent(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggal: calTanggal,
          judul: calJudul,
          kategori: 'Acara Gampong',
          gampongId: gampong.id,
          lokasi: calLokasi,
          publik: calPublik,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setCalJudul('');
        setCalPublik(false);
        setNotice({ type: 'ok', text: 'Agenda disimpan di kalender gampong ini.' });
      } else {
        setNotice({ type: 'err', text: data.error || 'Agenda gagal disimpan.' });
      }
    } catch {
      setNotice({ type: 'err', text: 'Gagal menyimpan agenda. Periksa koneksi dan coba lagi.' });
    } finally {
      setBusy(false);
    }
  }

  async function saveProgramPlan() {
    setBusy(true);
    try {
      const res = await fetch('/api/program-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gampongId: gampong.id,
          tahun: '2027',
          tahapAktif: planStep,
          hasilMusyawarah: planMusyawarah,
          prioritasRkpg: planRkpg,
          paguApbg: planApbg,
          tanggalTarget: planTanggal,
          rekomendasiDipilih: [
            `Penguatan ${gampong.bumg.nama}`,
            'Layanan Cek Kesehatan & Sunat Cauter Kolektif',
          ],
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setNotice({ type: 'ok', text: 'Draf penyusunan program gampong tersimpan.' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handlePaySubscription() {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/subscriptions/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gampongId: gampong.id,
          paketBulan,
          metode: metodeBayar,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error });
      } else {
        onStateUpdated(data);
        setNotice({
          type: 'ok',
          text: `Pembayaran langganan Siaga Hukum ${paketBulan} bulan tercatat lunas otomatis. Menu Siaga Hukum kini terbuka.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitLegalCase(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const dokumenWajib = sopList.map((nama, idx) => ({
        nama,
        terunggah: Boolean(sopChecks[idx]),
      }));
      const res = await fetch('/api/legal-cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gampongId: gampong.id,
          kategori: legalKategori,
          ringkasanRahasia: legalRingkasan,
          tenggatHari: Number(legalTenggat),
          dokumenWajib,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: 'err', text: data.error });
      } else {
        onStateUpdated(data.state);
        setLegalRingkasan('');
        setSopChecks([false, false, false]);
        setNotice({
          type: data.legalCase.status === 'Ditolak' ? 'err' : 'ok',
          text:
            data.legalCase.status === 'Ditolak'
              ? `Kasus ${data.legalCase.nomorKasus} ditolak otomatis: ${data.legalCase.alasanTolak}`
              : `Kasus ${data.legalCase.nomorKasus} dipilah otomatis sebagai tingkat ${data.legalCase.tingkat} dan ditugaskan ke ${data.legalCase.advokatNama}.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function createHumanis(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch('/api/humanis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, penyelenggara: gampong.nama, gampongId: gampong.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Kegiatan gagal dibuka.');
      onStateUpdated(data);
      form.reset();
      setNotice({ type: 'ok', text: 'Kegiatan dibuka. Warga dapat mendaftar melalui Program Humanis.' });
    } catch (error) {
      setNotice({ type: 'err', text: error instanceof Error ? error.message : 'Kegiatan gagal dibuka.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddBumgProduct(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/bumg/${gampong.id}/product`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: prdNama,
          kategori: prdKat,
          harga: prdHarga,
          stok: prdStok,
          deskripsi: prdDesc,
          ajukanPendampingan: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onStateUpdated(data);
        setPrdNama('');
        setPrdHarga('');
        setPrdStok('');
        setPrdDesc('');
        setNotice({ type: 'ok', text: 'Produk ditambahkan ke etalase BUMG halaman publik gampong.' });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Red Grace Period Banner (Section 4.B) */}
      {isKeuchik && gampong.siagaHukumSub === 'Masa tenggang' && (
        <div className="mb-6 p-4 rounded-xl bg-red-700 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="text-sm leading-relaxed">
              <span className="font-medium">Masa Tenggang 7 Hari Siaga Hukum:</span> Langganan {gampong.nama} telah melewati tanggal jatuh tempo ({formatTanggalId(gampong.subExpiresAt)}). Segera perpanjang agar pengajuan kasus baru tidak terkunci.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab('langganan')}
            className="px-4 py-2 text-sm font-medium bg-white text-red-800 rounded-lg hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
          >
            Perpanjang Sekarang
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-stone-200 rounded-xl p-4 space-y-4">
          <div className="pb-3 border-b border-stone-200 space-y-2">
            <div className="type-label text-stone-600">
              Portal Gampong · {isKeuchik ? 'Keuchik' : 'Operator Gampong'}
            </div>
            <div className="text-sm font-medium text-stone-900">{gampong.nama}</div>
            <button
              type="button"
              onClick={() => onViewPublicGampong(gampong.slug)}
              className="text-sm font-medium text-[#14532D] hover:underline cursor-pointer text-left"
            >
              Lihat /gampong/{gampong.slug} →
            </button>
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
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14532D] text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{m.label}</span>
                  </span>
                  {m.lockedBadge && <Lock className="w-3.5 h-3.5 shrink-0 opacity-80" strokeWidth={1.75} />}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {notice && (
            <div
              className={`p-4 rounded-xl text-sm border ${
                notice.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-red-50 border-red-200 text-red-950'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* DASBOR GAMPONG */}
          {tab === 'dasbor' && (
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="type-caption text-stone-600">
                      Kec. {gampong.kecamatan} · <span className="technical-text">SK: {gampong.skNomor}</span>
                    </div>
                    <h1 className="type-page-title text-stone-900 mt-1">{isKeuchik ? 'Dasbor Keuchik' : 'Dasbor Operator'}</h1>
                    <p className="text-sm text-stone-600 mt-1">{gampong.nama}</p>
                  </div>
                  <div className="sm:text-right">
                    <div className="type-caption text-stone-600">Status Verifikasi SK</div>
                    <div className="text-sm font-medium text-[#14532D] mt-0.5">{gampong.statusVerifikasi}</div>
                  </div>
                </div>

                {!isKeuchik && <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-sm font-medium text-stone-800">
                    <span>Indikator Kelengkapan Profil Gampong</span>
                    <span className="font-mono tabular-nums">{completeness}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                    <div className="h-full bg-[#14532D]" style={{ width: `${completeness}%` }} />
                  </div>
                  <p className="type-caption text-stone-600">
                    Lengkapi struktur perangkat, Tuha Peut, data penduduk, dan etalase produk BUMG agar halaman publik /gampong/{gampong.slug} tampil optimal.
                  </p>
                </div>}

                <div className="grid gap-3 sm:grid-cols-3">
                  {(isKeuchik ? [
                    { tab: 'program_plan' as const, label: 'Rencana Gampong', value: existingPlan ? `Tahap ${existingPlan.tahapAktif} dari 6` : 'Belum ada draf' },
                    { tab: 'siaga_hukum' as const, label: 'Perkara Aktif', value: gampongCases.filter((item) => item.status !== 'Selesai' && item.status !== 'Ditolak').length },
                    { tab: 'langganan' as const, label: 'Langganan Siaga Hukum', value: gampong.siagaHukumSub },
                  ] : [
                    { tab: 'berita' as const, label: 'Berita Menunggu Moderasi', value: pendingNews },
                    { tab: 'kalender' as const, label: 'Agenda Gampong', value: agenda.length },
                    { tab: 'bumg' as const, label: 'Produk di Etalase', value: gampong.bumg.produk.length },
                  ]).map((item) => (
                    <button key={item.tab} type="button" onClick={() => setTab(item.tab)} className="rounded-lg border border-stone-200 p-4 text-left hover:border-[#14532D]">
                      <span className="type-label block text-stone-600">{item.label}</span>
                      <span className="mt-1.5 block font-medium text-stone-900">{item.value}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PROFIL, STRUKTUR & INFOGRAFIS */}
          {tab === 'profil' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="type-section-title text-stone-900">
                  Profil, Struktur & Infografis Gampong
                </h2>
                <p className="text-sm text-stone-600 mt-1.5">
                  Perubahan langsung diperbarui ke halaman publik seragam /gampong/{gampong.slug}.
                </p>
              </div>
              <form onSubmit={saveProfil} className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Penduduk</label>
                    <input
                      type="number"
                      value={penduduk}
                      onChange={(e) => setPenduduk(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Jumlah KK</label>
                    <input
                      type="number"
                      value={kk}
                      onChange={(e) => setKk(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Dusun</label>
                    <input
                      type="number"
                      value={dusun}
                      onChange={(e) => setDusun(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Luas (Ha)</label>
                    <input
                      type="number"
                      value={luasHa}
                      onChange={(e) => setLuasHa(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Pagu APBG Tahunan</label>
                  <input
                    type="text"
                    value={apbg}
                    onChange={(e) => setApbg(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Potensi Utama Gampong</label>
                  <textarea
                    rows={2}
                    value={potensi}
                    onChange={(e) => setPotensi(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Masalah / Fokus Tata Kelola</label>
                  <textarea
                    rows={2}
                    value={masalah}
                    onChange={(e) => setMasalah(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg leading-relaxed"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                >
                  Simpan Perubahan Profil
                </button>
              </form>
            </div>
          )}

          {/* TULIS BERITA 5 PERTANYAAN + AI PENYUSUN BERITA */}
          {tab === 'berita' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-4">
                <div>
                  <h2 className="type-section-title text-stone-900">
                    Tulis Berita Gampong Berbantuan AI
                  </h2>
                  <p className="text-sm text-stone-600 mt-1.5">
                    Jawab 5 pertanyaan singkat agar AI menyusun judul (maks. 85 karakter), ringkasan WhatsApp, dan isi berita rapi.
                  </p>
                </div>
                <div className="technical-text text-stone-600 shrink-0">
                  Lolos moderasi: {gampong.newsApprovedCount}/5{' '}
                  {gampong.newsApprovedCount >= 5 ? '(Terbit Langsung)' : '(Perlu Pemeriksaan Admin)'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block type-label text-stone-700 mb-1">Jenis Berita</label>
                  <select
                    value={jenisBerita}
                    onChange={(e) => setJenisBerita(e.target.value as BeritaJenis)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg"
                  >
                    <option value="Musyawarah">Musyawarah</option>
                    <option value="Pembangunan">Pembangunan</option>
                    <option value="Sosial & Kesehatan">Sosial & Kesehatan</option>
                    <option value="Ekonomi BUMG">Ekonomi BUMG</option>
                    <option value="Pendidikan">Pendidikan</option>
                  </select>
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">
                    Foto Kegiatan (Opsional — pakai sampul bawaan jika kosong)
                  </label>
                  <select
                    value={fotoBerita}
                    onChange={(e) => setFotoBerita(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg"
                  >
                    <option value="">Sampul Bawaan Sesuai Jenis Berita</option>
                    <option value={IMAGE_PATHS.musyawarahGampong}>Foto Musyawarah Meunasah</option>
                    <option value={IMAGE_PATHS.heroGampong}>Foto Balai & Lanskap Gampong</option>
                    <option value={IMAGE_PATHS.bumgProduk}>Foto Produk BUMG Aceh</option>
                    <option value={IMAGE_PATHS.sunatKesehatan}>Foto Layanan Kesehatan</option>
                    <option value={IMAGE_PATHS.beasiswaSantri}>Foto Santri Belajar</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block type-label text-stone-700 mb-1">1. Apa kegiatan yang berlangsung?</label>
                  <input
                    type="text"
                    value={apa}
                    onChange={(e) => setApa(e.target.value)}
                    placeholder="Contoh: Gotong royong pembersihan saluran irigasi sawah dusun barat"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">2. Kapan dilaksanakan?</label>
                  <input
                    type="text"
                    value={kapan}
                    onChange={(e) => setKapan(e.target.value)}
                    placeholder="Contoh: Minggu pagi, 14 Desember 2026"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">3. Di mana lokasinya?</label>
                  <input
                    type="text"
                    value={diMana}
                    onChange={(e) => setDiMana(e.target.value)}
                    placeholder="Contoh: Dusun Barat, Gampong Suak Ribee"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">4. Siapa saja yang terlibat?</label>
                  <input
                    type="text"
                    value={siapa}
                    onChange={(e) => setSiapa(e.target.value)}
                    placeholder="Contoh: Keuchik, 40 pemuda gampong, dan kelompok tani"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">5. Apa hasil atau tindak lanjutnya?</label>
                  <input
                    type="text"
                    value={hasil}
                    onChange={(e) => setHasil(e.target.value)}
                    placeholder="Contoh: Saluran sepanjang 600 meter bersih dan air mengalir lancar"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAiComposeNews}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                  {aiLoading ? 'Menyusun Draf dengan AI...' : 'Susun Judul & Isi Berita dengan AI'}
                </button>
                <span className="type-caption text-stone-600">
                  Alternatif: kirim foto & pesan suara via WhatsApp resmi yayasan agar dirapikan admin.
                </span>
              </div>

              <form onSubmit={handlePublishNews} className="space-y-4 pt-4 border-t border-stone-200">
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="type-label text-stone-700">Judul Berita (Maks. 85 karakter)</label>
                    <span className="technical-text text-stone-600">{judulBerita.length}/85</span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={85}
                    value={judulBerita}
                    onChange={(e) => setJudulBerita(e.target.value)}
                    placeholder="Judul akan terisi otomatis setelah AI menyusun atau isi manual"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Ringkasan Otomatis (Untuk Bagikan WhatsApp)</label>
                  <textarea
                    rows={2}
                    value={ringkasanBerita}
                    onChange={(e) => setRingkasanBerita(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block type-label text-stone-700 mb-1">Isi Berita Lengkap</label>
                  <textarea
                    rows={5}
                    required
                    value={isiBerita}
                    onChange={(e) => setIsiBerita(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg leading-relaxed"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                >
                  {gampong.newsApprovedCount >= 5 ? 'Terbitkan Berita Langsung' : 'Kirim ke Pemeriksaan Admin'}
                </button>
              </form>
            </div>
          )}

          {/* KALENDER GAMPONG (DETEKSI BENTROK OTOMATIS) */}
          {tab === 'kalender' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="type-section-title text-stone-900">
                  Kalender {gampong.nama}
                </h2>
                <p className="text-sm text-stone-600 mt-1.5">
                  Catat jadwal kegiatan gampong dan periksa apakah tanggalnya sudah terisi.
                </p>
              </div>

              <form onSubmit={submitCalendarEvent} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Tanggal Rencana Acara</label>
                    <input
                      type="date"
                      value={calTanggal}
                      onChange={(e) => {
                        setCalTanggal(e.target.value);
                        checkCalendar(e.target.value);
                      }}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end">
                    <button
                      type="button"
                      onClick={() => checkCalendar(calTanggal)}
                      className="px-4 py-2 text-sm font-medium text-stone-800 border border-stone-300 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                    >
                      Periksa Bentrok Kalender Sekarang
                    </button>
                  </div>
                </div>

                {calCheck && calCheck.conflicts.length > 0 && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-950 space-y-2">
                    <div className="font-medium flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-700" strokeWidth={1.75} />
                      Peringatan Bentrok Terdeteksi pada {formatTanggalId(calTanggal)}
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 type-caption">
                      {calCheck.conflicts.map((c, idx) => (
                        <li key={idx}>
                          {c.kategori}: <span className="font-medium">{c.judul}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-1">
                      <span className="type-label">Saran tanggal aman terdekat: </span>
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {calCheck.suggestions.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setCalTanggal(s);
                              checkCalendar(s);
                            }}
                            className="px-3 py-1.5 bg-white border border-amber-400 rounded technical-text hover:bg-amber-100 cursor-pointer"
                          >
                            Gunakan {formatTanggalId(s)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {calCheck && calCheck.conflicts.length === 0 && (
                  <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    Belum ada agenda gampong pada {formatTanggalId(calTanggal)}.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Nama Acara Gampong</label>
                    <input
                      type="text"
                      required
                      value={calJudul}
                      onChange={(e) => setCalJudul(e.target.value)}
                      placeholder="Contoh: Musyawarah Penetapan RKPG"
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block type-label text-stone-700 mb-1">Lokasi</label>
                    <input
                      type="text"
                      required
                      value={calLokasi}
                      onChange={(e) => setCalLokasi(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-stone-700">
                  <input type="checkbox" checked={calPublik} onChange={(event) => setCalPublik(event.target.checked)} />
                  Tampilkan di halaman publik gampong
                </label>
                <button type="submit" disabled={busy} className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24]">
                  Simpan Agenda
                </button>
              </form>
              <div className="space-y-2 border-t border-stone-200 pt-4">
                <h3 className="type-card-title">Agenda Gampong</h3>
                {agenda.length === 0 && <p className="text-sm text-stone-600">Belum ada agenda.</p>}
                <ul className="divide-y divide-stone-100">
                  {agenda.map((event) => (
                    <li key={event.id} className="py-2 text-sm">
                      <span className="font-medium">{event.judul}</span>
                      <span className="block text-stone-600">{formatTanggalId(event.tanggal)} · {event.lokasi} · {event.publik === false ? 'Internal' : 'Publik'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* PENYUSUNAN PROGRAM GAMPONG (PROGRAM 5) */}
          {tab === 'program_plan' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-6">
              <div>
                <h2 className="type-section-title text-stone-900">
                  Panduan Bertahap Penyusunan Program Gampong
                </h2>
                  <p className="type-body-sm text-stone-600 mt-1.5">
                    Musyawarah → RKPG → APBG → Templat Dokumen → Cek Kalender → Rekomendasi Program Otomatis.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {['1. Musyawarah', '2. RKPG', '3. APBG', '4. Templat', '5. Kalender', '6. Rekomendasi'].map(
                    (label, idx) => {
                      const stepNum = idx + 1;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setPlanStep(stepNum)}
                          className={`py-2 px-2.5 type-caption font-medium rounded-lg border cursor-pointer transition-colors ${
                          planStep === stepNum
                            ? 'bg-[#14532D] text-white border-[#14532D]'
                            : 'bg-[#FAF8F4] text-stone-700 border-stone-200'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="p-5 bg-[#FAF8F4] border border-stone-200 rounded-xl space-y-4">
                {planStep === 1 && (
                  <div className="space-y-2">
                    <div className="type-label text-stone-900">Tahap 1: Catatan Hasil Musyawarah Gampong</div>
                    <textarea
                      rows={3}
                      value={planMusyawarah}
                      onChange={(e) => setPlanMusyawarah(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg leading-relaxed"
                    />
                  </div>
                )}
                {planStep === 2 && (
                  <div className="space-y-2">
                    <div className="type-label text-stone-900">Tahap 2: Prioritas RKPG Tahunan</div>
                    <input
                      type="text"
                      value={planRkpg}
                      onChange={(e) => setPlanRkpg(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg"
                    />
                  </div>
                )}
                {planStep === 3 && (
                  <div className="space-y-2">
                    <div className="type-label text-stone-900">Tahap 3: Proyeksi Pagu APBG</div>
                    <input
                      type="text"
                      value={planApbg}
                      onChange={(e) => setPlanApbg(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                    />
                  </div>
                )}
                {planStep === 4 && (
                  <div className="space-y-2">
                    <div className="type-label text-stone-900">Tahap 4: Templat Dokumen Baku</div>
                      <p className="type-body-sm text-stone-600">
                        Ringkasan otomatis siap cetak: Berita Acara Musyawarah {gampong.nama} · Prioritas: {planRkpg} · Pagu: {planApbg}.
                      </p>
                  </div>
                )}
                {planStep === 5 && (
                  <div className="space-y-3">
                    <div className="type-label text-stone-900">Tahap 5: Cek Jadwal Pelaksanaan terhadap Mesin Kalender</div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="date"
                        value={planTanggal}
                        onChange={(e) => setPlanTanggal(e.target.value)}
                        className="px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg font-mono tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => checkCalendar(planTanggal, true)}
                        className="px-4 py-2 text-sm bg-stone-900 text-white font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
                      >
                        Uji Tanggal di Kalender
                      </button>
                    </div>
                    {planCalResult && (
                      <div className="text-sm text-stone-700">
                        {planCalResult.conflicts.length > 0
                          ? `Bentrok terdeteksi (${planCalResult.conflicts[0].judul}). Saran aman: ${planCalResult.suggestions.join(', ')}`
                          : 'Tanggal pelaksanaan aman dan bebas bentrok.'}
                      </div>
                    )}
                  </div>
                )}
                {planStep === 6 && (
                  <div className="space-y-2.5">
                    <div className="type-label text-stone-900">
                      Tahap 6: Rekomendasi Program Berbasis Potensi & Masalah {gampong.nama}
                    </div>
                      <p className="type-body-sm text-stone-600">
                        Berdasarkan potensi ({gampong.potensiUtama}) dan masalah ({gampong.masalahUtama}), sistem merekomendasikan:
                      </p>
                    <ul className="list-disc list-inside text-sm text-stone-800 space-y-1.5 leading-relaxed">
                      <li>Pendampingan Tata Kelola & Kemasan Produk {gampong.bumg.nama}</li>
                      <li>Penataan Arsip Aset Tanah Kas Gampong melalui modul Siaga Hukum</li>
                      <li>Penyelenggaraan Gelombang Cek Kesehatan & Sunat Cauter Kolektif pada tanggal bebas bentrok</li>
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap justify-between gap-2 pt-2">
                  <button
                    type="button"
                    disabled={planStep <= 1}
                    onClick={() => setPlanStep((s) => Math.max(1, s - 1))}
                    className="px-3.5 py-2 text-sm font-medium border border-stone-300 rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    Sebelumnya
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={saveProgramPlan}
                      className="px-4 py-2 text-sm bg-[#14532D] text-white font-medium rounded-lg hover:bg-[#0F3D24] cursor-pointer"
                    >
                      Simpan Progres
                    </button>
                    {planStep < 6 && (
                      <button
                        type="button"
                        onClick={() => setPlanStep((s) => Math.min(6, s + 1))}
                        className="px-3.5 py-2 text-sm bg-stone-900 text-white font-medium rounded-lg hover:bg-stone-800 cursor-pointer"
                      >
                        Lanjut Tahap Berikutnya
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROGRAM HUMANIS */}
          {tab === 'humanis' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <h2 className="type-section-title text-stone-900">
                Program Humanis Gampong (Didanai Sponsor)
              </h2>
                <p className="type-body-sm text-stone-600">
                  Kegiatan sosial dan kemanusiaan terbuka untuk relawan dan penerima manfaat gampong dengan pendanaan penuh dari sponsor mitra.
                </p>
              <form onSubmit={createHumanis} className="grid gap-3 sm:grid-cols-2 rounded-xl border border-stone-200 p-4">
                <h3 className="type-card-title sm:col-span-2">Buka Kegiatan Humanis</h3>
                <label className="text-sm">Judul kegiatan<input name="judul" required maxLength={100} className="mt-1 block w-full rounded-lg border border-stone-300 p-2" /></label>
                <label className="text-sm">Tanggal<input name="tanggal" type="date" required className="mt-1 block w-full rounded-lg border border-stone-300 p-2" /></label>
                <label className="text-sm">Lokasi<input name="lokasi" required defaultValue={gampong.nama} className="mt-1 block w-full rounded-lg border border-stone-300 p-2" /></label>
                <label className="text-sm">Sponsor<select name="sponsorId" required className="mt-1 block w-full rounded-lg border border-stone-300 p-2">
                  {state.sponsors.map((sponsor) => <option key={sponsor.id} value={sponsor.id}>{sponsor.nama}</option>)}
                </select></label>
                <label className="text-sm">Kuota relawan<input name="kuotaRelawan" type="number" min={1} required defaultValue={20} className="mt-1 block w-full rounded-lg border border-stone-300 p-2" /></label>
                <label className="text-sm">Kuota penerima<input name="kuotaPenerima" type="number" min={1} required defaultValue={50} className="mt-1 block w-full rounded-lg border border-stone-300 p-2" /></label>
                <label className="text-sm sm:col-span-2">Deskripsi<textarea name="deskripsi" required rows={2} className="mt-1 block w-full rounded-lg border border-stone-300 p-2" /></label>
                <button type="submit" disabled={busy} className="rounded-lg bg-[#14532D] px-4 py-2 text-sm font-medium text-white disabled:opacity-60">Buka Pendaftaran</button>
              </form>
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl">
                {state.humanisActivities.map((a) => (
                  <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-stone-900 text-sm">{a.judul}</div>
                      <div className="type-caption text-stone-600 mt-0.5">
                        <span className="technical-text">{formatTanggalId(a.tanggal)}</span> · Sponsor: {a.sponsorNama} · Pendaftar:{' '}
                        <span className="font-mono tabular-nums">
                          {(state.publicStats?.humanis[a.id]?.relawan ?? 0) + (state.publicStats?.humanis[a.id]?.penerima ?? 0)}
                        </span> warga
                      </div>
                    </div>
                    <span className="text-sm font-medium text-[#14532D] shrink-0">{a.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PENDAMPINGAN BUMG */}
          {tab === 'bumg' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="type-section-title text-stone-900">{gampong.bumg.nama}</h2>
                    <p className="text-sm text-stone-600 mt-1">{gampong.bumg.deskripsi}</p>
                  </div>
                  <span className="text-sm font-medium text-[#14532D] shrink-0">
                    {gampong.bumg.pendampingStatus}
                  </span>
                </div>
                <div className="divide-y divide-stone-100 border-t border-stone-200">
                  {gampong.bumg.produk.length === 0 ? (
                    <div className="py-6 text-sm text-stone-600">
                      Belum ada produk BUMG. Tambahkan produk pertama di formulir sebelah untuk tampil di etalase publik.
                    </div>
                  ) : (
                    gampong.bumg.produk.map((p) => (
                      <div key={p.id} className="py-3.5 text-sm flex justify-between gap-4">
                        <div>
                          <div className="font-medium text-stone-900">{p.nama}</div>
                          <div className="type-caption text-stone-600">{p.kategori} · {p.stok}</div>
                        </div>
                        <div className="metric-value-sm text-[#14532D] shrink-0">{p.harga}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h3 className="type-card-title text-stone-900">Tambah Produk Etalase & Ajukan Pendampingan</h3>
                <form onSubmit={handleAddBumgProduct} className="space-y-3.5">
                  <input
                    type="text"
                    required
                    value={prdNama}
                    onChange={(e) => setPrdNama(e.target.value)}
                    aria-label="Nama produk unggulan"
                    placeholder="Nama produk unggulan"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={prdHarga}
                      onChange={(e) => setPrdHarga(e.target.value)}
                      aria-label="Harga produk"
                      placeholder="Harga (mis. Rp 35.000)"
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={prdStok}
                      onChange={(e) => setPrdStok(e.target.value)}
                      aria-label="Stok tersedia"
                      placeholder="Stok tersedia"
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    value={prdKat}
                    onChange={(e) => setPrdKat(e.target.value)}
                    aria-label="Kategori produk"
                    placeholder="Kategori"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={prdDesc}
                    onChange={(e) => setPrdDesc(e.target.value)}
                    aria-label="Deskripsi singkat produk"
                    placeholder="Deskripsi singkat produk"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg leading-relaxed"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                  >
                    Simpan ke Etalase Publik
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* SIAGA HUKUM (HARGA HANYA TERLIHAT DI SINI + GEMBOK + AUTO TRIAGE) */}
          {tab === 'siaga_hukum' && (
            <div className="space-y-6">
              {isLocked && (
                <div className="bg-white border border-stone-300 rounded-xl p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-red-700 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div>
                      <h2 className="type-modal-title text-stone-900">
                        Pengajuan Kasus Baru Terkunci ({gampong.siagaHukumSub})
                      </h2>
                        <p className="type-body-sm text-stone-600 mt-1.5">
                          {gampong.statusVerifikasi !== 'Terverifikasi'
                            ? 'Gampong harus berstatus Terverifikasi SK terlebih dahulu oleh Admin Induk.'
                            : 'Aktifkan langganan Siaga Hukum untuk mengajukan kasus baru. Kasus yang sudah berjalan tetap dilanjutkan dan dapat dipantau di bawah.'}
                        </p>
                    </div>
                  </div>
                  {gampong.statusVerifikasi === 'Terverifikasi' && (
                    <button
                      type="button"
                      onClick={() => setTab('langganan')}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                    >
                      Lihat Pilihan Langganan 3 / 6 / 12 Bulan
                    </button>
                  )}
                </div>
              )}

              {!isLocked && (
                <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
                  <div>
                    <div className="type-caption text-stone-600">
                      Siaga Hukum Aktif s.d. <span className="technical-text">{formatTanggalId(gampong.subExpiresAt)}</span> · Khusus Aparatur Gampong
                    </div>
                    <h2 className="type-section-title text-stone-900 mt-1">
                      Ajukan Kasus Hukum Baru (Pemilahan Otomatis)
                    </h2>
                  </div>

                  {!isKeuchik ? (
                    <div className="p-4 rounded-lg bg-[#FAF8F4] border border-stone-200 type-body-sm text-stone-700">
                      Anda masuk sebagai Operator Gampong. Pengajuan kasus Siaga Hukum hanya dapat dikirim oleh akun Keuchik terverifikasi SK.
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitLegalCase} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block type-label text-stone-700 mb-1">Kategori Permasalahan</label>
                          <select
                            value={legalKategori}
                            onChange={(e) => {
                              const nextCat = e.target.value as LegalCategory;
                              setLegalKategori(nextCat);
                              setSopChecks(SOP_BY_CATEGORY[nextCat].map(() => false));
                            }}
                            className="w-full px-3 py-2 text-sm bg-[#FAF8F4] border border-stone-300 rounded-lg"
                          >
                            {(Object.keys(SOP_BY_CATEGORY) as LegalCategory[]).map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block type-label text-stone-700 mb-1">Tenggat Waktu (Hari ke depan)</label>
                          <input
                            type="number"
                            min={0}
                            max={90}
                            value={legalTenggat}
                            onChange={(e) => setLegalTenggat(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg font-mono tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                        <div className="type-label text-stone-900">
                          SOP Otomatis: Dokumen Wajib Kategori {legalKategori}
                        </div>
                        <p className="type-caption text-stone-600">
                          Formulir tidak dapat dikirim sebelum seluruh dokumen inti terlampir.
                        </p>
                        <div className="space-y-2 pt-1 text-sm">
                          {sopList.map((docName, idx) => (
                            <label key={docName} className="flex items-center gap-2.5 text-stone-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(sopChecks[idx])}
                                onChange={(e) =>
                                  setSopChecks((prev) => prev.map((v, i) => (i === idx ? e.target.checked : v)))
                                }
                              />
                              <span>{docName}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block type-label text-stone-700 mb-1">
                          Uraian Kronologi Rahasia (Hanya terbuka untuk Keuchik & Advokat)
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={legalRingkasan}
                          onChange={(e) => setLegalRingkasan(e.target.value)}
                          placeholder="Jelaskan duduk perkara kedinasan secara ringkas..."
                          className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg leading-relaxed"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] transition-colors cursor-pointer"
                      >
                        Kirim & Jalankan Pemilahan Otomatis
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* Daftar Kasus Berjalan (Tetap dapat dipantau saat terkunci!) */}
              <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
                <h3 className="type-modal-title text-stone-900">
                  Riwayat & Status Kasus {gampong.nama}
                </h3>
                {gampongCases.length === 0 ? (
                  <div className="text-sm text-stone-600">Belum ada pengajuan kasus hukum.</div>
                ) : (
                  <div className="space-y-4">
                    {gampongCases.map((c) => (
                      <div key={c.id} className="p-4 border border-stone-200 rounded-xl space-y-2.5 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-stone-900">
                            <span className="font-mono">{c.nomorKasus}</span> · {c.kategori}
                          </span>
                          <span className="type-caption font-medium text-[#14532D]">
                            {c.tingkat} · Status: {c.status}
                          </span>
                        </div>
                        <p className="type-body-sm text-stone-700">{c.ringkasanRahasia}</p>
                        {c.alasanTolak && <p className="text-red-700 font-medium">Alasan penolakan: {c.alasanTolak}</p>}
                        <div className="type-caption text-stone-600">
                          Advokat ditugaskan: <span className="font-medium text-stone-800">{c.advokatNama}</span>
                        </div>
                        {c.catatanAdvokat.length > 0 && (
                          <div className="pt-2 border-t border-stone-100 space-y-1.5 text-sm">
                            {c.catatanAdvokat.map((n, i) => (
                              <div key={i} className="bg-[#FAF8F4] p-3 rounded-lg">
                                <span className="font-medium text-stone-900">{n.penulis}</span>{' '}
                                <span className="technical-text text-stone-600">({n.waktu})</span>: {n.isi}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LANGGANAN & TAGIHAN (HARGA HANYA TAMPIL DI PORTAL GAMPONG) */}
          {tab === 'langganan' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-6">
              <div>
                <p className="type-eyebrow text-[#14532D]">Akses Internal Portal Gampong</p>
                <h2 className="type-section-title text-stone-900 mt-1">
                  Langganan Siaga Hukum & Pembayaran Otomatis
                </h2>
                <p className="type-body-sm text-stone-600 mt-1.5">
                  Harga langganan hanya ditampilkan di dalam portal gampong terverifikasi. Pembayaran via QRIS atau Virtual Account langsung tercatat lunas di satu buku kas pusat yayasan tanpa konfirmasi transfer manual.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { bulan: 3 as const, harga: 1650000, ket: 'Paket Triwulan' },
                  { bulan: 6 as const, harga: 3000000, ket: 'Paket Semester (Hemat 9%)' },
                  { bulan: 12 as const, harga: 5400000, ket: 'Paket Tahunan (Hemat 18%)' },
                ].map((opt) => (
                  <button
                    key={opt.bulan}
                    type="button"
                    onClick={() => setPaketBulan(opt.bulan)}
                    className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                      paketBulan === opt.bulan
                        ? 'border-[#14532D] bg-[#FAF8F4]'
                        : 'border-stone-200 bg-white hover:border-stone-400'
                    }`}
                  >
                    <div className="type-caption text-stone-600">{opt.ket}</div>
                    <div className="type-modal-title text-stone-900 mt-1">
                      {opt.bulan} Bulan
                    </div>
                    <div className="metric-value-sm text-[#14532D] mt-2">
                      {formatRupiah(opt.harga)}
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {(['QRIS', 'Virtual Account'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetodeBayar(m)}
                    className={`px-4 py-2 text-sm font-medium rounded-lg border cursor-pointer ${
                      metodeBayar === m
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    Metode {m}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={busy || gampong.statusVerifikasi !== 'Terverifikasi'}
                  onClick={handlePaySubscription}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#14532D] rounded-lg hover:bg-[#0F3D24] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Bayar Langganan {paketBulan} Bulan ({metodeBayar})
                </button>
              </div>
            </div>
          )}

          {/* PENGGUNA GAMPONG */}
          {tab === 'pengguna' && (
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <h2 className="type-section-title text-stone-900">
                Daftar Akun Pengelola {gampong.nama}
              </h2>
              <p className="type-body-sm text-stone-600">
                Jika terjadi pergantian Keuchik atau perangkat, pengalihan akses akun dilakukan oleh Admin Induk Yayasan dengan catatan riwayat aktivitas.
              </p>
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl text-sm">
                <div className="p-4 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <div className="font-medium text-stone-900">{gampong.keuchikNama}</div>
                    <div className="type-caption text-stone-600 mt-0.5">
                      Keuchik / Pejabat Gampong · <span className="technical-text">{gampong.skNomor}</span>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-[#14532D]">Akses Penuh + Siaga Hukum</span>
                </div>
                <div className="p-4 flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <div className="font-medium text-stone-900">{gampong.operatorNama}</div>
                    <div className="type-caption text-stone-600 mt-0.5">
                      Operator Gampong · <span className="technical-text">WA {gampong.kontakWa}</span>
                    </div>
                  </div>
                  <span className="text-sm text-stone-600">Berita, Profil, Struktur, Kalender</span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
