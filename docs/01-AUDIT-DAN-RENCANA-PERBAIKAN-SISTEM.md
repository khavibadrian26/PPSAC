# Hasil Audit Keseluruhan & Rencana Perbaikan Sistem
**Platform:** Website Tersistem Yayasan Pemuda Santri (Aceh Barat)  
**Basis Kode Diaudit:** `PPSAC-main/` (React 19 + Vite 8 + Express 4 + TypeScript + Tailwind CSS v4 + `@google/genai`)  
**Dokumen Acuan:** `public/assets/aistudio/Kerangka_Konsep_Website_Pemuda_Santri_e6de0678.pdf`  
**Status Audit:** Read-only (tidak ada perubahan kode sumber yang dilakukan)

---

## 1. Ringkasan Eksekutif

Platform Yayasan Pemuda Santri telah memiliki **prototipe antarmuka yang cukup menyeluruh** untuk menggambarkan visi 8 program terpadu (Siaga Hukum, Cek Kesehatan & Sunat Cauter, Pendidikan & Beasiswa, Gampong Cerdas Digital, Penyusunan Program Gampong, Kalender Kegiatan, Program Humanis, dan Pendampingan BUMG). Namun, dari sisi **arsitektur produksi, keamanan, privasi data (UU PDP), persistensi data, keandalan fungsional, performa mobile sinyal lemah, serta kemudahan penggunaan publik**, aplikasi saat ini **BELUM SIAP untuk uji coba publik (*pilot*) apalagi produksi**.

### Skor Kesiapan Produksi per Dimensi

| Dimensi Audit | Skor | Status | Ringkasan Temuan Utama |
|---|---:|---|---|
| **Keamanan & Autentikasi** | 2 / 10 | Kritis (Blocker) | Portal Warga & Portal Gampong tanpa login sama sekali; 1 sandi admin membuka semua peran & semua advokat; endpoint rahasia hukum & mutasi data terbuka publik; celah *first-visit takeover* di mode `bootstrap`. |
| **Privasi Data & Kepatuhan UU PDP** | 2 / 10 | Kritis (Blocker) | Isi kasus hukum rahasia terbuka via `/api/gampong/:id/legal-cases`; `/api/state` membocorkan data anak (nama, usia, NIK tersamar sebagian, tiket), data penerima bantuan, kontak WA operator, dan seluruh buku kas termasuk harga Siaga Hukum. |
| **Persistensi Data & Backend** | 2 / 10 | Kritis (Blocker) | Data & kredensial disimpan di `/tmp/*.json` (hilang setiap restart container, gagal di Windows jika `C:\tmp` tidak ada); tidak ada database relasional; seluruh state dikirim ulang di setiap request; `PORT` hardcoded `3000`. |
| **Fungsionalitas & Kesesuaian Konsep PDF** | 5 / 10 | Perlu Perbaikan Besar | Banyak fitur inti masih simulasi/hardcoded (pembayaran QRIS/VA palsu, tiket WA palsu, form kontak palsu, kalender terkunci 2 bulan, unggah foto berita rusak, mesin rekomendasi statis, cek kesehatan belum ada, banyak *black hole* operasional di Admin Panel). |
| **UX Publik & Mobile Readiness** | 4 / 10 | Perlu Perbaikan Besar | Publik dipaksa melewati `PortalSwitchModal` 7 peran; jargon teknis/birokratis tinggi; sidebar mobile 550px di atas konten di Portal Gampong; tabel/pill kalender overflow horizontal; hanya 4 gampong (dari 322) bisa dipilih warga. |
| **Performa (Target HP Sinyal Lemah)** | 3 / 10 | Buruk | 5 gambar JPEG berukuran **4,94 MB** (Beranda memuat ~4,02 MB sekaligus); nol *code-splitting* (publik mengunduh seluruh kode AdminPanel 68 KB + GampongPortal 67 KB); tidak ada *lazy-loading* gambar; *re-render* 1 detik sekali di `AdminPanel`. |
| **SEO & Integrasi WhatsApp** | 2 / 10 | Buruk | SPA murni tanpa `<a href>`, tanpa rute `/berita/:id`, tanpa meta tag OG dinamis & tanpa `og:image` (pratinjau tautan WA gagal total meski dijanjikan di konsep). |
| **Aksesibilitas (WCAG 2.1 AA)** | 4 / 10 | Kurang | Hampir semua form tanpa `<label htmlFor>`, modal tanpa tombol `Esc`/focus trap, navigasi `<button>` bukan `<a href>`, kontras warna rendah pada `text-stone-400`/`500`, ukuran teks input 11–12px (memicu *auto-zoom* iOS). |
| **Keterpeliharaan Kode (*Maintainability*)** | 4 / 10 | Kurang | 4 berkas monolitik raksasa (`server.ts` 1.611 baris, `AdminPanel.tsx` 1.521 baris, `GampongPortal.tsx` 1.514 baris, `PublicViews.tsx` 1.117 baris); duplikasi form masif; tanpa validasi skema (Zod); nol unit/integration test; nol CI/README. |

---

## 2. Analisis Kesenjangan terhadap Dokumen Kerangka Konsep (PDF)

Perbandingan langsung antara spesifikasi pada `Kerangka_Konsep_Website_Pemuda_Santri_e6de0678.pdf` (Hal. 1–6) dengan implementasi aktual di kode sumber:

