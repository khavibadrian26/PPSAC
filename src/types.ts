export type VerificationStatus = 'Menunggu SK' | 'Terverifikasi' | 'Dicabut';

export type SiagaHukumSubStatus = 'Belum aktif' | 'Aktif' | 'Masa tenggang' | 'Terkunci';

export interface PerangkatGampong {
  jabatan: string;
  nama: string;
  unsur: 'Perangkat' | 'Tuha Peut';
}

export interface BumgProduct {
  id: string;
  nama: string;
  kategori: string;
  harga: string;
  stok: string;
  deskripsi: string;
}

export interface BumgProfile {
  nama: string;
  deskripsi: string;
  pendampingStatus: 'Belum Mengajukan' | 'Menunggu Pendamping' | 'Didampingi';
  pendampingNama?: string;
  produk: BumgProduct[];
  laporanPerkembangan: { tanggal: string; ringkasan: string }[];
}

export interface Gampong {
  id: string;
  slug: string;
  nama: string;
  kecamatan: string;
  statusVerifikasi: VerificationStatus;
  skNomor: string;
  keuchikNama: string;
  operatorNama: string;
  penduduk: number;
  kk: number;
  dusun: number;
  luasHa: number;
  sampulUrl: string;
  kontakWa: string;
  alamatSekretariat: string;
  koordinat: string;
  potensiUtama: string;
  masalahUtama: string;
  apbgTahunan: string;
  perangkat: PerangkatGampong[];
  bumg: BumgProfile;
  siagaHukumSub: SiagaHukumSubStatus;
  subExpiresAt: string;
  paketBulan: 3 | 6 | 12 | 0;
  newsApprovedCount: number;
}

export type BeritaJenis =
  | 'Musyawarah'
  | 'Pembangunan'
  | 'Sosial & Kesehatan'
  | 'Ekonomi BUMG'
  | 'Pendidikan';

export interface BeritaItem {
  id: string;
  gampongId: string;
  gampongNama: string;
  kecamatan: string;
  jenis: BeritaJenis;
  judul: string;
  ringkasan: string;
  isi: string;
  jawaban5W1H: {
    apa: string;
    kapan: string;
    diMana: string;
    siapa: string;
    hasil: string;
  };
  fotoUrl: string;
  status: 'Menunggu Pemeriksaan' | 'Terbit' | 'Ditolak';
  sorotan: boolean;
  createdAt: string;
  authorRole: string;
}

export type LegalCategory =
  | 'Panggilan APH'
  | 'Temuan Inspektorat / BPK'
  | 'Tata Kelola & Pengadaan'
  | 'BUMG & Aset'
  | 'Batas Tanah & Konflik BPD'
  | 'Urusan Pribadi';

export type LegalSeverity = 'Darurat' | 'Tinggi' | 'Biasa' | 'Ditolak otomatis';

export interface LegalDocumentItem {
  nama: string;
  terunggah: boolean;
}

export interface LegalCase {
  id: string;
  nomorKasus: string;
  gampongId: string;
  gampongNama: string;
  kategori: LegalCategory;
  tingkat: LegalSeverity;
  alasanTolak?: string;
  ringkasanRahasia: string;
  tenggatHari?: number;
  dokumenWajib: LegalDocumentItem[];
  advokatId: string;
  advokatNama: string;
  batasTanggapanJam: number;
  status: 'Menunggu' | 'Ditugaskan' | 'Dalam Penanganan' | 'Dieskalasi' | 'Selesai' | 'Ditolak';
  catatanAdvokat: { waktu: string; penulis: string; isi: string }[];
  createdAt: string;
  escalatedCount: number;
}

export interface AdvokatMitra {
  id: string;
  nama: string;
  spesialisasi: LegalCategory[];
  bebanAktif: number;
  kontakWa: string;
}

export interface SunatWave {
  id: string;
  nama: string;
  tanggal: string;
  lokasi: string;
  kuotaMinimal: number;
  kuotaMaksimal: number;
  biayaRiilPerAnak: number;
  iuranWarga: number;
  sponsorId: string;
  sponsorNama: string;
  status: 'Terbuka' | 'Kuota Tercapai - Menunggu Bayar' | 'Jadwal Dikunci' | 'Selesai';
}

export interface SunatRegistration {
  id: string;
  gelombangId: string;
  namaAnak: string;
  usia: number;
  nikAnak: string;
  namaWali: string;
  noWaWali: string;
  asalGampong: string;
  persetujuanWali: boolean;
  statusBayar: 'Menunggu Kuota' | 'Tagihan Keluar' | 'Lunas';
  nomorAntre: string;
  kodeTiketWa: string;
  createdAt: string;
  browserReceiptHash?: string;
}

export type SunatReceipt = Pick<SunatRegistration, 'id' | 'gelombangId' | 'namaAnak' | 'nomorAntre' | 'kodeTiketWa' | 'statusBayar'>;

export interface HealthRegistration {
  id: string;
  gelombangId: string;
  nama: string;
  asalGampong: string;
  whatsapp: string;
}

