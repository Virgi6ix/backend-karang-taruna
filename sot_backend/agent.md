# agent.md — Kontrak Agen Backend SIP Karang Taruna Desa Malasari

Dokumen ini mengikat seluruh agen AI yang mengerjakan pengembangan backend REST API proyek **SIP Karang Taruna Desa Malasari**.

---

## 1. Project Identity
- **Nama Proyek:** Backend API — Sistem Informasi Pengelolaan Data Anggota & Kegiatan Karang Taruna Desa Malasari
- **Stack Terkunci:** Node.js (v20+/v24+) · Express.js · MySQL 8+ (`mysql2/promise`) · `jsonwebtoken` · `bcryptjs` · `cors` · `helmet` · `dotenv`
- **Lokasi Kode Backend:** `backend/` (terpisah dari frontend React-Vite di root agar dependensi tidak bercampur)
- **Format API:** REST JSON `/api/v1/*` dengan response envelope `{ success, message, data, meta }`

---

## 2. Urutan Prioritas Source of Truth (SOT)
Apabila terjadi perbedaan antara asumsi, prompt lanjutan, atau kode yang ada:
1. `sot_backend/docs/prd.md` *(Kebutuhan bisnis, aktor, batasan masalah, NFR)*
2. `sot_backend/database/demoData.sql` *(Skema tabel, tipe kolom, relasi FK, enum, dan seed resmi)*
3. `sot_backend/docs/API_SPECH.md` *(Kontrak endpoint, payload request/response, status code)*
4. `sot_backend/docs/implementation_plan.md` *(Struktur folder & tahapan phase gate)*
5. `docs/sot/*` *(Referensi SOT Frontend 01–07 untuk penyelarasan UI)*

Jika ditemukan ambiguitas atau kebutuhan perubahan skema/kontrak API, **berhenti dan tanyakan** sebelum melakukan perubahan.

---

## 3. Aturan Wajib (Mandatory Rules)
1. **Raw Parameterized SQL Only:** Seluruh query database wajib menggunakan `mysql2/promise` dengan placeholder `?` (`pool.execute(sql, params)` atau `connection.execute(sql, params)`).
2. **Pemisahan Layer Ketat:**
   - `routes/` → definisi path & pemetaan middleware.
   - `middleware/` → auth JWT, guard role, validasi request, `notFound`, `errorHandler`.
   - `controllers/` → ekstrak `req.body/params/query`, panggil `service`, kirim respon via `sendSuccess()` / `sendError()`. Tidak boleh ada SQL atau logika bisnis kompleks di controller.
   - `services/` → orkestrasi logika bisnis, validasi aturan domain, transaksi multi-tabel (`withTransaction`), dan transformasi/agregasi data.
   - `repositories/` → satu-satunya layer yang boleh mengeksekusi query SQL dan memetakan baris tabel (`snake_case`) ke objek domain (`camelCase`).
3. **Transaksi SQL Atomik:** Setiap aksi penulisan multi-tabel (`register`, tambah/ubah `kegiatan` + `kegiatan_peserta`, bulk `absensi`, `verify` anggota, `reset-demo`) wajib memakai `withTransaction`.
4. **Centralized Error Handling:** Gunakan `AppError` + `asyncHandler`; tangkap seluruh error di `middleware/errorHandler.js` agar tidak ada unhandled promise rejection atau kebocoran stack trace di produksi.
5. **Phase-Gated Execution:** Kerjakan **hanya** phase yang sedang aktif pada `implementation_plan.md`. Setelah selesai satu phase dan seluruh checklist lulus, **STOP** dan laporkan hasil verifikasi untuk mendapatkan persetujuan user sebelum masuk ke phase berikutnya.

---

## 4. Larangan Keras (Hard Prohibitions)
- **DILARANG menggunakan ORM atau Query Builder apa pun** (`Prisma`, `Sequelize`, `TypeORM`, `Mongoose`, `Knex`, `Drizzle`, dll.).
- **DILARANG melakukan string concatenation atau template literal berisi variabel user dalam string SQL** (misal: `` `SELECT * FROM anggota WHERE id = '${id}'` `` atau `'... ' + req.query.search`). Untuk pengurutan dinamis (`ORDER BY`) atau daftar kolom yang diizinkan, wajib menggunakan **allowlist dictionary** yang memetakan key aman ke string SQL statis.
- **DILARANG mengimplementasikan fitur keuangan** dalam bentuk apa pun (kas, iuran, donasi, anggaran, saldo, transaksi keuangan, LPJ keuangan).
- **DILARANG mengubah SOT, skema database `demoData.sql`, atau kontrak `API_SPECH.md` secara sepihak** tanpa persetujuan user.
- **DILARANG melompati phase** atau mengerjakan fitur phase berikutnya secara diam-diam.
- **DILARANG memodifikasi kode frontend (`src/*` di root)** kecuali saat diminta secara eksplisit pada sesi integrasi frontend.