| Acuan Konsep (PDF) | Kondisi Implementasi Saat Ini | Status | Bukti Kode |
|---|---|---|---|
| **Hal. 2:** Harga Siaga Hukum tidak tampil di publik; hanya di portal gampong | **Dilanggar:** `GET /api/state` tidak menghapus `transactions`, sehingga nominal `Rp 1.650.000` & `Rp 3.000.000` dikirim ke browser publik; selain itu `PortalSwitchModal` membuka Portal Gampong dalam 1 klik tanpa login. | **Gagal / Bocor** | `server.ts:280-306`, `PortalSwitchModal.tsx:101-158` |
| **Hal. 2:** Admin induk kendali penuh akun gampong (buat, cabut, alihkan akses) | Tidak ada fitur buat akun gampong baru; Keuchik & Operator tidak memiliki akun/kredensial nyata; pengalihan akses hanya mengganti string nama tanpa mencabut sesi lama. | **Parsial** | `AdminPanel.tsx:693-791`, `server.ts:705-763` |
| **Hal. 2 & 3:** Program 2 — Cek Kesehatan & Sunat Cauter, tagihan keluar saat kuota terpenuhi, tiket dikirim lewat WA | Fitur **Cek Kesehatan tidak ada sama sekali**; pembayaran QRIS/VA hanya simulasi instan; tiket WA tidak pernah dikirim ke WA nyata; kuota pendaftaran tidak mengunci gelombang selesai/penuh. | **Simulasi** | `WargaPortal.tsx:214-443`, `server.ts:1148-1259` |
| **Hal. 3:** Program 3 — Beasiswa arsip otomatis lewat tenggat & pendampingan berkas | Arsip otomatis memakai tanggal UTC (meleset 7 jam WIB); tidak ada unggah berkas; tidak ada panel admin untuk menugaskan pendamping atau memperbarui `statusBerkas`. | **Parsial** | `formatters.ts:41-44`, `AdminPanel.tsx:1010-1081`, `server.ts:1312` |
| **Hal. 3:** Program 4 — Indikator kelengkapan profil (mis. 60%) agar gampong melengkapi | **Bug:** Rumus kelengkapan mensyaratkan `perangkat >= 4`, `kontakWa`, dan `alamatSekretariat`, namun ketiganya **tidak punya form edit** di `GampongPortal` sehingga profil mustahil mencapai 100%. | **Rusak** | `formatters.ts:22-39`, `GampongPortal.tsx:614-699` |
| **Hal. 3:** Program 5 — Templat dokumen & rekomendasi program berbasis data gampong | Langkah 4 (Templat) hanya 1 kalimat teks tanpa berkas unduh/cetak; Langkah 6 (Rekomendasi) 100% teks statis hardcoded yang sama untuk semua gampong. | **Simulasi** | `GampongPortal.tsx:1045-1099`, `ProgramPenyusunanPage.tsx:161-183` |
| **Hal. 3:** Program 6 — Kalender kegiatan bersama & saran tanggal | Halaman `/program/kalender-kegiatan` terkunci permanen hanya pada **Desember 2026 & Januari 2027**; server tidak memvalidasi bentrok saat simpan; halaman `/kalender` dan `/program/kalender-kegiatan` terpisah dengan UI berbeda. | **Parsial / Bug** | `ProgramKalenderPage.tsx:11-18`, `server.ts:1366-1421` |
| **Hal. 3:** Program 7 — Program Humanis: laporan & foto tampil di halaman gampong | `GampongPublicTemplate` tidak menampilkan seksi kegiatan/laporan Humanis; `GampongPortal` tab Humanis hanya *read-only* padahal endpoint `POST /api/humanis` terbuka tanpa autentikasi. | **Tidak Lengkap** | `PublicViews.tsx:881-1116`, `GampongPortal.tsx:1136-1158`, `server.ts:1434` |
| **Hal. 4:** Mesin Siaga Hukum — SLA Darurat, eskalasi otomatis bila lewat batas waktu, status langganan otomatis `Aktif → H-7 → Masa tenggang 7 hari → Terkunci` | `createdAt` hanya tanggal (`YYYY-MM-DD`) sehingga SLA 4 jam tidak bisa dihitung; tidak ada *scheduler* eskalasi otomatis; eskalasi manual mengabaikan spesialisasi advokat; `subExpiresAt` tidak pernah dicek otomatis; tidak ada pengingat WA/email. | **Belum Berfungsi** | `server.ts:961-1145`, `AdminPanel.tsx:157-159, 815-892` |
| **Hal. 4–5:** Payment gateway QRIS/VA otomatis & laporan keuangan per bulan/program ekspor Excel (Admin Keuangan & Admin Induk) | Tidak ada payment gateway nyata; tidak ada peran `admin_keuangan`; ekspor CSV mengabaikan filter aktif dan tidak memuat ringkasan bulanan/per program. | **Simulasi / Parsial** | `server.ts:911-958, 1215-1259, 1557-1589`, `AdminPanel.tsx:1128-1219` |
| **Hal. 5:** Unggah foto HP potong/kompres otomatis, opsi kirim lewat WA + pesan suara, tampil rapi saat dibagikan ke WA | Tidak ada unggah foto dari HP (dropdown foto bawaan justru dibuang oleh `sanitizeHttpUrl`!); tidak ada jalur WA + *voice note*; tidak ada rute `/berita/:id` & tidak ada OG meta tag dinamis untuk pratinjau WA. | **Rusak / Belum Ada** | `GampongPortal.tsx:738-749, 815`, `server.ts:262-272, 845-846`, `PublicViews.tsx:838-875` |
| **Hal. 5:** Kerahasiaan kasus, perlindungan data anak, cadangan otomatis, situs ringan sinyal lemah, laporan sponsor otomatis | **Dilanggar/Belum Ada:** Kasus rahasia bocor via API & sandi tunggal; data anak bocor di `/api/state`; `/tmp` tanpa backup; aset 4,94 MB berat untuk 3G; laporan sponsor hanya teks statis. | **Gagal** | `server.ts:22, 280-306, 649-654`, `AdminPanel.tsx:1222-1257` |
| **Hal. 6:** Data 322 gampong Aceh Barat & Keputusan Owner (`statusProgramTambahan`) | Hanya 4 gampong & 9 dari 12 kecamatan Aceh Barat tersedia (kurang Woyla Barat, Woyla Timur, Pante Ceureumen); `statusProgramTambahan` adalah *dead code* (tidak pernah ditegakkan). | **Belum Lengkap** | `seedData.ts:11-21, 99-281`, `server.ts:1534-1539` |

---

## 3. Daftar Temuan Audit Lengkap (Berdasarkan Prioritas)

### 3.1 Prioritas P0 — Kritis (Wajib Diperbaiki Sebelum Uji Coba / Pilot)

#### A. Keamanan, Autentikasi & RBAC
1. **Portal Warga & Portal Gampong Tanpa Autentikasi (Impersonasi 1 Klik)**
   - **Lokasi:** `PortalSwitchModal.tsx:81-158`, `GampongPortal.tsx:488-499`, `PublicViews.tsx:616`, `ProgramSiagaHukumPage.tsx:114`, `server.ts:649-702, 766-874, 911-1049, 1148-1259, 1299-1319, 1366-1520`.
   - **Dampak:** Siapa pun di internet dapat memilih gampong mana saja lalu masuk sebagai *Keuchik* atau *Operator* tanpa login, mengubah profil gampong, menerbitkan berita langsung ke beranda (untuk gampong berstatus *Terpercaya* seperti `gmp-1`), menyuntik produk BUMG, menimpa draf RKPG/APBG, mengajukan kasus hukum palsu, membuat acara Humanis palsu (`POST /api/humanis`), atau menandai langganan Siaga Hukum & iuran sunat berstatus `lunas` secara gratis.