export interface ScholarshipInfo {
  id: string;
  nama: string;
  penyelenggara: string;
  jenjang: 'Santri Dayah' | 'SMA/MA' | 'Mahasiswa S1' | 'Tahfidz';
  tautanResmi: string;
  sumberResmi: string;
  tenggat: string;
  deskripsi: string;
}

export interface ScholarshipApplication {
  id: string;
  beasiswaId: string;
  beasiswaNama: string;
  namaPelajar: string;
  asalGampong: string;
  kontakWa: string;
  statusBerkas: 'Menunggu Pendamping' | 'Review Berkas' | 'Siap Kirim' | 'Selesai';
  pendampingNama: string;
  catatan: string;
  createdAt: string;
}

export type CalendarCategory = 'Hari Besar' | 'Momen Sensitif' | 'Acara Gampong' | 'Agenda Yayasan';

export interface CalendarEventItem {
  id: string;
  tanggal: string;
  judul: string;
  kategori: CalendarCategory;
  gampongId?: string;
  gampongNama?: string;
  lokasi: string;
  catatan: string;
  publik?: boolean;
}

export interface HumanisActivity {
  id: string;
  judul: string;
  penyelenggara: string;
  gampongId?: string;
  sponsorId: string;
  sponsorNama: string;
  tanggal: string;
  lokasi: string;
  kuotaRelawan: number;
  kuotaPenerima: number;
  deskripsi: string;
  fotoLaporan: string;
  laporanRingkas: string;
  status: 'Dibuka' | 'Berlangsung' | 'Selesai';
  pendaftar: { nama: string; peran: 'Relawan' | 'Penerima'; wa: string; asalGampong?: string }[];
}

export interface FinanceTransaction {
  id: string;
  kodeProgram: 'SH-SUB' | 'SNT-REG' | 'SPN-SUB' | 'BUMG-AST' | 'HUM-SPN';
  programNama: string;
  pembayar: string;
  metode: 'QRIS' | 'Virtual Account' | 'Hibah Sponsor';
  nominal: number;
  subsidiSponsor: number;
  sponsorNama?: string;
  status: 'menunggu' | 'lunas' | 'gagal' | 'dikembalikan';
  tanggal: string;
}

export interface SponsorItem {
  id: string;
  nama: string;
  bidang: string;
  programDidanai: string[];
  totalKontribusi: number;
  logoInisial: string;
}

export interface AuditLogItem {
  id: string;
  waktu: string;
  aktor: string;
  peranAktor: string;
  aksi: string;
  target: string;
  detail: string;
}

export interface ProgramPlanDraft {
  id: string;
  gampongId: string;
  tahun: string;
  tahapAktif: number;
  hasilMusyawarah: string;
  prioritasRkpg: string;
  paguApbg: string;
  tanggalTarget: string;
  rekomendasiDipilih: string[];
  updatedAt: string;
}

export interface PlatformState {
  gampongs: Gampong[];
  news: BeritaItem[];
  legalCases: LegalCase[];
  advokats: AdvokatMitra[];
  sunatWaves: SunatWave[];
  sunatRegistrations: SunatRegistration[];
  healthRegistrations: HealthRegistration[];
  scholarships: ScholarshipInfo[];
  scholarshipApplications: ScholarshipApplication[];
  calendarEvents: CalendarEventItem[];
  humanisActivities: HumanisActivity[];
  transactions: FinanceTransaction[];
  sponsors: SponsorItem[];
  auditLogs: AuditLogItem[];
  programPlans: ProgramPlanDraft[];
  publicStats?: {
    sunat: Record<string, number>;
    beasiswa: number;
    humanis: Record<string, { relawan: number; penerima: number }>;
    kasus: number;
    kasusSelesai: number;
    advokat: number;
  };
  ownerDecisions: {
    wilayahLayanan: 'Aceh Barat (322 Gampong)' | 'Seluruh Aceh';
    statusProgramTambahan: 'Gratis untuk gampong terverifikasi' | 'Ikut terkunci bersama Siaga Hukum';
    namaResmiDomain: string;
  };
}

export type AdminRole = 'admin_induk' | 'admin_program' | 'mitra_advokat';

export type GampongRole = 'keuchik' | 'operator';
export type PortalRole = AdminRole | GampongRole;
export type WargaService = 'sunat' | 'kesehatan' | 'beasiswa' | 'humanis';

export interface PortalIdentity {
  username: string;
  role: PortalRole;
  gampongId?: string;
  advokatId?: string;
}

export interface PortalSession extends PortalIdentity {
  expiresAt: number;
  issuedAt: number;
}

export type AdminSession = PortalSession & { role: AdminRole };

export function isAdminRole(role: PortalRole): role is AdminRole {
  return role === 'admin_induk' || role === 'admin_program' || role === 'mitra_advokat';
}

export function isGampongRole(role: PortalRole): role is GampongRole {
  return role === 'keuchik' || role === 'operator';
}

