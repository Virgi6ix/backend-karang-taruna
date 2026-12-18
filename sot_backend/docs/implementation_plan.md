# Implementation Plan — Backend SIP Karang Taruna Desa Malasari

> **Prinsip Eksekusi:** Phase-Gated Development. Agent **wajib berhenti** di akhir setiap phase untuk verifikasi dan persetujuan user sebelum melanjutkan ke phase berikutnya.

---

## 1. Arsitektur Folder Modular Backend
Backend dibangun di direktori terpisah `backend/` (di root proyek) agar tidak mengganggu dependensi `package.json` frontend (`docs/sot/05-components.md`), dengan struktur modular berikut:

```text
backend/
├── .env.example
├── package.json
└── src/
    ├── app.js                      # Konfigurasi Express, middleware global, mounting routes /api/v1
    ├── server.js                   # Entry point HTTP server & graceful shutdown
    ├── config/
    │   ├── env.js                  # Loader & validasi environment variables (.env)
    │   └── db.js                   # Pool koneksi mysql2/promise + helper transaksi
    ├── middleware/
    │   ├── authMiddleware.js       # Verifikasi JWT Bearer & injeksi req.user
    │   ├── roleMiddleware.js       # Pembatasan peran ('admin', 'anggota')
    │   ├── validateMiddleware.js   # Wrapper validasi request body/query/params
    │   ├── notFound.js             # Handler 404 endpoint tidak ditemukan
    │   └── errorHandler.js         # Centralized error formatter (AppError & DB errors)
    ├── utils/
    │   ├── AppError.js             # Custom operational error class
    │   ├── asyncHandler.js         # Pembungkus async controller
    │   ├── response.js             # Helper sendSuccess / sendError envelope standar
    │   └── validators.js           # Regex & aturan validasi domain (NIK, HP, Email, Enum)
    ├── repositories/               # LAYER SQL MURNI (mysql2/promise parameterized queries)
    │   ├── configRepository.js
    │   ├── userRepository.js
    │   ├── anggotaRepository.js
    │   ├── pengurusRepository.js
    │   ├── kegiatanRepository.js
    │   ├── absensiRepository.js
    │   ├── pengumumanRepository.js
    │   ├── galeriRepository.js
    │   └── systemRepository.js
    ├── services/                   # LAYER LOGIKA BISNIS, TRANSAKSI & AGREGASI
    │   ├── authService.js
    │   ├── dashboardService.js
    │   ├── anggotaService.js
    │   ├── pengurusService.js
    │   ├── kegiatanService.js
    │   ├── absensiService.js
    │   ├── pengumumanService.js
    │   ├── galeriService.js
    │   ├── laporanService.js
    │   └── systemService.js
    ├── controllers/                # LAYER HTTP (parsing req, memanggil service, kirim response)
    │   ├── healthController.js
    │   ├── publicController.js
    │   ├── authController.js
    │   ├── dashboardController.js
    │   ├── anggotaController.js
    │   ├── pengurusController.js
    │   ├── kegiatanController.js
    │   ├── absensiController.js
    │   ├── pengumumanController.js
    │   ├── galeriController.js
    │   ├── laporanController.js
    │   └── systemController.js
    └── routes/                     # DEFINISI ENDPOINT /api/v1/*
        ├── index.js
        ├── healthRoutes.js
        ├── publicRoutes.js
        ├── authRoutes.js
        ├── dashboardRoutes.js
        ├── anggotaRoutes.js
        ├── pengurusRoutes.js
        ├── kegiatanRoutes.js
        ├── absensiRoutes.js
        ├── pengumumanRoutes.js
        ├── galeriRoutes.js
        ├── laporanRoutes.js
        └── systemRoutes.js
```

---

## 2. Rencana Implementasi Bertahap (Phase-Gated)

### Phase 0 — SOT & Database Schema Approval *(Saat Ini)*
- **Deliverables:** `sot_backend/database/demoData.sql`, `sot_backend/docs/prd.md`, `sot_backend/docs/implementation_plan.md`, `sot_backend/docs/API_SPECH.md`, `sot_backend/agent.md`, `sot_backend/EXECUTION_PROMPT_BACKEND_PHASE_1.md`.
- **Gate:** User mereview dan menyetujui seluruh dokumen SOT serta skema MySQL `demoData.sql`. Dilarang menulis kode `backend/` sebelum disetujui.

### Phase 1 — Project Foundation, Express Setup & Database Pool
- **Scope:**
  - Inisialisasi `backend/package.json` (`express`, `mysql2`, `dotenv`, `cors`, `helmet`, `bcryptjs`, `jsonwebtoken`).
  - Konfigurasi `env.js` & koneksi pool `mysql2/promise` (`config/db.js`) dengan dukungan transaksi `withTransaction()`.
  - Utilitas inti (`AppError.js`, `asyncHandler.js`, `response.js`) dan middleware dasar (`notFound.js`, `errorHandler.js`).
  - Endpoint `GET /api/v1/health` untuk menguji koneksi pool ke MySQL (`SELECT 1`) dan membaca `app_configs`.
  - Import & verifikasi eksekusi `sot_backend/database/demoData.sql` di MySQL 8+.