2. **Kebocoran Total Kerahasiaan Kasus Hukum (`ringkasanRahasia` & `catatanAdvokat`)**
   - **Lokasi:** `server.ts:649-654` (`GET /api/gampong/:id/legal-cases`), `GampongPortal.tsx:157-170, 1376-1412`.
   - **Dampak:** Endpoint `GET /api/gampong/:id/legal-cases` **tidak memiliki autentikasi sama sekali** dan mengembalikan seluruh isi rahasia perkara serta catatan advokat dalam bentuk *plaintext* (misal temuan audit Inspektorat Rp 14,2 juta pada `seedData.ts:436-437`). Di UI `GampongPortal`, *Operator Gampong* juga tetap dapat membaca seluruh isi rahasia kasus karena pengecekan `isKeuchik` hanya membatasi form pengajuan (`GampongPortal.tsx:1288`).
3. **Sandi Pengelola Tunggal Meruntuhkan Seluruh RBAC Admin**
   - **Lokasi:** `AdminAuthGate.tsx:128-132, 208-271`, `server.ts:114-129, 529-599`.
   - **Dampak:** Satu sandi bersama (`ADMIN_PASSCODE` atau `/tmp/yps_admin_auth.json`) memungkinkan pengguna memilih peran apa saja (`admin_induk`, `admin_program`, `mitra_advokat`) dan identitas advokat mana saja secara bebas. Akibatnya:
     - *Admin Program* atau *Mitra Advokat* dapat langsung masuk sebagai *Admin Induk* (membuka keuangan, verifikasi SK, dan reset sistem).
     - *Admin Induk* atau *Admin Program* dapat menyamar sebagai *Mitra Advokat* mana pun untuk membaca isi perkara rahasia (melanggar batas kerahasiaan di PDF Hal. 5).
     - Tidak ada akuntabilitas individu pada *Audit Log* (semua hanya tercatat sebagai `'Admin Induk'`/`'Admin Program'`).
4. **Celah Pengambilalihan Admin (*First-Visit Bootstrap Takeover*)**
   - **Lokasi:** `server.ts:23, 421-506`, `AdminAuthGate.tsx:78-114, 273-325`.
   - **Dampak:** Ketika `ADMIN_PASSCODE` belum diset dan berkas `/tmp/yps_admin_auth.json` belum ada (termasuk setiap kali server/container restart!), `GET /api/admin/auth/status` secara publik mengumumkan `mode: "bootstrap"` (beserta daftar nama & beban advokat), sehingga pengunjung publik pertama dapat langsung mengklaim sandi admin.
5. **Kebocoran Data Pribadi Sensitif (UU PDP) & Keuangan di `GET /api/state`**
   - **Lokasi:** `server.ts:280-306, 644-646`, `WargaPortal.tsx:395-439, 588-603`, `ProgramBeasiswaPage.tsx:286-300`.
   - **Dampak:**
     - `sanitizePublicState()` **lupa menghapus `transactions`**, sehingga seluruh transaksi keuangan & nominal harga Siaga Hukum (`Rp 1.650.000`, `Rp 3.000.000`) bocor ke publik.
     - Data anak pendaftar sunat (nama lengkap anak, usia, nama wali, asal gampong, status bayar, nomor antre, kode tiket WA, dan potongan NIK) terbuka untuk semua pengunjung — melanggar perlindungan data pribadi spesifik anak & kesehatan (UU No. 27/2022 tentang PDP).
     - Data pendaftar beasiswa (nama, gampong, status berkas, dan catatan pribadi pendamping) ditampilkan terbuka di halaman publik.
     - Daftar `pendaftar` Program Humanis (termasuk warga rentan kategori `Penerima` bantuan) bocor di JSON `/api/state`.
     - Metadata kasus hukum (`nomorKasus`, `gampongNama`, `kategori`, `tingkat`, `advokatNama`, `status`), `kontakWa` operator, `skNomor`, status langganan (`Terkunci`/`Masa tenggang`), dan draf `programPlans` bocor di `/api/state` dan dropdown `PortalSwitchModal.tsx:122`.
6. **Penyalahgunaan Kuota AI (`GEMINI_API_KEY`) & Bypass Rate-Limit**
   - **Lokasi:** `server.ts:188-194, 766-827`.
   - **Dampak:** `POST /api/ai/compose-news` tidak memiliki autentikasi maupun *rate limiting*, sehingga siapa pun dapat membanjiri permintaan dan menguras biaya API Gemini (serta menyisipkan *prompt injection* lewat input 5W1H mentah). Selain itu, `getClientIp()` mempercayai header `X-Forwarded-For` tanpa `trust proxy`, sehingga pembatasan *brute-force* login admin (`5x/10 menit`) mudah ditembus dengan memalsukan header IP.
7. **Dokumen Konsep Internal Terekspos di Folder Publik**
   - **Lokasi:** `public/assets/aistudio/Kerangka_Konsep_Website_Pemuda_Santri_e6de0678.pdf`.
   - **Dampak:** Dokumen draf internal owner (berisi struktur keamanan, rencana biaya, dan catatan belum dibangun) tersaji langsung sebagai file statis publik.

#### B. Persistensi Data & Infrastruktur Kritis
8. **Penyimpanan `/tmp/*.json` Tidak Persisten, Tidak Aman di Windows, dan Rentan Korupsi Data**
   - **Lokasi:** `server.ts:22-23, 55-78, 472-480`.
   - **Dampak:**
     - Pada Cloud Run/Docker/PaaS, `/tmp` terhapus saat restart/redeploy → **seluruh data gampong, transaksi, pendaftaran warga, dan sandi admin lenyap total**.
     - Pada Windows tanpa `C:\tmp`, `saveState` gagal diam-diam dan `POST /api/admin/auth/setup` menangkap `ENOENT` lalu menampilkan pesan keliru `409 'Sandi pengelola sudah diklaim'`.
     - Penulisan sinkron (`fs.writeFileSync`) tanpa *atomic rename* atau transaksi database berisiko merusak berkas JSON saat dua request datang bersamaan.
     - Data rahasia (NIK mentah, isi kasus hukum) tersimpan tanpa enkripsi.
9. **Port Hardcoded `3000` & Skrip `clean` Tidak Lintas-OS**
   - **Lokasi:** `server.ts:1605`, `package.json:11`.
   - **Dampak:** `const PORT = 3000` mengabaikan `process.env.PORT` (wajib di Cloud Run/Render/Railway/VPS reverse proxy). Skrip `"clean": "rm -rf dist server.js"` gagal di Windows PowerShell.

