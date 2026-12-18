# Spesifikasi REST API — SIP Karang Taruna Desa Malasari (`API_SPECH.md`)

> **Base URL:** `/api/v1`  
> **Format:** JSON (`Content-Type: application/json`)  
> **Autentikasi:** Bearer JWT (`Authorization: Bearer <token>`)

---

## 1. Standard Response Envelope
Seluruh endpoint wajib mengembalikan struktur respons seragam berikut:

### Sukses
```json
{
  "success": true,
  "message": "Data anggota berhasil diambil",
  "data": {},
  "meta": null
}
```

### Sukses dengan Paginasi (`meta`)
```json
{
  "success": true,
  "message": "Daftar anggota berhasil diambil",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 32,
    "totalPages": 4
  }
}
```

### Error
```json
{
  "success": false,
  "message": "Validasi gagal pada input yang dikirim",
  "data": {
    "errors": {
      "nik": "NIK sudah terdaftar dalam sistem"
    }
  },
  "meta": null
}
```

---

## 2. HTTP Status Codes
| Kode | Makna | Penggunaan |
|---|---|---|
| `200` | OK | GET, PUT, PATCH, DELETE berhasil |
| `201` | Created | POST membuat resource baru berhasil |
| `400` | Bad Request | Parameter query/path tidak valid atau JSON malformed |
| `401` | Unauthorized | Token JWT hilang, kedaluwarsa, atau kredensial login salah |
| `403` | Forbidden | Peran (`role`) tidak berhak (misal `anggota` akses rute `admin`) |
| `404` | Not Found | Endpoint atau ID resource tidak ditemukan |
| `409` | Conflict | Duplikasi data unik (`nik` atau `email` sudah terdaftar) |
| `422` | Unprocessable Entity | Gagal validasi aturan bisnis (NIK ≠ 16 digit, regex HP, dll.) |
| `500` | Internal Server Error | Kesalahan tak terduga pada server atau koneksi database |

---

