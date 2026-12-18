# Product Requirements Document (PRD) — Backend SIP Karang Taruna Desa Malasari

> **Versi:** 1.0  
> **Lingkup:** REST API Backend (Node.js + Express.js + MySQL 8+)  
> **Proyek Terkait:** SIP Karang Taruna Desa Malasari (Frontend React-Vite)

---

## 1. Product Vision
Menyediakan layanan backend REST API yang andal, terstruktur, dan persisten bagi **Sistem Informasi Pengelolaan Data Anggota & Kegiatan Karang Taruna Desa Malasari (SIP Karang Taruna)** untuk menggantikan penyimpanan lokal browser (`localStorage` / `sessionStorage`) dengan basis data relasional MySQL 8+ yang aman, tervalidasi di sisi server, serta siap digunakan secara bersamaan oleh pengurus dan anggota melalui web maupun perangkat bergerak.

## 2. Problem Statement
Pada fase awal pengembangan (front-end only), seluruh data anggota, struktur pengurus, agenda kegiatan, presensi, pengumuman, dan galeri disimpan secara lokal di browser pengguna (`kt-malasari-v1`). Kondisi ini menimbulkan beberapa kendala operasional ketika sistem akan diimplementasikan di Desa Malasari:
1. Data tidak tersinkronisasi antar perangkat Admin dan Anggota.
2. Tidak ada autentikasi dan otorisasi server-side berbasis token (JWT) yang aman.
3. Risiko kehilangan data apabila cache browser dibersihkan atau berganti perangkat.
4. Validasi integritas data (seperti keunikan NIK 16 digit dan relasi peserta/presensi kegiatan) baru berjalan di sisi klien.

## 3. Goals & Non-Goals

### Goals
1. Menyediakan REST API berstandar `/api/v1/*` dengan format respons seragam (`{ success, message, data, meta }`).
2. Mempersistenkan seluruh entitas frontend (`periode`, `anggota`, `pengurus`, `kegiatan`, `kegiatan_peserta`, `kegiatan_dokumentasi`, `absensi`, `pengumuman`, `galeri`) beserta entitas operasional (`users`, `app_configs`) di MySQL 8+.
3. Menjamin keamanan akses dengan hashing password (`bcryptjs`), JSON Web Token (`jsonwebtoken`), pemisahan role `admin` dan `anggota`, serta **100% raw parameterized SQL queries** via `mysql2/promise`.
4. Menjaga kompatibilitas penuh dengan kontrak data frontend (field camelCase pada JSON response, format enum, aturan validasi, dan perhitungan statistik/resume kegiatan).

### Non-Goals (Out of Scope)
1. **Dilarang mencakup fitur keuangan organisasi** dalam bentuk apa pun (uang kas, iuran anggota, donasi, anggaran kegiatan, saldo, atau LPJ keuangan), sesuai batasan masalah SOT Frontend (`01-product.md`).
2. Tidak menyediakan fitur unggah file biner ke cloud storage eksternal pada fase ini (dokumentasi/galeri tetap mempertahankan preset gradasi/URL string sesuai model frontend saat ini).
3. Tidak mengimplementasikan notifikasi push/SMS/email gateway nyata (endpoint lupa password bersifat simulasi antarmuka/log).
4. Tidak menggunakan ORM (seperti Prisma, Sequelize, TypeORM, atau Knex).

## 4. Target Consumer & Actor
| Aktor / Konsumer | Tipe | Hak Akses Utama |
|---|---|---|
| **Publik / Pengunjung** | Unauthenticated | Mengakses data Landing Page (`/`), Pengumuman Publik (`is_publik = 1`), dan Galeri Publik. |
| **Anggota** | Authenticated (`role: anggota`) | Dashboard ringkas keaktifan pribadi, melihat struktur pengurus, melihat daftar/detail kegiatan & kalender, membaca pengumuman, melihat galeri, memperbarui profil & kata sandi sendiri. |
| **Admin** | Authenticated (`role: admin`) | Akses penuh: CRUD anggota, verifikasi pendaftar baru (`menunggu` -> `aktif`), kelola struktur pengurus per periode, CRUD kegiatan/peserta/dokumentasi/laporan kegiatan, input/bulk presensi, CRUD pengumuman & galeri, Resume Kegiatan, ekspor data, serta Reset Data Demo (jika diaktifkan pada mode demo). |
| **Pengurus** *(Bukan Peran Login)* | Entitas Data | Merupakan jabatan organisasi pada tabel `pengurus` yang terikat ke `periode` dan `anggota`. |