---

### 3.2 Prioritas P1 — Tinggi (Bug Kritis, Fitur Rusak & Hambatan Utama Pengguna)

#### A. Bug Logika & Integritas Data
1. **Stale State Berbahaya saat Berpindah Gampong di `GampongPortal.tsx`**
   - **Lokasi:** `GampongPortal.tsx:98-175`.
   - **Dampak:** State form profil (`penduduk`, `kk`, dll.), state penyusunan program (`planStep`, `planRkpg`, dll.), dan `scopedGampongCases` tidak di-reset saat `gampongId` berubah. Menyimpan profil atau rencana program setelah pindah gampong akan **menimpa data Gampong B dengan data Gampong A**, dan isi kasus hukum rahasia Gampong A sempat tampil di halaman Gampong B!
2. **Modal Baca Berita & Pratinjau WA Mati Total di Halaman Profil Gampong**
   - **Lokasi:** `PublicViews.tsx:92-102` vs `797-875`.
   - **Dampak:** `return <GampongPublicTemplate ... />` keluar lebih awal sebelum merender `newsModal` dan `waPreviewNews`. Klik "Baca" atau "Bagikan WA" pada berita di `/gampong/[slug]` tidak menampilkan apa pun.
3. **Pemilih Foto Berita di `GampongPortal` Selalu Dibuang Server**
   - **Lokasi:** `GampongPortal.tsx:738-749`, `server.ts:262-272, 845-846`.
   - **Dampak:** Dropdown mengirim path relatif `'/src/assets/images/...'`, sedangkan `sanitizeHttpUrl()` memanggil `new URL(...)` yang selalu gagal untuk path relatif dan mengembalikan `null`, sehingga foto pilihan operator selalu diganti default.
4. **Potongan Antrean Sunat (`slice(0, 5)`) Menghilangkan Pendaftar & Memblokir Pembayaran**
   - **Lokasi:** `WargaPortal.tsx:395`.
   - **Dampak:** Data awal saja sudah berisi 11 peserta (`seedData.ts:480-541`). Pendaftar di urutan ke-6 ke atas (termasuk seluruh Gelombang 2) menghilang dari daftar dan tidak pernah bisa membayar!
5. **Validasi NIK, Nomor WA, SOP Hukum & Pembayaran Ganda Rusak**
   - **Lokasi:** `server.ts:979, 1155-1165, 1215-1259, 1424-1432`, `WargaPortal.tsx:287, 399`, `GampongPortal.tsx:151, 416`.
   - **Dampak:**
     - NIK di server hanya cek `length >= 12` dan menerima huruf (`"abcdefghijkl"` lolos); di UI terjadi *double-masking* (`WargaPortal.tsx:399` memotong ulang NIK yang sudah disamarkan server).
     - Mengirim `dokumenWajib: []` ke `POST /api/legal-cases` lolos pengecekan `[].some(...)` — membypass SOP wajib sepenuhnya!
     - `POST /api/sunat/pay` tidak menolak status yang sudah `Lunas` atau masih `Menunggu Kuota` (transaksi ganda tercatat), dan mengunci status gelombang meski kuota maksimal masih kosong.
     - `POST /api/humanis/join` tidak mengecek kuota relawan/penerima, status `'Selesai'`, maupun pendaftaran ganda.
6. **Input `namaResmiDomain` Menembak API di Setiap Ketikan Huruf**
   - **Lokasi:** `AdminPanel.tsx:1345-1350`, `server.ts:1540-1542`.
   - **Dampak:** Setiap karakter memicu `POST /api/owner-decisions`, membuat puluhan audit log sampah, menimbulkan *race condition* karakter loncat, dan field tidak bisa dikosongkan.
7. **Korupsi Beban Kerja Advokat (`bebanAktif`) & Kasus Selesai Masih Bisa Diubah**
   - **Lokasi:** `AdminPanel.tsx:845-871`, `server.ts:1084-1138`.
   - **Dampak:** Tombol "Selesaikan" tetap aktif pada kasus berstatus `Selesai` (mengurangi `bebanAktif` berkali-kali), tombol "Kirim Tanggapan" membuka kembali kasus selesai tanpa menaikkan `bebanAktif`, dan eskalasi mengabaikan kecocokan `spesialisasi` advokat.
8. **Dropdown Gampong Terkunci pada 4 Gampong & Hanya 9 dari 12 Kecamatan**
   - **Lokasi:** `seedData.ts:11-21, 99-281`, `ProgramSunatPage.tsx:292-302`, `ProgramBeasiswaPage.tsx:254-264`, `WargaPortal.tsx:322-332, 555-565`.
   - **Dampak:** Warga dari 318 gampong lain di Aceh Barat tidak dapat memilih gampong asalnya saat mendaftar Sunat atau Beasiswa; 3 kecamatan Aceh Barat (`Woyla Barat`, `Woyla Timur`, `Pante Ceureumen`) hilang dari filter.
9. **Form Kontak Resmi Palsu & Pratinjau Bagikan WA Tidak Berfungsi**
   - **Lokasi:** `PublicViews.tsx:440-471, 838-875`.
   - **Dampak:** Form Kontak tidak mengirim data ke mana pun (hanya `setContactSent(true)`) padahal menjanjikan balasan WA sekretariat; modal WA hanya kotak pratinjau statis dengan URL palsu `/berita/{id}` tanpa tombol `wa.me` maupun salin tautan.
10. **Error Jaringan / API Gagal Diam-Diam di Seluruh Aplikasi**
    - **Lokasi:** `WargaPortal.tsx:51-158`, `GampongPortal.tsx:191-458`, `ProgramSunatPage.tsx:30`, `ProgramBeasiswaPage.tsx:38-62`, `ProgramHumanisPage.tsx:22-41`, `AdminPanel.tsx:216-431`.
    - **Dampak:** Hampir seluruh `fetch` tidak memiliki blok `catch` dan banyak yang mengabaikan `!res.ok`. Pada sinyal seluler yang putus-nyambung di pedesaan, tombol terasa "mati" tanpa pesan kesalahan apa pun.
11. **Lubang Operasional Besar (*Black Holes*) di Panel Pengelola**
    - **Lokasi:** `AdminPanel.tsx:962-1257`.
    - **Dampak:** Admin **tidak memiliki halaman sama sekali** untuk: melihat/mengelola pendaftar sunat (`sunatRegistrations`), mengedit/menutup gelombang sunat, mengelola pengajuan beasiswa (`scholarshipApplications`) & menugaskan pendamping, melihat/mengedit/menghapus agenda Kalender Induk, mengelola kegiatan Humanis, menugaskan pendamping BUMG, merekonsiliasi transaksi `'menunggu'` (`trx-3`), atau mengelola daftar sponsor & advokat.
