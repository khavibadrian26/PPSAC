# Rencana Pengembangan Lanjutan: Pengalaman Publik Super Simpel dengan Mesin Layanan Canggih
**Platform:** Website Tersistem Yayasan Pemuda Santri (Aceh Barat)  
**Prinsip Utama:** *"Sederhana di Depan untuk Publik, Canggih & Otomatis di Belakang untuk Kemudahan Layanan"*  
**Dokumen Terkait:** [01-AUDIT-DAN-RENCANA-PERBAIKAN-SISTEM.md](file:///c:/Users/Digitalisasi/Downloads/PPSAC-main/PPSAC-main/docs/01-AUDIT-DAN-RENCANA-PERBAIKAN-SISTEM.md)

---

## 1. Filosofi Desain: Memindahkan Kompleksitas dari Pengguna ke Sistem

Saat ini, website Yayasan Pemuda Santri masih **mengekspos kompleksitas internal organisasi langsung ke publik**: pengunjung awam disambut tombol *"Masuk Portal"* yang memunculkan 4 wilayah & 7 peran sistem, halaman program berisi simulator teknis (*"Inspektor Halaman Gampong"*, *"Uji Mesin Rekomendasi"*), dan formulir panjang yang penuh istilah birokratis (`APH`, `LHP`, `RKPG`, `APBG`, `BPD`, `VA`, `Sunat Cauter`).

Pengembangan lanjutan harus membalik pendekatan tersebut secara total:

> **Aturan Emas:**
> 1. **Warga umum tidak perlu paham struktur portal, tidak perlu buat akun/password, dan maksimal 3 langkah untuk menyelesaikan layanan.**
> 2. **Keuchik & Operator Gampong bekerja lewat alur terpandu (atau langsung dari WhatsApp) tanpa harus mengerti istilah teknis.**
> 3. **Seluruh kerumitan** — autentikasi OTP, enkripsi kasus hukum, pemilahan SLA advokat, validasi kuota & tagihan QRIS, kompresi foto, transkripsi pesan suara menjadi berita, notifikasi WhatsApp otomatis, hingga laporan sponsor PDF — **dikerjakan sepenuhnya oleh mesin backend di balik layar.**

### Perbandingan Pengalaman Pengguna (*Before vs After*)

| Aspek | Kondisi Saat Ini (*Before*) | Target Pengembangan (*After*) |
|---|---|---|
| **Halaman Beranda** | Brosur panjang; layanan warga terkubur ~1.800px di bawah; CTA utama `"Masuk Portal"` membingungkan. | **Beranda *Service-First***: 6 kartu layanan langsung terlihat di layar pertama HP (*Daftar Sunat, Bantuan Beasiswa, Aksi Sosial, Produk Gampong, Cari Gampong, Lacak Tiket*). |
| **Akses Layanan Warga** | Harus buka `PortalSwitchModal` → pilih `"Akun Warga"` → semua data warga lain terlihat bercampur. | **Tanpa Akun & Tanpa Login:** Daftar langsung lewat *Wizard* 3 langkah → terima **Kode Tiket + Tautan Otomatis via WhatsApp** untuk lacak status & bayar QRIS privat. |
| **Akses Aparatur Gampong** | Dropdown bebas tanpa login; 10 tab sidebar setinggi 550px di atas konten mobile. | **Login 1-Langkah via OTP WhatsApp** (otomatis mengenali gampong & jabatan dari SK terverifikasi); navigasi mobile diringkas menjadi **4 menu bawah** (*Beranda, Konten, Program, Siaga Hukum*). |
| **Menulis Berita Gampong** | Operator isi 11 kolom di 1 halaman panjang; foto tidak bisa diunggah dari HP. | **2 Jalur Ultra-Simpel:** (a) *Wizard* 3 langkah di HP (unggah foto kamera → ketik/rekam suara → AI rapikan → terbit), atau (b) **Kirim Foto + Voice Note ke Bot WhatsApp Yayasan** → AI otomatis menyusun berita 5W1H & kirim tautan persetujuan 1 ketuk! |
| **Pengajuan Siaga Hukum** | Form kaku beristilah teknis, centang SOP palsu, tanpa kepastian respons. | **Alur Triase Empatik:** Pertanyaan pembuka *"Apakah ada panggilan Polisi/Jaksa kurang dari 3 hari?"* → jalur darurat dengan jaminan SLA 4 jam + jepret foto surat panggilan langsung dari kamera HP + ruang obrolan privat terenkripsi dengan advokat. |
| **Belanja Produk BUMG & Cari Gampong** | Hanya katalog statis tanpa tombol beli; hanya 4 gampong tersedia. | **Direktori Penuh 322 Gampong / 12 Kecamatan** dengan pencarian instan, tombol 1-ketuk **"Pesan via WhatsApp BUMG"** & **"Buka Rute Google Maps"**. |
| **Panel Pengelola Yayasan** | Banyak menu tanpa tabel data, tanpa pencarian, tanpa notifikasi, tanpa otomasi. | **Command Center Otomatis:** Antrean prioritas real-time ber-SLA, *outbox* WhatsApp otomatis, rekonsiliasi pembayaran webhook, *workbench* moderasi & verifikasi, serta generator **Laporan Dampak Sponsor (PDF)** dalam 1 klik. |

---

## 2. Arsitektur Informasi Publik yang Disederhanakan

### 2.1 Struktur Navigasi Utama (Maksimal 5 Item Bersih)
Hapus total `PortalSwitchModal` dari pengalaman publik dan pisahkan pintu masuk berdasarkan kebutuhan nyata:

```mermaid
flowchart TD
    Home["Beranda Publik\n(Service-First Hub · < 300 KB)"]
    Home --> S1["1. Layanan Warga\n(Sunat · Beasiswa · Aksi Sosial · Cek Kesehatan)"]
    Home --> S2["2. Lacak Tiket Saya\n(Kode Tiket + 4 Digit WA · Tanpa Login)"]
    Home --> S3["3. Cari Gampong & Produk BUMG\n(322 Gampong · 12 Kecamatan)"]
    Home --> S4["4. Berita & Agenda\n(Berita Gampong + Kalender Terpadu)"]
    Home --> S5["5. Tentang & Dampak\n(Transparansi Program · Sponsor · Hubungi WA)"]

    GampongBtn["Masuk Perangkat Gampong\n(Tombol kecil di pojok atas / footer)\nLogin OTP WhatsApp"] --> GP["Portal Gampong\n(Keuchik & Operator Terverifikasi)"]
    AdminUrl["URL Khusus /admin\n(Tidak ditampilkan di menu publik)\nLogin Akun Individual + 2FA"] --> AP["Panel Pengelola & Advokat"]
```

### 2.2 Tata Letak Beranda Publik (*Above-the-Fold* di Layar HP 360px)
1. **Header Ringkas:** Logo Yayasan Pemuda Santri + tombol besar **`Lacak Tiket`** + menu burger ringkas.
2. **Sapaan Singkat + 6 Kartu Aksi Cepat (Grid 2×3 di HP, 3×2 di Desktop):**
   - **Sunat Modern Bersubsidi** — *"Cukup Rp 500 rb · Kuota terbatas"* → langsung ke Wizard Daftar Sunat.
   - **Bantuan Berkas Beasiswa** — *"Santri, SMA, & Mahasiswa"* → langsung ke Pencarian & Wizard Beasiswa.
   - **Ikut Aksi Sosial (Humanis)** — *"Jadi relawan atau daftar penerima"* → langsung ke Kegiatan Dibuka.
   - **Produk Gampong (BUMG)** — *"Belanja langsung via WA gampong"* → langsung ke Etalase BUMG.
   - **Cari Gampong Saya** — *Kolom ketik cepat 322 gampong Aceh Barat* → langsung ke `/gampong/[slug]`.
   - **Lacak Status Pendaftaran** — *"Punya kode tiket? Cek antrean & bayar di sini"* → langsung ke Lacak Tiket.
3. **Pita Dampak Nyata (Data Asli Tanpa Offset Fiktif):** Jumlah gampong aktif, anak tersunat, pelajar didampingi, berita terbit — terhubung langsung dari agregasi database.
4. **Berita Terbaru Gampong (Sorotan + 3 Terbaru Tanpa Duplikat)** dengan tombol bagikan langsung ke WhatsApp.
5. **Info Ringkas 8 Program & Sponsor** + tombol **Chat Sekretariat via WhatsApp** (bukan form kontak palsu).
6. **Footer:** Tautan cepat + pintu masuk khusus **`Masuk Perangkat Gampong (Keuchik / Operator)`**. *(Pintu Admin & Advokat dipindahkan ke rute khusus `/admin` agar tidak membingungkan publik dan memperkecil permukaan serangan).*

### 2.3 Panduan Penyederhanaan Bahasa & Kearifan Lokal Aceh

| Istilah Lama (Membingungkan / Teknis) | Pengganti Baru (Ramah Publik & Sesuai Konteks Aceh) |
|---|---|
| `Masuk Portal` / `Pilih Wilayah Akses Platform` | `Lacak Tiket Warga` & `Masuk Perangkat Gampong` |
| `Sunat Cauter Kolektif Tanpa Beban Penuh` | `Sunat Modern Bersubsidi (Cukup Rp 500.000)` |
| `Bayar QRIS Rp500rb` / `VA` | `Bayar Pakai QRIS` / `Transfer Bank (Virtual Account)` |
| `Kuota minimal gelombang` / `Tagihan Keluar` | `Menunggu peserta cukup (8 dari 10 anak)` / `Siap Dibayar` |
| `Buka /gampong/suak-ribee` | `Lihat Profil Gampong Suak Ribee` |
| `Pratinjau Bagikan WA` | `Bagikan ke WhatsApp` (langsung membuka WhatsApp + salin tautan) |
| `Batas Tanah & Konflik BPD` | `Sengketa Batas Tanah & Tuha Peut` |
| `Panggilan APH` / `Tindak Lanjut LHP` | `Panggilan Polisi / Jaksa (APH)` / `Temuan Audit Inspektorat & BPK` |
| `SOP Otomatis` / `Pemilahan Kasus Otomatis` | `Dokumen Wajib Pendampingan` / `Penugasan Advokat Cepat` |
| `RKPG` / `APBG` (tanpa penjelasan) | `Rencana Kerja Gampong (RKPG)` / `Anggaran Gampong (APBG)` |
| `Inspektor Halaman Gampong` / `Uji Mesin...` | Pindahkan alat teknis ke Portal Gampong; halaman publik cukup jelaskan **Manfaat, Syarat, dan Cara Ikut**. |

---

## 3. Desain Ulang Pengalaman per Persona (Sederhana di Depan)

### 3.1 Persona 1: Warga Umum (Orang Tua, Pelajar/Santri, Relawan)
**Target Waktu Selesai:** < 90 detik dari buka situs hingga mendapat tiket di WhatsApp.

1. **Wizard Pendaftaran Sunat & Cek Kesehatan (3 Langkah Ringkas):**
   - **Langkah 1 — Pilih Jadwal & Lokasi:** Kartu jadwal menampilkan tanggal, lokasi, sisa kuota dengan bahasa mudah (*"Tersisa 4 kursi lagi — segera dibuka pembayaran"*), dan tombol pilih besar (min. 48px).
   - **Langkah 2 — Data Anak & Orang Tua:** Input ukuran 16px, *numeric keypad* untuk NIK 16 digit (validasi otomatis real-time), *tel keypad* untuk nomor WA, serta *searchable combobox* berisi seluruh **322 gampong & 12 kecamatan Aceh Barat** (plus opsi ketik manual jika dari luar wilayah).
   - **Langkah 3 — Persetujuan & Tiket Instan:** Centang persetujuan wali → tampil **Kartu Tiket Digital** (`SNT-2026-014`) + pesan otomatis terkirim ke WhatsApp wali berisi kode tiket & *magic link* pemantauan.
   - **Alur Pembayaran Otomatis Tanpa Bingung:** Saat kuota minimal tercapai, backend otomatis mengirim pesan WA ke seluruh pendaftar berisi tautan pembayaran QRIS/VA resmi. Setelah dibayar, webhook otomatis mengunci nomor antre & mengirim **Kartu Antrean Digital + Pengingat H-1** ke WA wali.
   - **Tambahan Fitur Cek Kesehatan:** Tambahkan opsi pendaftaran sesi **Cek Kesehatan Gratis/Bersubsidi** (tensi, gula darah, konsultasi dasar) dalam alur gelombang yang sama sesuai amanat PDF Hal. 3.
2. **Alur Beasiswa "Tanya & Dampingi":**
   - Filter sederhana (*Santri Dayah*, *SMA/MA*, *Mahasiswa*, *Tahfidz*) dengan penanda tenggat yang ramah (*"Ditutup 12 hari lagi"* — selalu dalam zona waktu WIB).
   - Daftar pendampingan cukup isi 4 data (Nama, Sekolah/Dayah, Gampong, WA) → sistem otomatis mengirim **Daftar Ceklis Berkas via WhatsApp** + menghubungkan dengan pendamping yang ditugaskan.
   - Warga bisa unggah foto berkas langsung dari *magic link* WA dan melihat progres berkas (*Menunggu → Dicek Pendamping → Siap Kirim → Selesai*) secara privat tanpa orang lain bisa melihat.
3. **Lacak Status Layanan (Pengganti `WargaPortal` Terbuka):**
   - Satu halaman bersih: masukkan **Kode Tiket** + **4 digit terakhir nomor WA** (atau klik tautan dari WA).
   - Menampilkan *timeline* visual sederhana (4 titik status), tombol bayar QRIS bila tagihan aktif, catatan pendamping, dan tombol *"Butuh Bantuan? Chat Admin via WA"*.
   - **Privasi 100% Terjaga:** Tidak ada lagi daftar nama anak, NIK, catatan pelajar, atau nama penerima bantuan yang terlihat oleh warga lain.
4. **Etalase BUMG & Profil 322 Gampong:**
   - Setiap kartu produk BUMG memiliki tombol langsung **"Pesan via WhatsApp BUMG"** (membuka `wa.me` dengan pesan otomatis: *"Assalamu'alaikum, saya ingin pesan [Nama Produk] dari [Nama BUMG]..."*).
   - Halaman `/gampong/[slug]` menampilkan tombol aksi cepat: **Hubungi Sekretariat (WA)**, **Petunjuk Arah (Google Maps)**, **Berita Terbaru**, **Agenda Gampong**, **Laporan Aksi Humanis**, dan **Etalase BUMG** (bagian kosong otomatis disembunyikan sesuai PDF Hal. 5).

### 3.2 Persona 2: Keuchik & Operator Gampong (HP Android Menengah/Sinyal Terbatas)
**Target:** Aparatur yang tidak terbiasa dengan komputer tetap bisa mengelola profil, berita, program, dan kasus hukum dari HP tanpa pelatihan panjang.

1. **Login Tanpa Password (OTP WhatsApp Terikat SK):**
   - Keuchik/Operator cukup ketik nomor WA terdaftar → terima kode OTP 6 digit di WhatsApp → otomatis masuk ke gampongnya dengan hak akses sesuai jabatan (Keuchik melihat Siaga Hukum & Langganan; Operator hanya melihat Konten & Administrasi Umum).
2. **Navigasi Mobile 4-Grup (Pengganti 10 Tab Sidebar Vertikal):**
   - **Beranda:** Status SK, progres kelengkapan profil (klik langsung melompat ke bagian yang kurang), tugas cepat hari ini, dan banner status langganan jika mendekati habis.
   - **Konten Gampong:** Profil & Struktur Perangkat/Tuha Peut (lengkap agar bisa 100%), Tulis Berita AI, Kalender Gampong.
   - **Program & Ekonomi:** Penyusunan Program (RKPG/APBG), Etalase & Pendampingan BUMG, Aksi Humanis Gampong.
   - **Siaga Hukum (Khusus Keuchik):** Pengajuan Kasus, Ruang Obrolan Privat Advokat, Langganan & Riwayat Kuitansi/Invoice PDF.
3. **Tulis Berita Super Mudah (Web Wizard + Jalur WhatsApp *Voice Note*):**
   - **Di Web (3 Langkah):** (1) Ambil/pilih foto dari galeri HP (otomatis terpotong 16:9 & terkompresi <300 KB) → (2) Jawab 5 pertanyaan pendek (atau tekan tombol mikrofon *speech-to-text*) → (3) AI menyusun draf berita + tombol *"Kembalikan Teks Sebelumnya"* (undo) → Kirim → 1-ketuk **"Bagikan ke Grup WA Gampong"**.
   - **Di WhatsApp (Tanpa Buka Website — Realisasi PDF Hal. 5):** Operator cukup kirim 1–3 foto + *voice note* menceritakan kegiatan ke nomor WhatsApp Resmi Yayasan → mesin backend mentranskripsi audio (Gemini/Whisper), menyusun draf berita 5W1H, dan membalas WA operator dengan pratinjau + tombol *"Ketik YA untuk kirim moderasi"*.
4. **Siaga Hukum Ramah Keuchik (Cepat Saat Panik):**
   - Tampilan pembuka sangat jelas: tombol merah besar **"DARURAT — Ada Panggilan Polisi / Jaksa / Tenggat < 3 Hari"** (menampilkan komitmen *"Advokat menanggapi maksimal 4 jam"*) vs pilihan konsultasi rutin (Temuan Inspektorat/BPK, Pengadaan, BUMG/Aset, Sengketa Tanah & Tuha Peut).
   - Slot unggah dokumen wajib berbasis kamera HP (PDF/JPG langsung terenkripsi), bukan sekadar centang manual.
   - Ruang penanganan berbentuk *chat timeline* privat antara Keuchik dan Advokat dengan notifikasi WA dua arah.
5. **Penyusunan Program (RKPG/APBG) yang Benar-Benar Berguna:**
   - *Auto-save* draf lokal di HP agar sinyal putus tidak menghilangkan ketikan.
   - Langkah 4 menghasilkan **dokumen templat nyata siap unduh (PDF / DOCX)** (Berita Acara Musyawarah, Draf RKPG, Ringkasan Pagu APBG) yang otomatis terisi nama gampong, nama keuchik, dan data profil!
   - Langkah 6 (**Mesin Rekomendasi Nyata**) mencocokkan tag `potensiUtama`, `masalahUtama`, `apbgTahunan`, dan jadwal kalender untuk memberi saran program terukur (misal masalah irigasi/banjir → rekomendasi drainase padat karya; potensi pertanian/perikanan → penguatan unit BUMG + jadwal panen bebas bentrok).

---

## 4. Arsitektur Backend Canggih (*Complex Back-End Engine*)

Agar tampilan depan tetap seringan mungkin dan semudah mungkin dipakai publik, seluruh kecerdasan operasional dipindahkan ke arsitektur backend modular berikut:

```mermaid
flowchart TB
    subgraph Client["Lapisan Klien (Ringan & Modular · Code-Split)"]
        Pub["Web Publik & Wizard Warga\n(< 300 KB · PWA Offline Draft)"]
        Gam["Portal Gampong\n(Keuchik & Operator · Mobile-First)"]
        Adm["Panel Pengelola & Advokat\n(/admin · Command Center)"]
    end

    subgraph Edge["Gateway, Keamanan & SEO"]
        API["Express / Fastify Modular API\n(Zod Validation · RBAC · Rate Limit · Helmet)"]
        SSR["Dynamic OG Meta Renderer\n(Pratinjau WA untuk /berita/:id & /gampong/:slug)"]
    end

    subgraph Core["Mesin Otomasi Backend & Worker (BullMQ / Cron)"]
        WABot["WhatsApp Orchestrator\n(OTP · Tiket · Reminder · Voice-Note-to-News)"]
        PayEng["Payment Engine\n(QRIS/VA Midtrans/Xendit · Webhook · Auto-Ledger)"]
        SLAEng["Legal SLA & Triage Engine\n(Auto-Assign · Stopwatch 4j/24j/48j · Auto-Escalate)"]
        SubEng["Subscription Lifecycle Job\n(H-7 Alert · 7d Grace · Auto-Lock)"]
        MediaEng["Media & Document Pipeline\n(WebP/AVIF Crop · PDF Generator · Signed URL)"]
        AIEng["AI Service Layer\n(Gemini Configurable Model · Guardrails · Quota Cap)"]
    end

    subgraph Data["Lapisan Data & Penyimpanan Persisten"]
        DB[("PostgreSQL\n(15+ Tabel Relasional · Field-Level Encryption · Daily Backup)")]
        Cache[("Redis\n(Session · OTP · Rate-Limit · Job Queue)")]
        Obj[("Object Storage S3/R2/GCS\n(Foto Publik WebP & Dokumen Rahasia Privat)")]
    end

    Pub & Gam & Adm --> API
    Pub -. "Crawler WA/Google" .-> SSR
    API --> WABot & PayEng & SLAEng & SubEng & MediaEng & AIEng
    SSR --> DB
    WABot & PayEng & SLAEng & SubEng & MediaEng --> DB & Cache
    MediaEng --> Obj
```

### 6 Mesin Otomasi Utama di Belakang Layar

1. **Mesin 1 — *WhatsApp Orchestration Hub* (Tulang Punggung Kemudahan Publik)**
   - **Outbox Queue Berkeandalan Tinggi:** Setiap pesan WA (OTP, tiket sunat, tagihan QRIS, pengingat H-7 langganan, panggilan darurat ke advokat, pembaruan berkas beasiswa) masuk antrean dengan *retry* otomatis dan log status kirim (*sent / delivered / failed*) yang bisa dipantau admin.
   - **Inbound Bot (*Voice-Note-to-News* & Cek Status):** Webhook WhatsApp menerima pesan suara + foto dari nomor operator gampong terdaftar → transkripsi + susun 5W1H via AI → kirim draf konfirmasi. Warga juga bisa ketik `CEK SNT-2026-014` langsung di WA untuk cek status tanpa membuka browser!
   - **Mode Fallback Hemat Biaya:** Jika kuota WA Business API belum aktif pada tahap awal, sistem tetap menyediakan tautan `wa.me` terisi otomatis (*one-click send*) di panel admin agar operasional tidak terhambat.

2. **Mesin 2 — *Payment Gateway & Auto-Reconciliation Engine***
   - Mendukung **QRIS Dinamis** & **Virtual Account (Bank Aceh / BSI / BRI / Mandiri)** melalui aggregator resmi Indonesia (Midtrans / Xendit / DOKU).
   - **Otomasi Penuh:**
     - Gelombang sunat mencapai `kuotaMinimal` → otomatis menerbitkan invoice untuk seluruh pendaftar gelombang + kirim tautan bayar via WA.
     - Webhook `settlement` masuk → validasi tanda tangan kriptografi → kunci transaksi `lunas` (idempoten, anti bayar ganda) → catat otomatis porsi iuran warga & subsidi sponsor di Buku Kas Pusat → buka gembok Siaga Hukum atau terbitkan nomor antre & tiket WA sunat.
   - **Rekonsiliasi Manual Terkontrol:** Admin Induk / Admin Keuangan dapat memverifikasi pembayaran tunai/transfer manual (dengan bukti foto & catatan audit) serta memproses status `dikembalikan` (*refund*).

3. **Mesin 3 — *Legal Triage, SLA Stopwatch & Auto-Escalation Engine***
   - Setiap kasus baru dicatat dengan *timestamp* UTC/WIB presisi (`created_at`, `sla_deadline_at`) dan **enkripsi *field-level*** (`ringkasan_rahasia`, `catatan_advokat`, URL dokumen bertanda tangan sementara).
   - Penugasan otomatis berdasarkan **spesialisasi cocok + ketersediaan (tidak sedang cuti) + beban aktif terendah**.
   - **Worker SLA (jalan tiap 10 menit):**
     - **50% waktu SLA berlalu** (mis. jam ke-2 pada kasus Darurat 4 jam) → pengingat WA ke advokat penangan.
     - **80% waktu SLA berlalu** → peringatan mendesak ke advokat + peringatan awal ke Admin Induk (tanpa membuka isi perkara).
     - **100% SLA terlampaui tanpa respons** → sistem otomatis mengalihkan kasus ke advokat lain **dengan spesialisasi yang sama**, menurunkan beban advokat lama, menaikkan beban advokat baru, mengirim WA ke advokat baru & Admin Induk, serta mencatat riwayat audit lengkap.

4. **Mesin 4 — *Subscription & Lifecycle Scheduler***
   - Cron harian 00:05 WIB mengevaluasi seluruh gampong aktif:
     - `H-7` sebelum `subExpiresAt` → kirim pengingat WA/email + tautan perpanjangan 3/6/12 bulan ke Keuchik.
     - Melewati `subExpiresAt` → otomatis masuk `Masa tenggang` (7 hari, spanduk merah di Portal Gampong, pengingat H+1 & H+5).
     - Lewat masa tenggang 7 hari → otomatis `Terkunci` (pengajuan kasus baru diblokir, namun **kasus yang sedang berjalan tetap lanjut & dapat diakses** sesuai aturan PDF Hal. 4).
   - Menegakkan keputusan owner (`statusProgramTambahan`) secara konsisten di backend & frontend.

5. **Mesin 5 — *Media Pipeline, Dynamic OG Preview & Auto-Report Generator***
   - **Gambar Ramah 3G:** Semua unggahan foto dipotong rasio seragam (16:9 / 4:3) dan dikonversi ke WebP (2 ukuran: thumbnail 480px ~25 KB & detail 1200px ~75 KB).
   - **Dynamic OG Meta Middleware:** Saat WhatsApp, Facebook, atau Googlebot mengakses `/berita/:id`, `/gampong/:slug`, atau `/program/:slug`, server menyisipkan tag `<title>`, `og:title`, `og:description`, dan `og:image` sesuai konten asli agar tautan tampil rapi dan profesional saat dibagikan di grup WA warga!
   - **Generator PDF 1-Klik:**
     - **Laporan Dampak Sponsor (PDF/Excel):** Menghimpun total subsidi tersalurkan, jumlah anak/warga terbantu, daftar kegiatan, dan galeri foto per sponsor — siap kirim ke CSR/donatur.
     - **Manifest Hari-H Sunat (PDF):** Daftar hadir peserta, nomor antre, usia, wali, dan status lunas untuk tim medis di lapangan.
     - **Templat RKPG/APBG & Kuitansi Langganan (PDF):** Diunduh langsung oleh Keuchik/Operator.

6. **Mesin 6 — *Unified Command Center* (Panel Pengelola Canggih)**
   - **Multi-Role Granular:** `admin_induk`, `admin_keuangan` (sesuai PDF Hal. 5), `admin_program` (terbatas pada program yang ditugaskan), `mitra_advokat`, `tim_medis` (khusus daftar peserta & check-in sunat), dan `pendamping` (khusus berkas beasiswa & BUMG).
   - **Tabel Operasional Modern:** Pencarian instan, filter multi-kriteria (kecamatan, status, rentang tanggal), *pagination* sisi server, dan *bulk action* (setujui beberapa berita sekaligus, kirim pengingat WA massal).
   - **Dasbor KPI Eksekutif:** Tingkat adopsi gampong (`x / 322` per kecamatan dengan peta/bar progres), tingkat kepatuhan SLA advokat (%), arus kas & subsidi sponsor per bulan/program, serta rasio pemenuhan kuota gelombang sunat.

---

## 5. Roadmap Pengembangan Lanjutan (6 Bulan / 4 Tahap)

Roadmap ini menyelaraskan **Tahapan Bangun pada PDF Hal. 6** dengan hasil audit teknis agar tim dapat meluncurkan layanan nyata secara bertahap tanpa menumpuk risiko:

| Tahap | Rentang Waktu | Fokus Utama | Deliverable Utama |
|---|---|---|---|
| **Tahap 1 — Fondasi Aman & Beranda Simpel (MVP Pilot)** | Bulan 1–2 | Jalankan **Fase 0 & Fase 1 Perbaikan** + Redesain Beranda *Service-First* | Database PostgreSQL + enkripsi PII; login akun individual admin & OTP WA aparatur; data master 12 kecamatan & 322 gampong; Beranda baru (<300 KB, 6 kartu layanan); Halaman Profil Gampong & Berita lengkap (unggah foto HP + OG preview WA); Kalender dinamis terpadu; penutupan seluruh kebocoran keamanan. |
| **Tahap 2 — Layanan Utama Terotomatisasi** | Bulan 3–4 | Otomasi penuh 3 program inti (Siaga Hukum, Sunat & Cek Kesehatan, Beasiswa) | Wizard 3-langkah warga + **Lacak Tiket tanpa login**; integrasi Payment Gateway (QRIS/VA nyata + webhook); WhatsApp Outbox (tiket, tagihan, reminder, alert advokat); Mesin SLA 4j/24j/48j & eskalasi otomatis; Lifecycle langganan otomatis; Meja Operasional Sunat (termasuk Check-in Hari-H & Cek Kesehatan) dan Pipeline Pendampingan Beasiswa di Panel Pengelola. |
| **Tahap 3 — Pengembangan Ekosistem & WhatsApp Bot** | Bulan 5 | Pemberdayaan Gampong, BUMG, Humanis & kemudahan tingkat lanjut | **WhatsApp *Voice-Note-to-News* Bot** untuk operator desa; Penyusunan Program (unduh templat PDF/DOCX + mesin rekomendasi berbasis data profil gampong); Etalase BUMG 1-tap order WA + manajemen pendampingan; Program Humanis terintegrasi di halaman gampong; **Generator Laporan Dampak Sponsor (PDF)** & Dasbor Dampak Publik real-time. |
| **Tahap 4 — Skala Penuh, PWA & Analitik Wilayah** | Bulan 6 | Ketangguhan jaringan desa & kesiapan ekspansi seluruh Aceh | Dukungan **PWA (*Progressive Web App*)** + *offline-first draft* & antrean sinkronisasi saat sinyal kembali; peta sebaran adopsi 322 gampong Aceh Barat (dan siap multi-kabupaten jika ekspansi *Seluruh Aceh* disetujui); peran `tim_medis` & `admin_keuangan` terpisah; audit penetrasi keamanan (*pentest*) sebelum peluncuran kabupaten. |

---

## 6. Indikator Keberhasilan (KPI Target)

| Kategori | Indikator | Kondisi Saat Ini | Target Pasca-Pengembangan |
|---|---|---|---|
| **Kesederhanaan Publik** | Jumlah klik dari Beranda ke Form Daftar Sunat / Beasiswa | 2–3 klik + scroll ~1.800px | **1 klik langsung** (di layar pertama) |
| **Kesederhanaan Publik** | Waktu penyelesaian pendaftaran warga di HP | Tidak terukur (form panjang, error diam) | **< 90 detik** (Wizard 3 langkah) |
| **Kesederhanaan Aparatur** | Waktu publikasi berita kegiatan gampong | ~10–15 menit (11 kolom, tanpa unggah foto) | **< 2 menit** (atau < 60 detik via *Voice Note* WA) |
| **Performa Sinyal Lemah** | Total ukuran muat awal Beranda (termasuk gambar) | **~4,5 MB** (4,02 MB gambar + 1 bundel JS) | **< 300 KB** (hemat > 90%, muat < 3 detik di 3G) |
| **Keamanan & Privasi** | Kebocoran PII warga/anak & isi kasus hukum di endpoint publik | Kritis (bocor di 2 endpoint & sandi tunggal) | **0 kebocoran** (enkripsi at-rest + RBAC + audit rutin) |
| **Keandalan Layanan** | Kepatuhan waktu tanggap kasus hukum Darurat (<= 4 jam) | Tidak terukur | **>= 95%** terpantau stopwatch SLA & eskalasi otomatis |
| **Cakupan Wilayah** | Ketersediaan gampong & kecamatan di seluruh form | 4 gampong / 9 kecamatan | **322 gampong / 12 kecamatan** Aceh Barat (siap ekspansi Aceh) |

---

## 7. Daftar Keputusan Owner yang Perlu Difinalisasi Sebelum Eksekusi

Melengkapi **Bagian 9 Dokumen Kerangka Konsep (PDF Hal. 6)**, keputusan berikut perlu dikunci agar pengembangan tidak bolak-balik:

1. **Wilayah Layanan Awal (PDF Hal. 6):** Tetap fokus **Aceh Barat (322 Gampong / 12 Kecamatan)** pada Tahap 1–3, namun struktur database sejak awal sudah memakai tabel `kabupaten → kecamatan → gampong` agar siap diperluas ke **Seluruh Aceh** tanpa migrasi ulang.
2. **Kebijakan Akses Program Tambahan (PDF Hal. 6):** Putuskan apakah Penyusunan Program, Humanis, dan BUMG **Gratis bagi gampong terverifikasi SK** *(direkomendasikan untuk mempercepat adopsi 322 gampong)* atau **Ikut terkunci bersama langganan Siaga Hukum**.
3. **Nama Resmi & Domain Produksi (PDF Hal. 6):** Tentukan domain final (mis. `pemudasantri.or.id`) beserta alamat email resmi & nomor WhatsApp khusus Sekretariat/Bot Yayasan.
4. **Pemilihan Penyedia Layanan Eksternal (Biaya Berjalan — PDF Hal. 5):**
   - **Payment Gateway:** Midtrans / Xendit / kerja sama langsung Bank Aceh Syariah (untuk QRIS & VA atas nama rekening Yayasan).
   - **WhatsApp Gateway:** WhatsApp Business Cloud API (Meta langsung, biaya per percakapan paling resmi & aman) atau BSP lokal Indonesia.
   - **Hosting & Database:** VPS/Cloud Run region Singapura (`asia-southeast1`) + Managed PostgreSQL + Cloudflare R2/GCS (latensi rendah ke Aceh, cadangan harian otomatis).
5. **Ruang Lingkup Program 2 ("Cek Kesehatan & Sunat Cauter"):** Konfirmasi apakah layanan **Cek Kesehatan** akan memiliki jadwal/pendaftaran tersendiri di samping Sunat, atau merupakan paket pemeriksaan pra-sunat di lokasi gelombang yang sama.
6. **Prosedur Verifikasi SK & Pergantian Keuchik:** Tentukan format dokumen wajib yang diunggah (scan/foto SK Bupati/Keuchik + surat penunjukan Operator) dan alur persetujuan saat terjadi pergantian perangkat desa agar pencabutan sesi lama berjalan tertib.
