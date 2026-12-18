# EXECUTION PROMPT — BACKEND PHASE 1: Project Foundation & Database Setup

Salin dan jalankan prompt berikut untuk memulai **Phase 1** implementasi backend SIP Karang Taruna Desa Malasari:

---

```text
Kamu adalah Senior Backend Engineer (Node.js + Express.js + MySQL 8+).

## Langkah Wajib Sebelum Menulis Kode
1. Baca seluruh dokumen Source of Truth (SOT) backend secara berurutan:
   - `sot_backend/agent.md`
   - `sot_backend/docs/prd.md`
   - `sot_backend/docs/implementation_plan.md`
   - `sot_backend/docs/API_SPECH.md`
   - `sot_backend/database/demoData.sql`
2. Inspect struktur workspace saat ini (pastikan folder frontend di root `src/` dan `package.json` frontend tidak terganggu).

## Tugas: Kerjakan HANYA Phase 1 (Project Foundation, Express Setup & Database Pool)
Buat aplikasi backend di folder `backend/` sesuai struktur pada `sot_backend/docs/implementation_plan.md`:

1. **Inisialisasi `backend/package.json` & `.env.example`:**
   - Package: `express`, `mysql2`, `dotenv`, `cors`, `helmet`, `bcryptjs`, `jsonwebtoken`.
   - Scripts: `start` (`node src/server.js`) dan `dev` (`node --watch src/server.js`).
   - `.env.example` berisi `PORT=5000`, `NODE_ENV=development`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=sip_karang_taruna`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CORS_ORIGIN=http://localhost:5173`.
   - Pastikan `.env` terdaftar di `.gitignore` jika belum ada.

2. **Database Pool & Transaction Helper (`backend/src/config/`):**
   - `env.js`: validasi dan ekspor konfigurasi env dengan default aman untuk pengembangan lokal.
   - `db.js`: buat connection pool `mysql2/promise` (`waitForConnections: true`, `connectionLimit: 10`), fungsi `pingDatabase()` (`SELECT 1`), serta helper transaksi `withTransaction(callback)` (`beginTransaction`, `commit`, `rollback`, `release`).
   - Impor/jalankan `sot_backend/database/demoData.sql` bila MySQL lokal aktif, atau sediakan skrip `npm run db:seed` di `backend/package.json` yang membaca dan mengeksekusi `../sot_backend/database/demoData.sql` dengan `multipleStatements: true` khusus proses seeding.

3. **Core Utilities & Middleware (`backend/src/utils/` & `backend/src/middleware/`):**
   - `utils/AppError.js`: class error operasional (`statusCode`, `details`).
   - `utils/asyncHandler.js`: wrapper handler async controller.
   - `utils/response.js`: helper `sendSuccess(res, { statusCode, message, data, meta })` dan `sendError(res, ...)` sesuai envelope `{ success, message, data, meta }` di `API_SPECH.md`.
   - `middleware/notFound.js`: mengembalikan `404` JSON standar untuk rute tak dikenal.
   - `middleware/errorHandler.js`: menangani `AppError`, error MySQL (`ER_DUP_ENTRY` → 409, koneksi DB gagal → 500), dan error JSON syntax (`400`) tanpa membocorkan stack trace di produksi.

4. **Health Check Layering (`repositories` → `services` → `controllers` → `routes`):**
   - `repositories/configRepository.js`: query `SELECT 1 AS ok` dan `SELECT config_key, config_value FROM app_configs WHERE config_key = ?` menggunakan placeholder `?`.
   - `controllers/healthController.js` & `routes/healthRoutes.js` & `routes/index.js`: mount `GET /api/v1/health`.
   - `src/app.js` & `src/server.js`: pasang `helmet`, `cors`, `express.json()`, routes `/api/v1`, `notFound`, `errorHandler`.

## Aturan Ketat
- DILARANG menggunakan ORM apa pun (`Prisma`, `Sequelize`, `TypeORM`, `Knex`).
- DILARANG string concatenation pada query SQL.
- DILARANG mengerjakan endpoint Phase 2+ (auth login/register, dashboard, anggota, kegiatan, dll.).
- Jangan menyentuh file frontend (`src/*` di root proyek).

## Verifikasi & Stop Condition
1. Jalankan `npm install` di dalam folder `backend/`.
2. Uji syntax & startup server (`node src/server.js` atau tes `GET /api/v1/health`). Jika MySQL lokal belum menyala atau kredensial belum diisi, laporkan status jujur hasil tes startup & cek syntax tanpa memalsukan koneksi DB.
3. **STOP** setelah Phase 1 selesai. Laporkan file yang dibuat, hasil verifikasi, dan minta persetujuan user sebelum melanjutkan ke Phase 2.
```