12. **Kelemahan Kritis Sesi & Keamanan Panel Pengelola**
    - **Lokasi:** `App.tsx:143-161, 245-270`, `server.ts:49-53, 308-347, 1372-1375`.
    - **Dampak:** Berpindah dari `pengelola` ke `publik` menghentikan *idle timer* 10 menit tanpa mencabut token; kembali ke `pengelola` langsung masuk tanpa autentikasi ulang (dan membawa `adminState` basi); `buildAdminScopedState` masih membocorkan `kontakWa` beasiswa/humanis/advokat ke `mitra_advokat` serta seluruh `auditLogs` (termasuk ekspor keuangan & IP login) ke `admin_program`; `revokedJtis` dan `failedLoginMap` tersimpan di memori tak terbatas dan hilang saat restart.

#### B. Performa Kritis untuk HP Sinyal Lemah
13. **Aset Gambar ~4,94 MB Tanpa Kompresi / Lazy Loading**
    - **Lokasi:** `src/assets/images/*.jpg` (masing-masing 890 KB – 1.093 KB), `EditorialImage.tsx:30-36`, `vite.config.ts:15-29`.
    - **Dampak:** Membuka Beranda mengunduh **~4,02 MB** gambar JPEG sekaligus (padahal di PDF Hal. 5 & halaman program dijanjikan *"ringan dibuka di HP dengan sinyal lemah"*). Mekanisme salin file mentah di `vite.config.ts` juga menghilangkan *content hashing* dan optimasi aset Vite.
14. **Nol *Code-Splitting* & Payload `/api/state` Monolitik**
    - **Lokasi:** `App.tsx:3-10, 68, 207-217`, `ProgramPageRouter.tsx:3-10`, `server.ts:644-646`.
    - **Dampak:** Pengunjung publik harus mengunduh seluruh bundel `AdminPanel` (68,6 KB), `GampongPortal` (67,6 KB), `WargaPortal` (31,5 KB), dan 8 halaman program sekaligus. Setiap mutasi mengirim ulang seluruh isi database JSON — akan lumpuh saat mencapai 322 gampong.
15. **Re-render Total 1 Detik Sekali & *Interval Churn* di `AdminPanel`**
    - **Lokasi:** `AdminPanel.tsx:76-77, 115-137`.
    - **Dampak:** `setNowMs(Date.now())` me-render ulang seluruh 1.521 baris setiap detik, dan memasukkan `lastActivityMs` ke array dependensi `useEffect` membuat interval dihancurkan dan dibuat ulang di setiap klik/scroll/ketikan.

---

### 3.3 Prioritas P2 — Menengah (UX Mobile, Bug Sekunder, SEO & Aksesibilitas)

1. **Bug Sekunder UI & Logika:**
   - Berita Sorotan tampil ganda berturut-turut di Beranda (`PublicViews.tsx:64-67, 272`).
   - Filter `kecamatanFilter` terbawa silang antara `/gampong` dan `/berita` (`PublicViews.tsx:53, 554, 642`).
   - *Stale closure* pada cek bentrok kalender saat mengganti pilihan gampong (`ProgramKalenderPage.tsx:178-181`) & *race condition* tanpa `AbortController` di `GampongPortal.tsx:295-303`.
   - `EditorialImage` terkunci permanen pada status `failed` jika `src` berubah (`EditorialImage.tsx:11-12`).
   - Dropdown Beasiswa & Humanis bisa terisi ID item kedaluwarsa/selesai yang tidak ada di daftar opsi (`WargaPortal.tsx:31, 44`; `ProgramBeasiswaPage.tsx:18-20`; `ProgramHumanisPage.tsx:13-15`).
   - Klik "Daftar via Akun Warga" dari Beasiswa/Humanis selalu jatuh ke tab `sunat` (`PublicViews.tsx:522-530`, `WargaPortal.tsx:14`).
   - URL tidak disinkronkan saat masuk Portal Warga/Gampong/Pengelola (`App.tsx:138-170`) → tombol *Back* Android atau *refresh* langsung melempar keluar dan menghapus draf.
   - Angka dampak publik dimanipulasi dengan offset fiktif (`+ 14` & `+ 128` di `PublicViews.tsx:87-88`; `+ 18` di `ProgramSiagaHukumPage.tsx:94`).
   - Kalender terkunci 2 bulan (`Desember 2026` & `Januari 2027`) di `ProgramKalenderPage.tsx:11-18`; teks pengujian demo tertinggal di UI (`GampongPortal.tsx:873`: *"Coba pilih tanggal 26 Desember 2026..."*).
   - `isPastDeadline()` memakai tanggal UTC bukan WIB (`formatters.ts:41-44`).
   - `bswUrl` tidak di-reset setelah tambah beasiswa (`AdminPanel.tsx:383-385`); `fotoBerita` tidak di-reset setelah kirim berita (`GampongPortal.tsx:274-281`); nomor kasus mulai dari `SH-2026-0045` & tahun terkunci 2026 (`server.ts:1016`).
   - Pesan error teknis developer (`"GEMINI_API_KEY belum terpasang... panel Secrets"`) ditampilkan langsung ke operator desa (`server.ts:774`).
   - Tidak ada modal konfirmasi di Admin Panel untuk aksi sensitif: Selesaikan Kasus, Eskalasi Advokat, Tolak/Terbitkan Berita, Verifikasi SK, dan ubah Keputusan Owner.
   - Tidak ada pencarian (*search*), *pagination*, atau *bulk action* di seluruh `AdminPanel`.
   - Tidak ada tampilan *empty state* di Direktori Gampong (5 dari 9 kecamatan kosong blank!), tabel Kalender, etalase BUMG, dan antrean Beasiswa.