## 5. Database Schema Overview
Skema MySQL 8+ didefinisikan lengkap pada `sot_backend/database/demoData.sql` dengan 11 tabel berelasi (InnoDB, `utf8mb4_unicode_ci`):
1. **`app_configs`** *(Operasional)*: Menyimpan konfigurasi sistem (`demo_mode_enabled`, `nama_organisasi`, `desa`, `kecamatan`, `kabupaten`).
2. **`periode`**: Periode kepengurusan (`2024–2027` aktif, `2021–2024` demisioner).
3. **`anggota`**: Data induk 32+ anggota Karang Taruna (`nik` unik 16 digit, identitas, dusun, RT/RW, HP, pendidikan, pekerjaan, `status_anggota`).
4. **`users`** *(Operasional)*: Akun autentikasi (`admin` dan `anggota`), tertaut ke `anggota_id` untuk akun anggota.
5. **`pengurus`**: Penugasan jabatan struktur organisasi (`Ketua`, `Wakil Ketua`, `Sekretaris`, `Bendahara`, `Seksi-*`) per `periode_id`.
6. **`kegiatan`**: Agenda kegiatan organisasi beserta laporan non-keuangan (`laporan_ringkasan`, `laporan_hasil`, `laporan_kendala`) dan penanggung jawab (`pj_id`).
7. **`kegiatan_peserta`**: Tabel relasi many-to-many antara `kegiatan` dan `anggota` terdaftar (`pesertaIds[]`).
8. **`kegiatan_dokumentasi`**: Dokumentasi visual per kegiatan (`warna`, `caption`).
9. **`absensi`**: Catatan kehadiran anggota per kegiatan (`hadir`, `izin`, `sakit`, `alpa`) dengan kunci unik `(kegiatan_id, anggota_id)`.
10. **`pengumuman`**: Warta organisasi dengan flag `is_pinned` dan `is_publik`, terhubung ke penulis (`penulis_id`).
11. **`galeri`**: Arsip galeri visual yang terhubung ke `kegiatan_id`.

