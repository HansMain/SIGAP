# SIGAP — Sarana Informasi Gerakan Aktivitas Pendampingan

**SIGAP** adalah platform portal orang tua dan pendampingan literasi anak berbasis web untuk jenjang Sekolah Dasar (SD). Sistem ini menghubungkan **Sekolah**, **Wali Kelas**, **Orang Tua Siswa**, dan **Kepala Sekolah** dalam satu ruang kerja terpadu untuk memantau pengumuman resmi, perkembangan nilai tugas/ujian beserta catatan khusus guru, jurnal pendampingan membaca di rumah, serta rekomendasi bacaan literasi otomatis yang menyesuaikan **usia, tingkat kelas, dan capaian nilai terhadap KKM**.

Portal ini dirancang **universal** (dapat digunakan oleh sekolah dasar mana pun tanpa *hardcode* nama sekolah), **responsif** di komputer, tablet, maupun ponsel (Android & iPhone Safari), serta dilengkapi pemisahan fisik **Backend (`BE - SIGAP`)** dan **Frontend (`FE - SIGAP`)**.

---

## Daftar Isi
1. [Fitur Utama & Hak Akses 4 Peran](#1-fitur-utama--hak-akses-4-peran)
2. [Teknologi yang Digunakan](#2-teknologi-yang-digunakan)
3. [Struktur Proyek (`BE - SIGAP` & `FE - SIGAP`)](#3-struktur-proyek-be---sigap--fe---sigap)
4. [Prasyarat & Panduan Setup Lengkap (Dari Awal)](#4-prasyarat--panduan-setup-lengkap-dari-awal)
5. [Akun Awal & Urutan Pengaturan Pertama Kali](#5-akun-awal--urutan-pengaturan-pertama-kali)
6. [Panduan Penggunaan: Akun ADMIN SEKOLAH](#6-panduan-penggunaan-akun-admin-sekolah)
7. [Panduan Penggunaan: Akun GURU / WALI KELAS](#7-panduan-penggunaan-akun-guru--wali-kelas)
8. [Panduan Penggunaan: Akun ORANG TUA SISWA](#8-panduan-penggunaan-akun-orang-tua-siswa)
9. [Panduan Penggunaan: Akun KEPALA SEKOLAH](#9-panduan-penggunaan-akun-kepala-sekolah)
10. [Pertanyaan Umum & Solusi Masalah (FAQ)](#10-pertanyaan-umum--solusi-masalah-faq)

---

## 1. Fitur Utama & Hak Akses 4 Peran

| Fitur | Ringkasan |
| --- | --- |
| **Manajemen Data Induk Fleksibel** | Profil sekolah universal, pergantian tahun ajaran & salin struktur kelas/mapel, manajemen akun 4 peran, rombongan kelas, dan profil siswa (mendukung >1 anak per akun orang tua). |
| **Nilai Tugas/Ujian, KKM per Mapel & Catatan Guru** | Wali kelas bebas mengatur mata pelajaran dan standar KKM khusus di kelasnya, menginput nilai tugas/ulangan/PTS/PAS/praktik, serta mengirim catatan personal untuk orang tua. |
| **Rekomendasi Literasi Adaptif (Rule-Based + API Literatur)** | Mesin rekomendasi otomatis memadukan usia, tingkat kelas, dan capaian KKM (*Penguatan Dasar* untuk `< KKM`, *Pengayaan Prestasi* untuk `≥ KKM`, atau *Literasi Harian*), terintegrasi dengan katalog digital gratis (Open Library & Project Gutenberg). |
| **Jurnal Pendampingan & Lencana Apresiasi** | Orang tua mencatat aktivitas membaca di rumah; wali kelas memverifikasi serta mengirim umpan balik dan lencana apresiasi (*Hebat*, *Konsisten*, *Kreatif*, dll.). |
| **Info Sekolah, Kalender & Agenda Kelas** | Publikasi pengumuman resmi sekolah (dengan fitur sematkan), kalender akademik, dan agenda khusus per kelas. |
| **Dasbor Monitoring Eksekutif** | Statistik partisipasi orang tua, grafik perbandingan antar kelas, tren 6 minggu terakhir, distribusi fokus literasi & respons anak, serta rekapitulasi tabel per kelas. |
| **Keamanan Sesi & RBAC** | Enkripsi kata sandi menggunakan `bcryptjs`, sesi cookie `HttpOnly` bertanda tangan HMAC-SHA256, serta pembatasan akses ketat per peran dan per kelas/anak. |

---

## 2. Teknologi yang Digunakan

- **Backend (`BE - SIGAP`):** Node.js, Express.js, TypeScript, Prisma ORM, MySQL / MariaDB (XAMPP), Zod, `bcryptjs`, `cookie-parser`, `cors`.
- **Frontend (`FE - SIGAP`):** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 (token warna OKLCH), Framer Motion, Recharts, Lucide Icons, Google Fonts (*Bricolage Grotesque* & *Plus Jakarta Sans*).
- **Sumber Literatur Digital Gratis:** Open Library API & Project Gutenberg (Gutendex) dengan *caching* dan kurasi cadangan.

---

## 3. Struktur Proyek (`BE - SIGAP` & `FE - SIGAP`)

Workspace ini dipisahkan menjadi **2 folder utama** agar pemeliharaan tampilan dan logika server tetap terisolasi rapi:

```text
SIGAP/
├── BE - SIGAP/                 ← BACKEND (Server API, Database MySQL, Keamanan & Rule Engine)
│   ├── database/               ← sigap_schema.sql (skema SQL siap impor ke phpMyAdmin)
│   ├── prisma/                 ← schema.prisma (struktur tabel) & seed.ts (reset akun Admin awal)
│   ├── src/
│   │   ├── config/prisma.ts    ← Koneksi ke database MySQL
│   │   ├── middleware/auth.ts  ← Keamanan login (bcrypt), sesi cookie & pembatasan hak akses
│   │   ├── engine/
│   │   │   ├── rule-engine.ts      ← Mesin rekomendasi literasi (Usia, Kelas & Status KKM)
│   │   │   └── literature-api.ts   ← Integrasi API literatur gratis (Open Library & Gutenberg)
│   │   ├── routes/             ← Endpoint REST API untuk seluruh fitur
│   │   └── server.ts           ← Server Backend Express (Port 4000)
│   └── .env.example            ← Template konfigurasi environment Backend
│
├── FE - SIGAP/                 ← FRONTEND (Tampilan Web, Sistem Desain OKLCH & Halaman Pengguna)
│   ├── src/
│   │   ├── app/                ← Halaman setiap menu portal + tokens.css, base.css, globals.css
│   │   ├── components/         ← Komponen tampilan interaktif & responsif
│   │   └── lib/                ← Koneksi proxy ke BE - SIGAP, format tanggal & konfigurasi menu
│   ├── next.config.ts          ← Penerusan otomatis /api/* ke BE - SIGAP (Port 4000)
│   └── .env.example            ← Template konfigurasi environment Frontend
│
├── design.md                   ← Spesifikasi sistem desain & token UI SIGAP
└── package.json                ← Script pintasan untuk menjalankan BE & FE dari root
```

---

## 4. Prasyarat & Panduan Setup Lengkap (Dari Awal)

### Prasyarat
- **Node.js** versi `20+` (disarankan LTS) beserta `npm`
- **MySQL / MariaDB** (paling mudah menggunakan **XAMPP** pada port `3306`)
- **Git**

### Langkah 1 — Clone Repository
```powershell
git clone https://github.com/HansMain/SIGAP.git
cd SIGAP
```

### Langkah 2 — Siapkan Database MySQL (XAMPP)
1. Buka **XAMPP Control Panel** lalu klik **Start** pada modul **MySQL** (pastikan berjalan di port `3306`).
2. Buat database baru bernama **`sigap_db`** melalui **phpMyAdmin** (`http://localhost/phpmyadmin`) atau terminal MySQL:
   ```sql
   CREATE DATABASE sigap_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

### Langkah 3 — Konfigurasi File Environment (`.env`)
File `.env` dan `.env.local` sengaja **tidak disertakan** di repository demi keamanan. Salin dari file contoh berikut lalu sesuaikan isinya:

**Backend (`BE - SIGAP/.env`):**
```powershell
copy "BE - SIGAP\.env.example" "BE - SIGAP\.env"
```
Buka `BE - SIGAP/.env` dan sesuaikan:
```env
DATABASE_URL="mysql://root:@127.0.0.1:3306/sigap_db"
AUTH_SECRET="ganti-dengan-teks-acak-panjang-minimal-32-karakter"
PORT=4000
FRONTEND_ORIGIN="http://localhost:3000"
GEMINI_API_KEY=""
```
*(Jika MySQL Anda memakai password, ubah `root:` menjadi `root:password_anda` pada `DATABASE_URL`.)*

**Frontend (`FE - SIGAP/.env.local`):**
```powershell
copy "FE - SIGAP\.env.example" "FE - SIGAP\.env.local"
```
Pastikan isi `FE - SIGAP/.env.local` mengarah ke server Backend:
```env
BACKEND_URL="http://127.0.0.1:4000"
```

### Langkah 4 — Install Dependensi & Buat Tabel Database
Jalankan dari folder root `SIGAP`:
```powershell
# 1. Install dependensi Backend & Frontend
npm --prefix "BE - SIGAP" install
npm --prefix "FE - SIGAP" install

# 2. Sinkronisasi tabel database MySQL (Prisma) & buat 1 akun Admin utama
npm run db:push
npm run db:seed
```
*(Alternatif: Anda juga dapat mengimpor file `BE - SIGAP/database/sigap_schema.sql` secara manual melalui **phpMyAdmin**, lalu jalankan `npm run db:seed` untuk membuat akun Admin awal.)*

### Langkah 5 — Menjalankan Aplikasi
Buka **2 terminal terpisah** di folder root `SIGAP`:

- **Mode Pengembangan (Development):**
  - Terminal 1 (Backend): `npm run dev:be`
  - Terminal 2 (Frontend): `npm run dev:fe`

- **Mode Produksi (Lebih Cepat & Ringan untuk Pemakaian Harian / HP):**
  - Build sekali (atau ulangi setiap kali ada perubahan kode):
    ```powershell
    npm run build:be
    npm run build:fe
    ```
  - Terminal 1 (Backend): `npm run start:be`
  - Terminal 2 (Frontend): `npm run start:fe`

Setelah kedua server berjalan, buka browser dan akses:
- **Di komputer yang sama:** `http://localhost:3000`
- **Di HP/tablet pada jaringan Wi-Fi yang sama:** `http://<IP-Komputer-Anda>:3000` *(cek IP dengan perintah `ipconfig` di Command Prompt)*

---

## 5. Akun Awal & Urutan Pengaturan Pertama Kali

Database awal dibuat **bersih tanpa data contoh** dan hanya menyediakan **1 Akun Administrator Utama**:

- **Email:** `admin@sigap.sch.id`
- **Kata Sandi:** `admin123`

### Urutan Pengaturan Pertama Kali (Agar Semua Menu Berjalan Lancar)
1. **Admin** login → buka **Data Induk** → tab **Profil Sekolah** → isi nama sekolah, telepon, email, dan alamat sekolah Anda.
2. **Admin** → tab **Akun Saya** → ubah nama, email, dan kata sandi Admin sesuai keinginan (sangat disarankan).
3. **Admin** → tab **Tahun Ajaran** → klik **Tambah Tahun Ajaran** dan centang *Jadikan tahun ajaran aktif berjalan*.
4. **Admin** → tab **Akun Pengguna** → buat akun untuk **Guru / Wali Kelas**, **Orang Tua Siswa**, dan **Kepala Sekolah**.
5. **Admin** → tab **Kelas** → buat daftar kelas (misal *Kelas 1A*, *Kelas 2A*, dst.) dan pilih **Wali Kelas** untuk tiap kelas.
6. **Admin** → tab **Siswa** → masukkan data siswa (NISN, nama, tanggal lahir) lalu pilih **Kelas** dan tautkan ke **Akun Orang Tua** masing-masing.
7. **Admin / Guru** → buka **Katalog Literasi** → gunakan **Generator API Literatur Otomatis** untuk mengisi panduan bacaan sekolah (atau tambah manual).
8. **Guru / Wali Kelas** login → buka **Nilai & Mapel** → tambahkan **Mata Pelajaran & KKM** khusus untuk kelasnya → mulai menginput **Nilai Tugas/Ujian & Catatan Orang Tua**.

---

## 6. Panduan Penggunaan: Akun ADMIN SEKOLAH

**Pengguna:** Staf Tata Usaha / Operator / IT Sekolah.  
**Hak akses:** Penuh (mengatur data sekolah, tahun ajaran, akun, kelas, siswa, pengumuman sekolah, dan katalog literasi).

### 6.1. Menu **Beranda**
- Menampilkan **Ringkasan Operasional** (siswa aktif, akun pengguna, materi literasi, serta total nilai & jurnal).
- Menampilkan **Kesiapan Portal Sekolah** (checklist interaktif persentase tahapan pengaturan awal).
- Menampilkan **Pengumuman Terbaru** beserta pintasan kelola info.

### 6.2. Menu **Data Induk**
Menu ini memiliki **6 tab** yang dapat digeser pada layar HP maupun diklik di komputer:

1. **Tab Profil Sekolah:** Atur Nama Sekolah, Nomor Telepon, Email Resmi Sekolah, dan Alamat Sekolah. Nama sekolah di seluruh tampilan portal akan langsung berubah otomatis.
2. **Tab Tahun Ajaran:**
   - **Tambah / Edit Tahun Ajaran:** Atur format tahun (misal `2026/2027`), Semester (*Ganjil* / *Genap*), dan rentang tanggal.
   - **Aktifkan:** Tetapkan tahun ajaran yang sedang berjalan.
   - **Salin Kelas:** Saat pergantian semester/tahun ajaran baru, salin seluruh struktur kelas, wali kelas, dan mata pelajaran dari periode sebelumnya dalam satu klik.
   - **Hapus:** Menghapus tahun ajaran yang belum memiliki data kelas.
3. **Tab Akun Pengguna:** Buat akun untuk *Guru / Wali Kelas*, *Orang Tua Siswa*, *Kepala Sekolah*, atau *Admin Sekolah* tambahan; cari pengguna; serta aktifkan/nonaktifkan akun tanpa menghapus riwayat data.
4. **Tab Kelas:** Tambah dan edit rombongan kelas (tingkat 1–6 SD) beserta penetapan Wali Kelas. *(KKM diatur per mata pelajaran oleh masing-masing guru).*
5. **Tab Siswa:** Tambah data siswa (NISN, jenis kelamin, nama, tanggal lahir untuk kalkulasi usia otomatis), tetapkan kelas, dan tautkan ke akun Orang Tua (satu akun orang tua dapat ditautkan ke lebih dari satu anak).
6. **Tab Akun Saya:** Ubah nama lengkap, email login, No. HP, atau ganti kata sandi Admin — perubahan nama dan email langsung tampil otomatis tanpa refresh manual.

### 6.3. Menu **Info Sekolah**
- Publikasikan **Pengumuman Sekolah**, **Kalender Akademik** (dengan tanggal kegiatan), atau **Agenda Kelas** tertentu.
- Centang **Sematkan di bagian paling atas portal** untuk informasi penting, gunakan filter kategori/pencarian, dan hapus informasi yang sudah lewat.

### 6.4. Menu **Katalog Literasi**
- **Generator API Literatur Otomatis (Gratis):** Pilih *Usia Anak*, *Tingkat Kelas*, *Program KKM* (*Di Bawah KKM*, *Di Atas KKM*, atau *Literasi Harian*), dan opsional *Topik/Mapel*. Klik **Cari** untuk menelusuri buku dan simpan satu per satu, atau klik **Auto** untuk otomatis menyimpan 2 materi ke katalog sekolah.
- **Tambah Materi Manual:** Input kode, fokus literasi, topik mapel, judul, deskripsi, panduan langkah pendampingan per baris, rentang usia/kelas, target KKM, durasi, dan prioritas.
- Admin juga dapat mengaktifkan/menonaktifkan, mengedit, atau menghapus materi.

### 6.5. Menu **Dasbor Monitoring**
- Memantau statistik partisipasi orang tua, total jurnal, tingkat verifikasi guru, rata-rata durasi pendampingan, grafik perbandingan kelas, tren 6 minggu, dan tabel rekapitulasi seluruh kelas.

---

## 7. Panduan Penggunaan: Akun GURU / WALI KELAS

**Pengguna:** Wali Kelas SD yang ditugaskan pada satu atau lebih kelas.  
**Hak akses:** Khusus mengelola siswa, mata pelajaran, KKM, nilai, agenda, dan jurnal pada **kelas ampuan saja**.

### 7.1. Menu **Beranda**
- Menampilkan ringkasan siswa aktif, jumlah mapel & KKM, antrean **Jurnal Menunggu Umpan Balik** (dengan tombol langsung **Beri Apresiasi**), serta daftar kelas ampuan.

### 7.2. Menu **Nilai & Mapel**
1. **Tab Mapel & KKM Kelas:** Tambahkan mata pelajaran (misal *Bahasa Indonesia*, *Matematika*, *IPAS*) beserta **Standar KKM** masing-masing mapel di kelas ampuan.
2. **Tab Nilai & Catatan:** Klik **Input Nilai**, pilih siswa dan mata pelajaran (KKM terisi otomatis), pilih jenis penilaian (*Tugas Kelas*, *Ulangan Harian*, *PTS*, *PAS*, *Praktik*), isi skor `0–100`, dan tulis **Catatan Khusus Guru untuk Orang Tua**.
   - **Dampak Otomatis:** Nilai & catatan langsung tampil di portal orang tua. Nilai `< KKM` memprioritaskan rekomendasi bacaan **Penguatan Dasar**, sedangkan nilai `≥ KKM` menyajikan bacaan **Pengayaan Prestasi**.

### 7.3. Menu **Jurnal & Apresiasi**
- Memantau seluruh jurnal membaca siswa kelas ampuan, memfilter berdasarkan siswa atau status verifikasi, lalu klik **Verifikasi & Beri Apresiasi** untuk menetapkan status (*Terverifikasi* atau *Catatan Bimbingan*), memilih **Lencana Apresiasi**, dan mengirim umpan balik ke orang tua.

### 7.4. Menu **Info & Agenda**
- Membaca pengumuman resmi sekolah dan membuat **Agenda Kelas** khusus untuk orang tua siswa di kelas ampuan.

### 7.5. Menu **Katalog Literasi**
- Menggunakan Generator API Literatur atau menambah materi manual, memfilter materi yang relevan dengan kelas ampuan, serta memverifikasi kelayakan materi.

### 7.6. Menu **Monitoring**
- Melihat perbandingan partisipasi dan tren literasi antar kelas dengan penanda khusus **Kelas Saya**.

---

## 8. Panduan Penggunaan: Akun ORANG TUA SISWA

**Pengguna:** Orang tua / wali murid.  
**Hak akses:** **Hanya data anak miliknya sendiri** (privasi siswa lain terjaga sepenuhnya).

### 8.1. Menu **Beranda**
- Menampilkan kartu profil setiap anak (kelas, usia, wali kelas, rata-rata nilai, pintasan cepat), catatan terbaru guru pada tugas/ujian, pengumuman sekolah, saran aktivitas pilihan, dan apresiasi jurnal terbaru.

### 8.2. Menu **Nilai & Catatan**
- Menampilkan ringkasan rata-rata nilai, jumlah tuntas (`≥ KKM`), dan jumlah perlu penguatan (`< KKM`), filter per anak (jika memiliki >1 anak), daftar nilai lengkap dengan kotak **Catatan Guru untuk Orang Tua**, serta tautan langsung ke **Rekomendasi Bacaan**.

### 8.3. Menu **Rekomendasi**
- Pilih profil anak di bagian atas (jika memiliki >1 anak).
- Menampilkan **Fokus Pendampingan KKM**, daftar **Sugesti Buku & Literatur Pilihan Otomatis** (bisa digeser, pratinjau detail, dan langsung **Catat Jurnal**), serta **Panduan Aktivitas Literasi Terverifikasi Sekolah** dengan langkah praktis 15–30 menit di rumah.

### 8.4. Menu **Jurnal Literasi**
- Catat progres kegiatan membaca (profil anak, judul kegiatan, tanggal, durasi menit, status selesai/progres, respons anak, catatan perkembangan).
- Pantau status verifikasi guru, lencana apresiasi, dan catatan umpan balik wali kelas. Jurnal yang belum diverifikasi masih dapat dihapus.

### 8.5. Menu **Info Sekolah**
- Melihat pengumuman resmi sekolah, kalender akademik, dan agenda kelas anak dengan fitur filter kategori serta pencarian.

---

## 9. Panduan Penggunaan: Akun KEPALA SEKOLAH

**Pengguna:** Pimpinan / Kepala Sekolah.  
**Hak akses:** **Monitoring Eksekutif (*View-Only*)** — hanya membaca data tanpa risiko mengubah data operasional.

### 9.1. Menu **Dasbor Monitoring** *(Halaman Utama saat Login)*
- **4 KPI Utama:** Partisipasi Orang Tua (%), Total Jurnal Pendampingan, Tingkat Verifikasi Guru (%), dan Rata-rata Durasi Literasi.
- **Grafik Interaktif:** Grafik batang perbandingan partisipasi & jurnal per kelas serta grafik area tren 6 minggu terakhir.
- **Analisis Fokus & Respons Anak:** Daftar fokus kegiatan terpopuler dan distribusi antusiasme siswa.
- **Tabel Rekapitulasi Per Kelas:** Daftar kelas, wali kelas, rasio siswa aktif, persentase partisipasi, total jurnal, terverifikasi, dan menunggu.

### 9.2. Menu **Info Sekolah**
- Memantau seluruh pengumuman sekolah, kalender akademik, dan agenda semua kelas dalam mode *view-only*.

---

## 10. Pertanyaan Umum & Solusi Masalah (FAQ)

- **Kenapa tombol "Tambah Kelas" tidak bisa diklik?**  
  Pastikan Admin sudah membuat minimal **1 Tahun Ajaran** di tab *Tahun Ajaran*.
- **Kenapa tombol "Tambah Siswa" tidak bisa diklik?**  
  Pastikan Admin sudah membuat minimal **1 Kelas** dan minimal **1 Akun Orang Tua**.
- **Kenapa Guru belum bisa mengklik "Input Nilai"?**  
  Pastikan Guru sudah menambahkan minimal **1 Mata Pelajaran & KKM** di tab *Mapel & KKM Kelas*, dan sudah ada siswa pada kelas ampuan tersebut.
- **Kenapa MySQL XAMPP gagal menyala (`MySQL shutdown unexpectedly` / Error 10013)?**  
  Biasanya port `3306` sedang dipakai layanan MySQL lain di Windows. Cek via CMD Administrator dengan `netstat -ano | findstr :3306`, hentikan PID yang bentrok, lalu klik **Start** lagi di XAMPP.
- **Kenapa muncul pesan "Tidak dapat terhubung ke server"?**  
  Pastikan 3 hal aktif: **MySQL XAMPP** (port `3306`), **Backend `BE - SIGAP`** (port `4000`), dan **Frontend `FE - SIGAP`** (port `3000`).
- **Bagaimana mereset database kembali kosong seperti awal (hanya 1 akun Admin)?**  
  Jalankan perintah berikut di root folder *(hati-hati: semua data lama di `sigap_db` akan terhapus)*:
  ```powershell
  npm run db:seed
  ```