2. **Hambatan Responsivitas Mobile (Layar 360–412px):**
   - Sidebar 10 menu `GampongPortal` menumpuk vertikal setinggi ~550px **di atas** konten utama tanpa auto-scroll (`GampongPortal.tsx:481-536`).
   - Bar filter pill Beasiswa (`WargaPortal.tsx:450-463`) dan Kalender (`PublicViews.tsx:729-744`) menggunakan `whitespace-nowrap` tanpa `flex-wrap`/`overflow-x-auto` → **overflow horizontal**.
   - Tabel Kalender (`PublicViews.tsx:747-790`) tanpa wrapper `overflow-x-auto`; grid kalender 7 kolom (`ProgramKalenderPage.tsx:121-162`) terlalu sempit di HP; form Sunat (`ProgramSunatPage.tsx:268`) memaksa 2 kolom pada layar sempit; bar demografi (`ProgramGampongDigitalPage.tsx:148`) memaksa `grid-cols-4`.
   - Input teks berukuran `text-xs` (12px) memicu *auto-zoom* pada Safari/WebKit dan sulit dibaca warga; tombol berukuran 28–32px (di bawah standar sentuh minimal 44–48px); NIK tidak memakai `inputMode="numeric"` dan WA tidak memakai `type="tel"`.
   - Banner notifikasi di `GampongPortal.tsx:540` berada di bagian atas halaman, tidak terlihat saat operator menekan tombol simpan di bagian bawah form pada HP.
3. **SEO, Tautan & Pratinjau WhatsApp:**
   - Seluruh navigasi memakai `<button>` bukan `<a href>` (tidak bisa diindeks crawler, tidak bisa buka tab baru).
   - Tidak ada `favicon`, `robots.txt`, `sitemap.xml`, `og:image`, rute `/berita/:id`, pembaruan `document.title` per halaman, maupun injeksi meta tag Open Graph sisi server untuk pratinjau tautan WA.
   - Koordinat gampong dan nomor WA di `/gampong/[slug]` & `ProgramBumgPage.tsx` hanya teks biasa (padahal `kontakWa` sudah diekstrak di `ProgramBumgPage.tsx:24` tetapi tidak dipakai!).
4. **Aksesibilitas (WCAG 2.1 AA):**
   - Hampir seluruh input form di publik, warga, gampong, dan admin tidak memiliki asosiasi `htmlFor`/`id`; form Kontak (`PublicViews.tsx:447-464`) dan form produk BUMG (`GampongPortal.tsx:1194-1234`) sama sekali tidak memiliki `<label>`.
   - Seluruh modal (`PortalSwitchModal`, `newsModal`, `waPreviewNews`, `ConfirmDialog`) tidak mendukung tombol `Escape`, *focus trap*, klik backdrop, atau pemulihan fokus.
   - Kartu gelombang sunat memakai `<div onClick>` yang tidak bisa diakses keyboard (`ProgramSunatPage.tsx:142-145`).
   - Tidak ada landmark `<main>` di `App.tsx`/`WargaPortal`, tidak ada *skip-to-content*, `<h1>` hilang di 9/10 tab `GampongPortal` & 10/11 tab `AdminPanel`, tidak ada `role="alert"`/`aria-live` pada pesan error/sukses, tidak ada `aria-current="page"`, dan kontras `text-stone-400`/`500` di bawah 4.5:1.

---

### 3.4 Prioritas P3 — Rendah / Kebersihan Data & Kode

1. **Kebersihan `seedData.ts`:**
   - Memuat 18+ nomor HP format Telkomsel nyata (`081269...`, `081377...`), NIK format Kemendagri Aceh Barat (`110501...`), serta nama tokoh politik nyata (`Ridwan Kamil`, `Zulkifli Hasan` pada `seedData.ts:124, 183`). Harus dipisah ke *dev fixtures* dengan nomor/NIK dummy non-routable (`0800-0000-xxxx`) dan dilarang ikut ke produksi.
   - Inkoherensi data awal (`gmp-1` punya `newsApprovedCount: 6` tapi hanya 1 berita; `trx-2` menggabungkan 9 anak dalam 1 baris berbeda dari skema `/api/sunat/pay`; bug format tiket `WA-SNT-0010` di `seedData.ts:523`).
2. **Kebersihan Kode & Proyek:**
   - 4 berkas raksasa (*God Components*) + duplikasi penuh 3 form warga antara halaman program & `WargaPortal` yang sudah memicu perbedaan logika (progress bar sunat dibagi `kuotaMaksimal` vs `kuotaMinimal`).
   - Warna heksadesimal (`#14532D`, `#0F3D24`, `#FAF8F4`) tersebar ~85+ kali di JSX alih-alih token `@theme` di `src/index.css`.
   - *Dead code*: `ownerDecisions.statusProgramTambahan`, `isAdminProgram`, `securityMeta`, `POST /api/state/reset`, enum `SPN-SUB`/`BUMG-AST`/`dikembalikan`/`Berlangsung`.
   - `tsconfig.json` belum mengaktifkan `"strict": true`; `src/main.tsx` tanpa `<StrictMode>`; `package.json` bernama `"react-example"` dan memakai `"typescript": "^7.0.2"` (perlu diverifikasi kompatibilitasnya vs TypeScript 5.x stabil); model AI `gemini-4-hydrogen` di `server.ts:795` hardcoded (sebaiknya via env var `GEMINI_MODEL`).
   - Belum ada `README.md`, skrip *linting* (ESLint), *automated tests* (Vitest + Playwright), maupun konfigurasi CI/CD.

---

## 4. Rencana Perbaikan Sistem Bertahap (*System Remediation Plan*)

Prinsip perbaikan: **amankan data dan fondasi terlebih dahulu (Fase 0)**, perbaiki seluruh bug fungsional & performa jaringan desa (Fase 1), gantikan fitur simulasi dengan integrasi nyata & lengkapi *back-office* (Fase 2), lalu modularisasi & uji menyeluruh (Fase 3).

```mermaid
flowchart LR
    F0["Fase 0: Keamanan, Privasi & Database\n(Minggu 1–2 · Blocker Pilot)"]
    F1["Fase 1: Perbaikan Bug Kritis, Data 322 Gampong & Performa 3G\n(Minggu 3–4)"]
    F2["Fase 2: Integrasi Nyata & Tutup Lubang Back-Office\n(Minggu 5–7)"]
    F3["Fase 3: Refactoring Modular, WCAG AA & QA Otomatis\n(Minggu 8–9)"]
    F0 --> F1 --> F2 --> F3
```

### Fase 0 — Pengamanan Darurat, Kepatuhan UU PDP & Migrasi Database (Minggu 1–2 · Wajib Sebelum Pilot)