## 3. Health Check
### `GET /api/v1/health` *(Public)*
Menguji status server API dan koneksi pool MySQL (`SELECT 1`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Server SIP Karang Taruna dan koneksi MySQL sehat",
  "data": {
    "status": "UP",
    "database": "CONNECTED",
    "demoMode": true,
    "timestamp": "2026-12-11T06:45:00.000Z"
  },
  "meta": null
}
```

---

## 4. Public Portal (`/public/*`)
Endpoint tanpa token untuk mendukung halaman Landing (`/`), `/pengumuman-publik`, dan `/galeri-publik`.

### `GET /api/v1/public/landing` *(Public)*
Mengembalikan statistik ringkas, struktur pengurus periode aktif, agenda kegiatan terdekat/terbaru, 6 galeri terbaru, dan 3 pengumuman publik teratas.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Data landing publik berhasil diambil",
  "data": {
    "stats": {
      "totalAnggotaAktif": 22,
      "totalPengurusAktif": 9,
      "totalKegiatan": 12,
      "totalDusun": 4
    },
    "pengurusAktif": [
      { "id": "pg001", "jabatan": "Ketua", "anggotaId": "a001", "nama": "Budi Pratama", "dusun": "Dusun 1" }
    ],
    "kegiatan": [],
    "galeri": [],
    "pengumuman": []
  },
  "meta": null
}
```

### `GET /api/v1/public/pengumuman` *(Public)*
Query: `?kategori=all&search=` — hanya mengembalikan baris dengan `is_publik = 1`, terurut `is_pinned DESC, tanggal DESC`.

### `GET /api/v1/public/galeri` *(Public)*
Query: `?kegiatanId=all` — daftar tile galeri beserta nama kegiatan terkait.

---

## 5. Authentication & Profile (`/auth/*`)

### `POST /api/v1/auth/login` *(Public)*
**Request:**
```json
{
  "email": "admin@malasari.id",
  "password": "demo1234"
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "u001",
      "nama": "Admin Malasari",
      "email": "admin@malasari.id",
      "role": "admin",
      "anggotaId": null,
      "dusun": "Dusun 1"
    }
  },
  "meta": null
}
```

### `POST /api/v1/auth/register` *(Public)*
Mendaftarkan anggota baru dalam transaksi SQL: insert ke `anggota` dengan `status_anggota = 'menunggu'` dan insert ke `users` (`user_role = 'anggota'`, `is_active = 0` sampai diverifikasi admin).
**Request:**
```json
{
  "nama": "Raka Pratama",
  "nik": "3201151000099999",
  "email": "raka@malasari.id",
  "hp": "081234567899",
  "dusun": "Dusun 1",
  "password": "password123"
}
```
**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Pendaftaran berhasil. Akun Anda menunggu verifikasi admin.",
  "data": {
    "id": "a033",
    "nama": "Raka Pratama",
    "status": "menunggu"
  },
  "meta": null
}
```

### `GET /api/v1/auth/me` *(Admin, Anggota)*
Mengembalikan data user login saat ini beserta detail profil `anggota` (bila `anggotaId` ada).

### `PUT /api/v1/auth/change-password` *(Admin, Anggota)*
**Request:** `{ "oldPassword": "...", "newPassword": "..." }` (minimal 6 karakter, tervalidasi terhadap `password_hash` lama).

### `POST /api/v1/auth/forgot-password` *(Public)*
**Request:** `{ "email": "budi.pratama0@malasari.id" }` — Simulasi respons instruksi pemulihan kata sandi.

---

## 6. Dashboard (`/dashboard/*`)

### `GET /api/v1/dashboard/summary` *(Admin, Anggota)*
Mengembalikan KPI sesuai peran `req.user.role`:
- **Admin:** `{ totalAnggota, anggotaAktif, kegiatanBulanIni, rataRataKehadiran }`
- **Anggota:** `{ keaktifanSaya, kegiatanDiikuti, kegiatanMendatang, statusKeanggotaan }`
Ditambah `upcomingKegiatan` (4 agenda `direncanakan`/`berlangsung` terdekat) dan `latestPengumuman` (3 warta terbaru).

### `GET /api/v1/dashboard/charts` *(Admin, Anggota)*
Mengembalikan data grafik persis seperti `src/lib/stats.js`:
```json
{
  "success": true,
  "message": "Data grafik dashboard berhasil diambil",
  "data": {
    "trenKehadiran": [
      { "name": "Bakti Lingkunga...", "kehadiran": 75, "totalPeserta": 12, "hadir": 9 }
    ],
    "komposisiGender": [
      { "name": "Laki-laki", "value": 11, "color": "#10B981" },
      { "name": "Perempuan", "value": 11, "color": "#BEF264" }
    ],
    "komposisiDusun": [
      { "name": "Dusun 1", "total": 6 }
    ],
    "kegiatanPerBulan": [
      { "name": "Nov 26", "total": 4, "year": 2026, "month": 11, "prefix": "2026-11" }
    ],
    "kegiatanPerJenis": [
      { "name": "Lingkungan", "value": 2, "color": "#10B981" }
    ],
    "kegiatanPerStatus": [
      { "name": "Selesai", "value": 7, "color": "#10B981", "status": "selesai" },
      { "name": "Berlangsung", "value": 1, "color": "#FBBF24", "status": "berlangsung" },
      { "name": "Direncanakan", "value": 3, "color": "#22D3EE", "status": "direncanakan" },
      { "name": "Dibatalkan", "value": 1, "color": "#FB7185", "status": "dibatalkan" }
    ]
  },
  "meta": null
}
```

---

## 7. Anggota (`/anggota/*`) — *Admin Only*

### `GET /api/v1/anggota`
Query: `?search=&status=all&dusun=all&ageRange=all&sortBy=nama&sortOrder=asc&page=1&limit=10`
- `ageRange`: `all` | `<20` | `20-25` | `26-30` | `>30`
- Mengembalikan array anggota beserta `meta` paginasi.

### `GET /api/v1/anggota/:id`
Mengembalikan biodata lengkap anggota, persentase keaktifan (`persenKeaktifan`), serta riwayat kehadiran per kegiatan untuk halaman Detail & Kartu Anggota.

### `POST /api/v1/anggota`
Validasi wajib: `nama` (min 2 char), `nik` (16 digit angka & unik → `409` bila duplikat), `hp` (`HP_REGEX`), `email` (`EMAIL_REGEX`), `jk` (`L|P`), `tglLahir`, `dusun`.
**Request:**
```json
{
  "nama": "Bagas Pradipta",
  "nik": "3201151000088888",
  "email": "bagas@malasari.id",
  "tempatLahir": "Bogor",
  "tglLahir": "2003-04-12",
  "jk": "L",
  "dusun": "Dusun 2",
  "rt": "02",
  "rw": "01",
  "hp": "081298765432",
  "pendidikan": "S1",
  "pekerjaan": "Mahasiswa",
  "status": "aktif"
}
```
**Response `201 Created`:** Mengembalikan objek anggota baru termasuk `id` dan `tglGabung`.

### `PUT /api/v1/anggota/:id`
Memperbarui data anggota (cek keunikan NIK `AND id <> ?`).

### `PATCH /api/v1/anggota/:id/verify`
Mengubah status anggota pendaftar dari `menunggu` menjadi `aktif` dan mengaktifkan akun `users` terkait dalam transaksi SQL.

### `DELETE /api/v1/anggota/:id`
Menghapus anggota (mengembalikan `404` jika ID tidak ditemukan).

---

## 8. Periode & Pengurus (`/periode`, `/pengurus`)

### `GET /api/v1/periode` *(Admin, Anggota)*
Daftar periode kepengurusan (`p001`, `p002`).

### `GET /api/v1/pengurus` *(Admin, Anggota)*
Query: `?periodeId=p001` — Mengembalikan daftar jabatan pengurus di-JOIN dengan profil `anggota` (`nama`, `dusun`, `hp`, `status`), diurutkan berdasarkan `urutan_jabatan ASC`.

### `PUT /api/v1/pengurus/:id` *(Admin)*
**Request:** `{ "anggotaId": "a012" }` — Memperbarui pejabat pada slot jabatan pengurus tertentu.

---

## 9. Kegiatan & Kalender (`/kegiatan/*`)

### `GET /api/v1/kegiatan` *(Admin, Anggota)*
Query: `?search=&jenis=all&status=all` — Mengembalikan daftar kegiatan beserta `pesertaIds[]`, `dokumentasi[]`, dan objek `laporan`.

### `GET /api/v1/kegiatan/stats` *(Admin, Anggota)*
Mengembalikan `kegiatanPerBulan` (6 bulan), `kegiatanPerJenis`, `kegiatanPerStatus`, dan `kehadiranPerKegiatan` (persentase kehadiran tiap kegiatan selesai) untuk Tab Statistik di halaman Kegiatan.

### `GET /api/v1/kegiatan/kalender` *(Admin, Anggota)*
Query: `?year=2026&month=12` — Daftar kegiatan dalam bulan dan tahun yang diminta.

### `GET /api/v1/kegiatan/:id` *(Admin, Anggota)*
Detail 1 kegiatan lengkap (Info, `pesertaIds`, daftar peserta beserta status `absensi`, `dokumentasi`, `laporan`).

### `POST /api/v1/kegiatan` *(Admin)*
Transaksi SQL: insert ke `kegiatan` + batch insert `pesertaIds` ke `kegiatan_peserta`.

### `PUT /api/v1/kegiatan/:id` *(Admin)*
Transaksi SQL: update tabel `kegiatan` + sinkronisasi ulang `kegiatan_peserta` bila `pesertaIds` dikirim.

### `POST /api/v1/kegiatan/:id/dokumentasi` *(Admin)*
Menambahkan entri ke `kegiatan_dokumentasi` (`{ warna, caption }`).

### `PUT /api/v1/kegiatan/:id/laporan` *(Admin)*
Memperbarui `laporan_ringkasan`, `laporan_hasil`, `laporan_kendala` pada tabel `kegiatan`.

### `DELETE /api/v1/kegiatan/:id` *(Admin)*
Menghapus kegiatan (`ON DELETE CASCADE` membersihkan peserta, dokumentasi, dan absensi).

---

## 10. Peserta & Presensi (`/absensi/*`) — *Admin Only*

### `GET /api/v1/absensi/kegiatan`
Rekap semua kegiatan beserta `totalPeserta`, `hadirCount`, dan `rate` (`%`).

### `GET /api/v1/absensi/kegiatan/:kegiatanId`
Detail kegiatan + daftar peserta terdaftar + status masing-masing (`hadir|izin|sakit|alpa`) + counter agregat `{ hadir, izin, sakit, alpa }`.

### `PUT /api/v1/absensi/kegiatan/:kegiatanId/bulk`
Menyimpan/upsert seluruh presensi peserta untuk suatu kegiatan (termasuk tombol **"Hadirkan Semua"**) dalam satu transaksi SQL.
**Request:**
```json
{
  "records": [
    { "anggotaId": "a001", "status": "hadir" },
    { "anggotaId": "a008", "status": "izin" }
  ]
}
```
**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Presensi kegiatan berhasil disimpan",
  "data": {
    "kegiatanId": "k008",
    "counters": { "hadir": 8, "izin": 1, "sakit": 0, "alpa": 0 }
  },
  "meta": null
}
```

### `GET /api/v1/absensi/rekap-anggota`
Rekap partisipasi per anggota aktif (`hadir`, `izin`, `sakit`, `alpa`, `total`, `rate` `% keaktifan`).

---

## 11. Pengumuman & Galeri (`/pengumuman/*`, `/galeri/*`)

### `GET /api/v1/pengumuman` *(Admin, Anggota)*
Query: `?search=&kategori=all` — Urut `is_pinned DESC, tanggal DESC`.

### `POST /api/v1/pengumuman` *(Admin)*
**Request:** `{ "judul": "...", "isi": "...", "kategori": "Organisasi", "pinned": false, "publik": true }`

### `PUT /api/v1/pengumuman/:id` *(Admin)*
Memperbarui warta pengumuman (termasuk toggle `pinned` / `publik`).

### `DELETE /api/v1/pengumuman/:id` *(Admin)*

### `GET /api/v1/galeri` *(Admin, Anggota)*
Query: `?kegiatanId=all`

### `POST /api/v1/galeri` *(Admin)*
**Request:** `{ "kegiatanId": "k001", "caption": "...", "warna": "from-emerald-500 via-teal-600 to-forest-900" }`

### `DELETE /api/v1/galeri/:id` *(Admin)*

---

## 12. Laporan, Resume Kegiatan & Reset Demo

### `GET /api/v1/laporan/resume` *(Admin)*
Query: `?bulan=all&tahun=2026` (`bulan`: `'01'`..`'12'` atau `'all'`, `tahun`: `'2026'` atau `'all'`).

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Resume kegiatan berhasil disusun",
  "data": {
    "periodeLabel": "Tahun 2026",
    "summary": {
      "total": 12,
      "selesai": 7,
      "berlangsung": 1,
      "direncanakan": 3,
      "dibatalkan": 1,
      "avgAttendance": 80,
      "jenisTerbanyak": "Lingkungan (2 agenda)"
    },
    "tertinggi": { "id": "k005", "nama": "Pentas Seni Musik Akustik & Tari Tradisional", "hadir": 7, "totalPeserta": 8, "rate": 88 },
    "terendah": { "id": "k002", "nama": "Turnamen Futsal Pemuda Cup 2026", "hadir": 7, "totalPeserta": 10, "rate": 70 },
    "narasi": "Pada periode Tahun 2026, Karang Taruna Desa Malasari telah melaksanakan dan merencanakan total 12 kegiatan...",
    "rows": []
  },
  "meta": null
}
```

### `GET /api/v1/laporan/:type` *(Admin)*
`type`: `anggota` | `pengurus` | `kegiatan` | `kehadiran` (opsional `?periodeId=p001` untuk `pengurus`).

### `POST /api/v1/system/reset-demo` *(Admin)*
Hanya diizinkan bila `app_configs.demo_mode_enabled === 'true'`; mengeksekusi transaksi pemulihan seed data demo awal.