- **Exit Criteria:** Server berjalan bersih, `GET /api/v1/health` mengembalikan `200 OK` dengan status database terhubung. **STOP & tunggu approval.**

### Phase 2 — Authentication, Public Portal & Dashboard Analytics
- **Scope:**
  - Middleware `authMiddleware` (JWT) & `roleMiddleware` (`admin` / `anggota`).
  - Modul Auth: `POST /api/v1/auth/login`, `POST /api/v1/auth/register` (transaksi insert `anggota` + `users`), `GET /api/v1/auth/me`, `PUT /api/v1/auth/change-password`, `POST /api/v1/auth/forgot-password`.
  - Modul Publik: `GET /api/v1/public/landing`, `GET /api/v1/public/pengumuman`, `GET /api/v1/public/galeri`.
  - Modul Dashboard: `GET /api/v1/dashboard/summary` (varian `admin` & `anggota`) dan `GET /api/v1/dashboard/charts` (tren kehadiran, gender, dusun, kegiatan per bulan 6 bln, per jenis, per status).
- **Exit Criteria:** Login akun demo/user berfungsi dengan JWT, rute terproteksi menolak token tidak valid, dashboard mengembalikan agregasi persis seperti `src/lib/stats.js`. **STOP & tunggu approval.**

### Phase 3 — Master Data Anggota & Struktur Pengurus
- **Scope:**
  - Modul Anggota: `GET /api/v1/anggota` (search, filter `status`, `dusun`, `ageRange`, sort, pagination), `GET /api/v1/anggota/:id` (detail + riwayat kehadiran + `% keaktifan`), `POST /api/v1/anggota`, `PUT /api/v1/anggota/:id`, `PATCH /api/v1/anggota/:id/verify`, `DELETE /api/v1/anggota/:id`.
  - Validasi server-side `NIK` 16 digit unik, regex `HP`, format `Email`.
  - Modul Pengurus & Periode: `GET /api/v1/periode`, `GET /api/v1/pengurus?periodeId=...`, `PUT /api/v1/pengurus/:id` (admin-only).
- **Exit Criteria:** CRUD anggota tervalidasi penuh, penolakan duplikasi NIK mengembalikan `409 Conflict`, struktur pengurus per periode berfungsi. **STOP & tunggu approval.**

### Phase 4 — Core Operations: Kegiatan, Kalender & Presensi
- **Scope:**
  - Modul Kegiatan: `GET /api/v1/kegiatan` (filter jenis, status, bulan, search), `GET /api/v1/kegiatan/stats`, `GET /api/v1/kegiatan/kalender?year=YYYY&month=MM`, `GET /api/v1/kegiatan/:id` (lengkap dengan `pesertaIds`, `dokumentasi`, `laporan`, `pj`), `POST /api/v1/kegiatan` & `PUT /api/v1/kegiatan/:id` (transaksi sinkronisasi `kegiatan_peserta`), `POST /api/v1/kegiatan/:id/dokumentasi`, `PUT /api/v1/kegiatan/:id/laporan`, `DELETE /api/v1/kegiatan/:id`.
  - Modul Absensi: `GET /api/v1/absensi/kegiatan`, `GET /api/v1/absensi/kegiatan/:kegiatanId` (termasuk counter `H/I/S/A`), `PUT /api/v1/absensi/kegiatan/:kegiatanId/bulk` (transaksi upsert presensi satuan maupun "Hadirkan Semua"), `GET /api/v1/absensi/rekap-anggota`.
- **Exit Criteria:** Transaksi kegiatan & sinkronisasi peserta/absensi berjalan atomik tanpa orphan records. **STOP & tunggu approval.**

### Phase 5 — Informasi Kegiatan (Warta & Galeri), Laporan, Resume & System Utilities
- **Scope:**
  - Modul Pengumuman: `GET /api/v1/pengumuman`, `POST/PUT/DELETE /api/v1/pengumuman` (pin & flag publik).
  - Modul Galeri: `GET /api/v1/galeri`, `POST/DELETE /api/v1/galeri`.
  - Modul Laporan & Resume: `GET /api/v1/laporan/anggota`, `/laporan/pengurus`, `/laporan/kegiatan`, `/laporan/kehadiran`, serta `GET /api/v1/laporan/resume?bulan=...&tahun=...` (menghasilkan KPI ringkasan, bidang terbanyak, rekor kehadiran tertinggi/terendah, dan narasi otomatis Bahasa Indonesia).
  - Utilitas Demo: `POST /api/v1/system/reset-demo` (khusus `admin` dan hanya aktif jika `app_configs.demo_mode_enabled = 'true'`).
- **Exit Criteria:** Seluruh endpoint modul informasi, resume kegiatan, dan reset demo berjalan lengkap. **STOP & tunggu approval.**

### Phase 6 — Final Verification & Integration Readiness
- **Scope:**
  - Audit seluruh query di `repositories/` untuk memastikan zero SQL concatenation dan kepatuhan anti-ORM.
  - Uji coba skenario black-box HTTP (EP, BVA, Decision Table role guard, State Transition transaksi) terhadap seluruh endpoint `/api/v1/*`.
  - Memastikan server startup bersih tanpa warning dan menulis ringkasan hasil verifikasi akhir.