| ID | Pekerjaan Perbaikan | Komponen / Area Terdampak | Kriteria Selesai (*Definition of Done*) |
|---|---|---|---|
| **FIX-01** | **Migrasi dari `/tmp/*.json` ke Database Relasional (PostgreSQL / SQLite + Backup Otomatis)** | `server.ts` → lapisan `db/` (Prisma / Drizzle + migrasi) | Seluruh entitas (15 tabel) tersimpan persisten dengan *foreign key*, indeks, transaksi atomik, dan *automated daily backup*; data tidak hilang saat restart; berjalan lancar di Linux & Windows. |
| **FIX-02** | **Enkripsi Data Pribadi Sensitif & Rahasia Hukum di Database** | Kolom `ringkasanRahasia`, `catatanAdvokat`, `nikAnak`, `noWaWali` | Data rahasia terenkripsi *at-rest* (AES-256-GCM dengan kunci dari env/KMS); pengecekan NIK ganda menggunakan *keyed hash* (HMAC-SHA256) tanpa menyimpan NIK mentah terbuka. |
| **FIX-03** | **Sistem Akun Individual & RBAC Nyata untuk Pengelola + Aparatur Gampong** | `AdminAuthGate.tsx`, `PortalSwitchModal.tsx`, `server.ts` (middleware auth) | Hapus sandi bersama & hapus mode `bootstrap` publik (seed akun awal via CLI). Setiap admin, advokat, keuchik, dan operator memiliki akun terpisah terikat 1 peran & `gampongId`/`advokatId` di server. Gunakan cookie sesi `HttpOnly; Secure; SameSite=Strict` + *sliding timeout* di server. |
| **FIX-04** | **Kunci Seluruh Endpoint Sensitif & Hapus Kebocoran di `/api/state`** | `server.ts` (seluruh rute `/api/*`) | `GET /api/gampong/:id/legal-cases` & `POST /api/legal-cases` khusus Keuchik terautentikasi milik gampong itu (bukan Operator, bukan publik). Seluruh endpoint mutasi gampong & `/api/ai/compose-news` wajib sesi valid + *rate limit*. Pecah `/api/state` menjadi endpoint publik terpisah yang **tidak pernah** mengirim `transactions`, `legalCases`, daftar anak/pelajar/penerima bantuan, `kontakWa`, atau `skNomor`. |
| **FIX-05** | **Perbaikan Infrastruktur Keamanan Dasar** | `server.ts`, `public/assets/aistudio/` | Hapus PDF konsep dari folder `public/`; gunakan `process.env.PORT \|\| 3000`; pasang `helmet`, `express-rate-limit` dengan konfigurasi `trust proxy` benar, validasi input **Zod** di semua endpoint, serta simpan *revoked tokens* & *lockout* di DB/Redis. |

### Fase 1 — Perbaikan Bug Kritis, Data Wilayah Lengkap & Performa Mobile 3G (Minggu 3–4)

| ID | Pekerjaan Perbaikan | Komponen / Area Terdampak | Kriteria Selesai (*Definition of Done*) |
|---|---|---|---|
| **FIX-06** | **Perbaikan Seluruh Bug Stale State, Validasi & Logika Kritis** | `GampongPortal.tsx`, `WargaPortal.tsx`, `PublicViews.tsx`, `AdminPanel.tsx`, `server.ts` | - Sinkronisasi/reset state saat ganti gampong (atau hapus switcher bebas setelah RBAC aktif).<br>- Perbaiki modal berita/WA di `/gampong/[slug]` & hilangkan duplikasi berita sorotan.<br>- Hapus `.slice(0, 5)` antrean sunat; ganti dengan tampilan khusus tiket milik pengguna.<br>- Perbaiki validasi NIK (tepat 16 digit numerik), format WA Indonesia (`08...`/`62...`), validasi SOP hukum wajib berbasis daftar server (tolak array kosong), cegah pembayaran ganda, & perbaiki *double-masking* NIK.<br>- Perbaiki *race condition* kalender (`AbortController` + hapus *stale closure*) & jadikan kalender dinamis lintas semua bulan/tahun.<br>- Perbaiki `namaResmiDomain` (tombol "Simpan" eksplisit, bukan per ketikan); cegah manipulasi kasus `Selesai` & perbaiki pencocokan spesialisasi saat eskalasi.<br>- Perbaiki `EditorialImage` reset `failed` saat `src` berubah; perbaiki zona waktu WIB (UTC+7) di `formatters.ts`; pasang blok `try/catch` + pesan error ramah di seluruh `fetch`. |
| **FIX-07** | **Lengkapi Data Master 12 Kecamatan & 322 Gampong Aceh Barat + Bersihkan Data Palsu** | `seedData.ts` → tabel master `kecamatan` & `gampong` | Muat data master resmi 12 kecamatan (tambahkan Woyla Barat, Woyla Timur, Pante Ceureumen) dan 322 gampong Aceh Barat untuk *searchable combobox* di semua form warga; hilangkan offset angka fiktif (`+14`, `+18`, `+128`); bersihkan nomor Telkomsel/NIK/nama tokoh politik dari data dev. |
| **FIX-08** | **Optimasi Performa untuk Sinyal Lemah 3G/4G** | `src/assets/images/*`, `EditorialImage.tsx`, `App.tsx`, `ProgramPageRouter.tsx`, `AdminPanel.tsx` | Konversi seluruh gambar ke WebP/AVIF responsif (target < 80 KB/gambar, total Beranda < 300 KB — hemat >90%); terapkan `loading="lazy"`, `decoding="async"`, `width/height`; terapkan `React.lazy` + `Suspense` untuk semua portal & halaman program; isolasi timer sesi `AdminPanel` ke sub-komponen kecil dengan `useRef` agar tidak me-render ulang 1.500 baris per detik. |
| **FIX-09** | **Perbaikan Responsivitas Mobile & Routing URL Nyata** | `App.tsx`, `Header.tsx`, `PublicViews.tsx`, `WargaPortal.tsx`, `GampongPortal.tsx`, `Program*Page.tsx` | Gunakan router nyata (React Router) dengan `<a href>` dan rute lengkap (`/warga/*`, `/gampong/*`, `/admin/*`, `/berita/:id`); perbaiki overflow horizontal pill & tabel kalender/beasiswa; ubah sidebar 550px `GampongPortal` di mobile menjadi drawer/bottom nav dengan *auto-scroll*; naikkan ukuran input mobile menjadi `16px` (`text-base`) & tinggi tombol minimal `44px`; tambahkan *toast* notifikasi tetap terlihat di viewport mobile. |

### Fase 2 — Gantikan Fitur Simulasi & Tutup Lubang Operasional Back-Office (Minggu 5–7)