## 6. Functional Requirements (FR)
| ID | Kebutuhan Fungsional | Referensi Frontend |
|---|---|---|
| **FR-01** | **Autentikasi & Registrasi**: Login email + password menghasilkan JWT; registrasi publik membuat record `anggota` berstatus `menunggu` (plus akun non-aktif/pending); endpoint profil user aktif & ubah password; lupa password simulasi respons aman. | `03-routes-access.md`, `Login.jsx`, `Register.jsx` |
| **FR-02** | **Data Publik Landing & Portal**: Agregasi statistik publik (total anggota aktif, pengurus, kegiatan, dusun), daftar pengurus aktif, agenda terdekat, galeri & pengumuman `is_publik = 1`. | `Landing.jsx`, `PengumumanPublik.jsx`, `GaleriPublik.jsx` |
| **FR-03** | **Dashboard & Analitik Kegiatan**: Ringkasan KPI (varian `admin` dan `anggota`), tren kehadiran 6 kegiatan terakhir, komposisi gender & dusun, 6 bulan kegiatan per bulan, komposisi per bidang/jenis, dan komposisi per status. | `Dashboard.jsx`, `stats.js` |
| **FR-04** | **Manajemen Anggota (CRUD & Verifikasi)**: Pencarian, filter (`status`, `dusun`, rentang usia), sorting, paginasi, tambah/ubah dengan validasi ketat (`NIK` 16 digit unik, regex `HP`, `Email`), hapus, detail riwayat keaktifan & kartu anggota, serta verifikasi pendaftar `menunggu`. | `AnggotaList.jsx`, `AnggotaForm.jsx`, `AnggotaDetail.jsx` |
| **FR-05** | **Manajemen Pengurus per Periode**: Mengambil daftar periode & struktur pengurus beserta detail anggota, serta memperbarui pejabat pada jabatan tertentu (khusus `admin`). | `PengurusPage.jsx` |
| **FR-06** | **Manajemen Kegiatan & Kalender**: Filter kegiatan (jenis, status, pencarian), detail 4 tab (Info, Peserta & Kehadiran, Dokumentasi, Laporan), tambah/ubah kegiatan beserta relasi `pesertaIds` dalam transaksi SQL, serta endpoint grid kalender per bulan/tahun. | `KegiatanList.jsx`, `KegiatanForm.jsx`, `KegiatanDetail.jsx`, `KalenderPage.jsx` |
| **FR-07** | **Statistik Kegiatan**: Endpoint agregasi kegiatan per bulan (6 bulan terakhir), per jenis, per status, dan persentase kehadiran per kegiatan selesai. | `KegiatanList.jsx` (Tab Statistik) |
| **FR-08** | **Peserta & Presensi Kehadiran**: Rekap kehadiran per kegiatan & per anggota (`% keaktifan`), input presensi satuan maupun bulk ("Hadirkan Semua") dalam satu transaksi SQL dengan counter live `H/I/S/A`. | `AbsensiPage.jsx`, `AbsensiInput.jsx` |
| **FR-09** | **Warta Pengumuman**: Daftar pengumuman terurut `pinned` di atas, filter kategori & pencarian, CRUD khusus `admin`. | `PengumumanPage.jsx` |
| **FR-10** | **Galeri Dokumentasi**: Daftar foto/tile galeri dengan filter kegiatan, tambah & hapus dokumentasi khusus `admin`. | `GaleriPage.jsx` |
| **FR-11** | **Laporan & Resume Kegiatan**: Data laporan Anggota, Pengurus, Kegiatan, Kehadiran, serta tab **Resume Kegiatan** dengan filter bulan/tahun, ringkasan KPI, bidang terbanyak, rekor kehadiran tertinggi/terendah, dan narasi resume otomatis Bahasa Indonesia. | `LaporanPage.jsx` |
| **FR-12** | **Profil Self-Service & Reset Demo**: Anggota dapat melihat biodata, mengubah kata sandi sendiri, dan Admin dapat menjalankan reset data demo (ketika `app_configs.demo_mode_enabled = 'true'`). | `ProfilPage.jsx` |

## 7. Non-Functional Requirements (NFR)
1. **Keamanan Basis Data (Anti SQL-Injection)**: Seluruh query SQL wajib menggunakan parameterized query placeholder (`?`) melalui `mysql2/promise`. Dilarang keras menggunakan string concatenation atau template literal berisi input pengguna di dalam string SQL.
2. **Integritas Transaksional**: Operasi yang menyentuh lebih dari satu tabel (misal: `POST /auth/register`, `POST/PUT /kegiatan` beserta `kegiatan_peserta`, `PUT /absensi/kegiatan/:kegiatanId/bulk`, dan `POST /system/reset-demo`) wajib dibungkus dalam `BEGIN` / `COMMIT` / `ROLLBACK` (`connection.beginTransaction()`).
3. **Standardisasi Respons & Error Handling**: Seluruh endpoint wajib mengembalikan struktur JSON seragam `{ success, message, data, meta }` dengan HTTP status code yang tepat dan error handling terpusat (`errorHandler` middleware).
4. **Pemisahan Layer Kode**: Arsitektur wajib memisahkan tanggung jawab antara `routes` → `middleware` → `controllers` → `services` → `repositories`. Query SQL hanya boleh berada di layer `repositories`.
5. **Validasi Input Server-Side**: Validasi ulang seluruh aturan domain (`NIK` 16 digit unik, format `HP`, `Email`, panjang password min. 6 karakter, enum valid) sebelum masuk ke layer database.
6. **Keamanan Aplikasi Web**: Password di-hash menggunakan `bcryptjs` (cost >= 10), header HTTP diamankan dengan `helmet`, CORS dikonfigurasi per origin frontend yang diizinkan, serta endpoint sensitif diproteksi middleware autentikasi & otorisasi role.