| ID | Pekerjaan Perbaikan | Komponen / Area Terdampak | Kriteria Selesai (*Definition of Done*) |
|---|---|---|---|
| **FIX-10** | **Integrasi Pembayaran Nyata (QRIS & Virtual Account)** | Backend payment service + webhook, `WargaPortal`, `GampongPortal`, `AdminPanel` | Integrasikan *payment gateway* (Midtrans / Xendit / Bank Aceh VA & QRIS). Status `lunas` **hanya** berubah lewat webhook bertanda tangan kriptografi atau rekonsiliasi manual ber-audit oleh Admin Induk/Keuangan. |
| **FIX-11** | **Unggah Berkas & Foto Nyata (Kamera HP + Kompresi Otomatis)** | Object storage (Cloudflare R2 / S3 / GCS) + kompresi klien | Operator dapat mengunggah foto berita langsung dari kamera HP (otomatis potong rasio 16:9 & kompres <300 KB); Keuchik mengunggah bukti dokumen SOP Siaga Hukum (PDF/JPG terenkripsi); BUMG mengunggah foto produk; pelamar beasiswa mengunggah berkas. |
| **FIX-12** | **Tutup Seluruh *Black Hole* Panel Pengelola & Lengkapi Form Gampong** | `AdminPanel.tsx`, `GampongPortal.tsx`, `PublicViews.tsx` | - Tambah CRUD penuh di Admin Panel untuk: **Daftar Peserta Sunat & Check-in Hari-H**, **Pipeline Pendampingan Beasiswa**, **Daftar & Edit Kalender Induk**, **Humanis & Penugasan Pendamping BUMG**, **Rekonsiliasi Keuangan**, **Manajemen Sponsor & Advokat**, serta **Verifikasi SK + Preview Berkas**.<br>- Tambah pratinjau penuh artikel (`isi`, 5W1H, foto) & alasan penolakan di Moderasi Berita.<br>- Tambah form edit **Struktur Perangkat & Tuha Peut**, `kontakWa`, dan `alamatSekretariat` di `GampongPortal` agar kelengkapan profil bisa 100%.<br>- Sambungkan Form Kontak Resmi ke endpoint nyata (`/api/contact` + notifikasi WA sekretariat) & aktifkan seksi laporan Humanis di `/gampong/[slug]`.<br>- Aktifkan fitur **Cek Kesehatan** (atau sesuaikan penamaan jika dipisah) & tegakkan kebijakan `ownerDecisions.statusProgramTambahan`. |
| **FIX-13** | **Mesin SLA Otomatis, Lifecycle Langganan & SEO/Pratinjau WhatsApp** | Background worker/cron + SSR meta middleware di `server.ts` | Simpan *timestamp* ISO-8601 penuh pada kasus hukum; jalankan *cron* cek SLA 4j/24j/48j & eskalasi otomatis sesuai spesialisasi; jalankan *cron* harian status langganan (`Aktif → H-7 → Masa tenggang 7 hari → Terkunci`); tambahkan injeksi meta tag `og:title`, `og:description`, `og:image` di server untuk `/berita/:id`, `/gampong/:slug`, dan `/program/:slug` + tombol bagikan `wa.me` nyata. |

### Fase 3 — Refactoring Arsitektur, Aksesibilitas WCAG AA & Penjaminan Mutu (Minggu 8–9)

| ID | Pekerjaan Perbaikan | Komponen / Area Terdampak | Kriteria Selesai (*Definition of Done*) |
|---|---|---|---|
| **FIX-14** | **Dekomposisi *God Components* & Backend Modular** | `src/features/*`, `src/components/ui/*`, `server/{routes,services,middleware,db}/*` | Pecah `PublicViews`, `WargaPortal`, `GampongPortal`, `AdminPanel`, dan `server.ts` menjadi modul fokus (<300 baris/file); satukan form warga yang terduplikasi; adopsi **TanStack Query** untuk sinkronisasi cache antar tampilan & *auto-refresh* Admin Panel; pindahkan seluruh warna heksadesimal ke token `@theme` di `src/index.css`. |
| **FIX-15** | **Kepatuhan Aksesibilitas WCAG 2.1 AA** | Komponen UI bersama (`Modal`, `FormField`, `Tabs`, `Table`, `Toast`) | Semua input terikat `htmlFor`/`id`; semua modal mendukung `Esc` + *focus trap*; seluruh navigasi memakai `<a href>` + `aria-current="page"`; landmark `<main>` & `<h1>` konsisten di setiap halaman/tab; kontras teks >= 4.5:1; *dialog* konfirmasi seragam untuk semua aksi sensitif. |
| **FIX-16** | **Pengujian Otomatis, Observabilitas & Dokumentasi** | `tests/`, CI workflow, `README.md`, `package.json`, `tsconfig.json` | Aktifkan TypeScript `"strict": true` & versi stabil; tambahkan ESLint + Prettier; buat *unit/integration tests* (RBAC, isolasi data rahasia, validasi NIK/SOP, kalkulasi kuota & keuangan) serta *E2E tests* alur utama warga/keuchik/admin; pasang *structured logging*, *error tracking* (Sentry), dan `README.md` operasional. |

---

## 5. Matriks Risiko Jika Perbaikan Tidak Dilakukan

| Risiko | Probabilitas | Dampak | Pemicu Utama |
|---|---|---|---|
| **Kebocoran Perkara Hukum Aparatur & Data Pribadi Anak (Sanksi UU PDP & Kehilangan Kepercayaan)** | Sangat Tinggi | Katastrofik | Endpoint `/api/gampong/:id/legal-cases` & `/api/state` terbuka tanpa autentikasi; sandi admin tunggal. |
| **Hilangnya Seluruh Data Operasional & Catatan Keuangan Yayasan** | Sangat Tinggi | Katastrofik | File `/tmp/yps_platform_state.json` otomatis terhapus pada setiap restart server/container. |
| **Kerugian Finansial / Penyalahgunaan Kuota AI & Tagihan Fiktif** | Tinggi | Tinggi | `/api/subscriptions/pay`, `/api/sunat/pay`, dan `/api/ai/compose-news` terbuka tanpa verifikasi. |
| **Kegagalan Adopsi di Lapangan (Warga & Keuchik Bingung / Situs Berat)** | Tinggi | Tinggi | Aset 4,94 MB gagal muat di jaringan 3G desa; `PortalSwitchModal` 7 peran & jargon birokratis membingungkan; 318 gampong tidak ada di pilihan form. |

---

*Lanjutkan ke dokumen pendamping [02-RENCANA-PENGEMBANGAN-LANJUTAN-SIMPLE-PUBLIC-UX.md](file:///c:/Users/Digitalisasi/Downloads/PPSAC-main/PPSAC-main/docs/02-RENCANA-PENGEMBANGAN-LANJUTAN-SIMPLE-PUBLIC-UX.md) untuk blueprint transformasi UX publik yang sangat sederhana dengan arsitektur back-end otomatis yang canggih.*
