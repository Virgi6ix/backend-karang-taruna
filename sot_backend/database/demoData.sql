-- ============================================================================
-- SIP Karang Taruna Desa Malasari — MySQL 8+ Schema & Seed Data (demoData.sql)
-- Konversi setia dari src/data/seed.js & src/store/auth.js (SOT Frontend 04)
-- Catatan:
--   - Kompatibel MySQL 8.0+ (InnoDB, utf8mb4_unicode_ci)
--   - Menghindari SQL reserved keywords sebagai nama kolom
--   - Tanggal seed relatif terhadap CURDATE() agar data selalu segar
--   - Password hash akun demo ('demo1234'): bcrypt cost 10
-- ============================================================================

CREATE DATABASE IF NOT EXISTS sip_karang_taruna
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sip_karang_taruna;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================================
-- 1. TABEL OPERASIONAL & KONFIGURASI
-- ============================================================================

CREATE TABLE IF NOT EXISTS app_configs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  config_key VARCHAR(64) NOT NULL,
  config_value VARCHAR(255) NOT NULL,
  config_group VARCHAR(40) NOT NULL DEFAULT 'general',
  description VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_app_configs_key (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. TABEL PERIODE KEPENGURUSAN
-- ============================================================================

CREATE TABLE IF NOT EXISTS periode (
  id VARCHAR(16) NOT NULL,
  nama_periode VARCHAR(40) NOT NULL,
  is_aktif TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_periode_aktif (is_aktif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. TABEL ANGGOTA
-- ============================================================================

CREATE TABLE IF NOT EXISTS anggota (
  id VARCHAR(16) NOT NULL,
  nik CHAR(16) NOT NULL,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(120) NULL,
  tempat_lahir VARCHAR(80) NOT NULL DEFAULT 'Bogor',
  tgl_lahir DATE NOT NULL,
  jk ENUM('L', 'P') NOT NULL,
  dusun ENUM('Dusun 1', 'Dusun 2', 'Dusun 3', 'Dusun 4') NOT NULL,
  rt VARCHAR(4) NOT NULL DEFAULT '01',
  rw VARCHAR(4) NOT NULL DEFAULT '01',
  hp VARCHAR(20) NULL,
  pendidikan ENUM('SD', 'SMP', 'SMA/SMK', 'D3', 'S1') NOT NULL DEFAULT 'SMA/SMK',
  pekerjaan VARCHAR(100) NULL,
  status_anggota ENUM('aktif', 'nonaktif', 'alumni', 'menunggu') NOT NULL DEFAULT 'aktif',
  tgl_gabung DATE NOT NULL,
  foto_url VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_anggota_nik (nik),
  KEY idx_anggota_status (status_anggota),
  KEY idx_anggota_dusun (dusun),
  KEY idx_anggota_nama (nama)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. TABEL USERS (AKUN LOGIN: HANYA ADMIN & ANGGOTA)
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(16) NOT NULL,
  anggota_id VARCHAR(16) NULL,
  nama VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  user_role ENUM('admin', 'anggota') NOT NULL DEFAULT 'anggota',
  dusun ENUM('Dusun 1', 'Dusun 2', 'Dusun 3', 'Dusun 4') NOT NULL DEFAULT 'Dusun 1',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_anggota_id (anggota_id),
  CONSTRAINT fk_users_anggota
    FOREIGN KEY (anggota_id) REFERENCES anggota (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. TABEL PENGURUS (STRUKTUR ORGANISASI PER PERIODE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS pengurus (
  id VARCHAR(16) NOT NULL,
  periode_id VARCHAR(16) NOT NULL,
  anggota_id VARCHAR(16) NULL,
  jabatan ENUM(
    'Ketua',
    'Wakil Ketua',
    'Sekretaris',
    'Bendahara',
    'Seksi Olahraga',
    'Seksi Seni & Budaya',
    'Seksi Humas',
    'Seksi Lingkungan',
    'Seksi Pendidikan'
  ) NOT NULL,
  urutan_jabatan TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pengurus_periode_jabatan (periode_id, jabatan),
  KEY idx_pengurus_anggota (anggota_id),
  CONSTRAINT fk_pengurus_periode
    FOREIGN KEY (periode_id) REFERENCES periode (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pengurus_anggota
    FOREIGN KEY (anggota_id) REFERENCES anggota (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. TABEL KEGIATAN
-- ============================================================================

CREATE TABLE IF NOT EXISTS kegiatan (
  id VARCHAR(16) NOT NULL,
  nama VARCHAR(180) NOT NULL,
  jenis ENUM(
    'Sosial',
    'Olahraga',
    'Seni & Budaya',
    'Pendidikan',
    'Lingkungan',
    'Rapat',
    'Keagamaan'
  ) NOT NULL,
  tanggal DATE NOT NULL,
  jam_mulai VARCHAR(8) NOT NULL DEFAULT '08:00',
  jam_selesai VARCHAR(8) NOT NULL DEFAULT '12:00',
  lokasi VARCHAR(180) NOT NULL,
  deskripsi TEXT NULL,
  pj_id VARCHAR(16) NULL,
  status_kegiatan ENUM('direncanakan', 'berlangsung', 'selesai', 'dibatalkan') NOT NULL DEFAULT 'direncanakan',
  laporan_ringkasan TEXT NULL,
  laporan_hasil TEXT NULL,
  laporan_kendala TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_kegiatan_tanggal (tanggal),
  KEY idx_kegiatan_status (status_kegiatan),
  KEY idx_kegiatan_jenis (jenis),
  CONSTRAINT fk_kegiatan_pj
    FOREIGN KEY (pj_id) REFERENCES anggota (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. TABEL KEGIATAN_PESERTA (MANY-TO-MANY KEGIATAN <-> ANGGOTA)
-- ============================================================================

CREATE TABLE IF NOT EXISTS kegiatan_peserta (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kegiatan_id VARCHAR(16) NOT NULL,
  anggota_id VARCHAR(16) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_kegiatan_peserta (kegiatan_id, anggota_id),
  KEY idx_kp_anggota (anggota_id),
  CONSTRAINT fk_kp_kegiatan
    FOREIGN KEY (kegiatan_id) REFERENCES kegiatan (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_kp_anggota
    FOREIGN KEY (anggota_id) REFERENCES anggota (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. TABEL KEGIATAN_DOKUMENTASI
-- ============================================================================

CREATE TABLE IF NOT EXISTS kegiatan_dokumentasi (
  id VARCHAR(16) NOT NULL,
  kegiatan_id VARCHAR(16) NOT NULL,
  warna VARCHAR(100) NOT NULL,
  caption VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_kd_kegiatan (kegiatan_id),
  CONSTRAINT fk_kd_kegiatan
    FOREIGN KEY (kegiatan_id) REFERENCES kegiatan (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. TABEL ABSENSI (PRESENSI PESERTA PER KEGIATAN)
-- ============================================================================

CREATE TABLE IF NOT EXISTS absensi (
  id VARCHAR(24) NOT NULL,
  kegiatan_id VARCHAR(16) NOT NULL,
  anggota_id VARCHAR(16) NOT NULL,
  status_hadir ENUM('hadir', 'izin', 'sakit', 'alpa') NOT NULL DEFAULT 'hadir',
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_absensi_kegiatan_anggota (kegiatan_id, anggota_id),
  KEY idx_absensi_anggota (anggota_id),
  KEY idx_absensi_status (status_hadir),
  CONSTRAINT fk_absensi_kegiatan
    FOREIGN KEY (kegiatan_id) REFERENCES kegiatan (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_absensi_anggota
    FOREIGN KEY (anggota_id) REFERENCES anggota (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 10. TABEL PENGUMUMAN
-- ============================================================================

CREATE TABLE IF NOT EXISTS pengumuman (
  id VARCHAR(16) NOT NULL,
  judul VARCHAR(200) NOT NULL,
  isi TEXT NOT NULL,
  kategori VARCHAR(40) NOT NULL DEFAULT 'Organisasi',
  tanggal DATE NOT NULL,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  is_publik TINYINT(1) NOT NULL DEFAULT 1,
  penulis_id VARCHAR(16) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pengumuman_pinned_tgl (is_pinned, tanggal),
  KEY idx_pengumuman_publik (is_publik),
  KEY idx_pengumuman_kategori (kategori),
  CONSTRAINT fk_pengumuman_penulis
    FOREIGN KEY (penulis_id) REFERENCES anggota (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 11. TABEL GALERI
-- ============================================================================

CREATE TABLE IF NOT EXISTS galeri (
  id VARCHAR(16) NOT NULL,
  kegiatan_id VARCHAR(16) NULL,
  caption VARCHAR(220) NOT NULL,
  warna VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_galeri_kegiatan (kegiatan_id),
  CONSTRAINT fk_galeri_kegiatan
    FOREIGN KEY (kegiatan_id) REFERENCES kegiatan (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PEMBERSIHAN SEED SEBELUM INSERT ULANG (IDEMPOTENT DEMO SEED)
-- ============================================================================

TRUNCATE TABLE galeri;
TRUNCATE TABLE pengumuman;
TRUNCATE TABLE absensi;
TRUNCATE TABLE kegiatan_dokumentasi;
TRUNCATE TABLE kegiatan_peserta;
TRUNCATE TABLE kegiatan;
TRUNCATE TABLE pengurus;
TRUNCATE TABLE users;
TRUNCATE TABLE anggota;
TRUNCATE TABLE periode;
TRUNCATE TABLE app_configs;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- 1. App Configs
INSERT INTO app_configs (config_key, config_value, config_group, description) VALUES
  ('nama_organisasi', 'Karang Taruna Desa Malasari', 'organization', 'Nama resmi organisasi pada header & laporan'),
  ('wilayah_desa', 'Desa Malasari, Kec. Nanggung, Kab. Bogor', 'organization', 'Alamat administratif organisasi'),
  ('demo_mode_enabled', 'true', 'system', 'Mengizinkan endpoint reset data demo jika bernilai true'),
  ('app_version', '1.0.0', 'system', 'Versi skema SIP Karang Taruna');

-- 2. Periode (2 periode)
INSERT INTO periode (id, nama_periode, is_aktif) VALUES
  ('p001', '2024–2027', 1),
  ('p002', '2021–2024', 0);

-- 3. Anggota (32 anggota: 22 aktif, 4 nonaktif, 4 alumni, 2 menunggu)
INSERT INTO anggota (
  id, nik, nama, email, tempat_lahir, tgl_lahir, jk, dusun, rt, rw, hp, pendidikan, pekerjaan, status_anggota, tgl_gabung, foto_url
) VALUES
  ('a001', '3201151000000000', 'Budi Pratama', 'budi.pratama0@malasari.id', 'Bogor', '2001-01-11', 'L', 'Dusun 1', '01', '01', '081234567890', 'SMA/SMK', 'Wirausaha', 'aktif', DATE_ADD(CURDATE(), INTERVAL -300 DAY), NULL),
  ('a002', '3201151000000777', 'Siti Rahmawati', 'siti.rahmawati1@malasari.id', 'Bogor', '2002-02-12', 'P', 'Dusun 1', '02', '02', '081234569247', 'S1', 'Guru Honorer', 'aktif', DATE_ADD(CURDATE(), INTERVAL -295 DAY), NULL),
  ('a003', '3201151000001554', 'Ahmad Fauzi', 'ahmad.fauzi2@malasari.id', 'Bogor', '2003-03-13', 'L', 'Dusun 2', '03', '03', '081234570604', 'D3', 'Teknisi', 'aktif', DATE_ADD(CURDATE(), INTERVAL -290 DAY), NULL),
  ('a004', '3201151000002331', 'Dewi Anggraini', 'dewi.anggraini3@malasari.id', 'Bogor', '2004-04-14', 'P', 'Dusun 3', '04', '01', '081234571961', 'SMP', 'Mahasiswa', 'aktif', DATE_ADD(CURDATE(), INTERVAL -285 DAY), NULL),
  ('a005', '3201151000003108', 'Rian Hidayat', 'rian.hidayat4@malasari.id', 'Bogor', '2005-05-15', 'L', 'Dusun 2', '01', '02', '081234573318', 'SMA/SMK', 'Staf Swasta', 'aktif', DATE_ADD(CURDATE(), INTERVAL -280 DAY), NULL),
  ('a006', '3201151000003885', 'Nurul Hidayah', 'nurul.hidayah5@malasari.id', 'Bogor', '2006-06-16', 'P', 'Dusun 4', '02', '03', '081234574675', 'S1', 'Tenaga Medis', 'aktif', DATE_ADD(CURDATE(), INTERVAL -275 DAY), NULL),
  ('a007', '3201151000004662', 'Fajar Nugraha', 'fajar.nugraha6@malasari.id', 'Bogor', '2001-07-17', 'L', 'Dusun 1', '03', '01', '081234576032', 'SMA/SMK', 'Desainer Grafis', 'aktif', DATE_ADD(CURDATE(), INTERVAL -270 DAY), NULL),
  ('a008', '3201151000005439', 'Indah Permata', 'indah.permata7@malasari.id', 'Bogor', '2002-08-18', 'P', 'Dusun 3', '04', '02', '081234577389', 'S1', 'Akuntan', 'aktif', DATE_ADD(CURDATE(), INTERVAL -265 DAY), NULL),
  ('a009', '3201151000006216', 'Hendra Setiawan', 'hendra.setiawan8@malasari.id', 'Bogor', '2003-09-11', 'L', 'Dusun 4', '01', '03', '081234578746', 'D3', 'Petani Modern', 'aktif', DATE_ADD(CURDATE(), INTERVAL -260 DAY), NULL),
  ('a010', '3201151000006993', 'Putri Ayu Wulandari', 'putri.ayu.wulandari9@malasari.id', 'Bogor', '2004-01-12', 'P', 'Dusun 2', '02', '01', '081234580103', 'SMP', 'Guru PAUD', 'aktif', DATE_ADD(CURDATE(), INTERVAL -255 DAY), NULL),
  ('a011', '3201151000007770', 'Agus Salim', 'agus.salim10@malasari.id', 'Bogor', '2005-02-13', 'L', 'Dusun 1', '03', '02', '081234581460', 'SMA/SMK', 'Wiraswasta', 'aktif', DATE_ADD(CURDATE(), INTERVAL -250 DAY), NULL),
  ('a012', '3201151000008547', 'Mega Lestari', 'mega.lestari11@malasari.id', 'Bogor', '2006-03-14', 'P', 'Dusun 3', '04', '03', '081234582817', 'S1', 'PNS', 'aktif', DATE_ADD(CURDATE(), INTERVAL -245 DAY), NULL),
  ('a013', '3201151000009324', 'Bayu Saputra', 'bayu.saputra12@malasari.id', 'Bogor', '2001-04-15', 'L', 'Dusun 4', '01', '01', '081234584174', 'SMA/SMK', 'Mekanik', 'aktif', DATE_ADD(CURDATE(), INTERVAL -240 DAY), NULL),
  ('a014', '3201151000010101', 'Anisa Kusuma', 'anisa.kusuma13@malasari.id', 'Bogor', '2002-05-16', 'P', 'Dusun 2', '02', '02', '081234585531', 'S1', 'Mahasiswa', 'aktif', DATE_ADD(CURDATE(), INTERVAL -235 DAY), NULL),
  ('a015', '3201151000010878', 'Dodi Firmansyah', 'dodi.firmansyah14@malasari.id', 'Bogor', '2003-06-17', 'L', 'Dusun 1', '03', '03', '081234586888', 'D3', 'Pekerja Lepas', 'aktif', DATE_ADD(CURDATE(), INTERVAL -230 DAY), NULL),
  ('a016', '3201151000011655', 'Tri Wahyuni', 'tri.wahyuni15@malasari.id', 'Bogor', '2004-07-18', 'P', 'Dusun 3', '04', '01', '081234588245', 'SMP', 'Karyawan Swasta', 'aktif', DATE_ADD(CURDATE(), INTERVAL -225 DAY), NULL),
  ('a017', '3201151000012432', 'Eko Prasetyo', 'eko.prasetyo16@malasari.id', 'Bogor', '2005-08-11', 'L', 'Dusun 4', '01', '02', '081234589602', 'SMA/SMK', 'Fotografer', 'aktif', DATE_ADD(CURDATE(), INTERVAL -220 DAY), NULL),
  ('a018', '3201151000013209', 'Rini Astuti', 'rini.astuti17@malasari.id', 'Bogor', '2006-09-12', 'P', 'Dusun 2', '02', '03', '081234590959', 'S1', 'Wirausaha Kuliner', 'aktif', DATE_ADD(CURDATE(), INTERVAL -215 DAY), NULL),
  ('a019', '3201151000013986', 'Aris Munandar', 'aris.munandar18@malasari.id', 'Bogor', '2001-01-13', 'L', 'Dusun 1', '03', '01', '081234592316', 'SMA/SMK', 'Staf Administrasi', 'aktif', DATE_ADD(CURDATE(), INTERVAL -210 DAY), NULL),
  ('a020', '3201151000014763', 'Dian Safitri', 'dian.safitri19@malasari.id', 'Bogor', '2002-02-14', 'P', 'Dusun 3', '04', '02', '081234593673', 'S1', 'Perawat', 'aktif', DATE_ADD(CURDATE(), INTERVAL -205 DAY), NULL),
  ('a021', '3201151000015540', 'Gilang Ramadhan', 'gilang.ramadhan20@malasari.id', 'Bogor', '2003-03-15', 'L', 'Dusun 2', '01', '03', '081234595030', 'D3', 'Pelajar', 'aktif', DATE_ADD(CURDATE(), INTERVAL -200 DAY), NULL),
  ('a022', '3201151000016317', 'Fitri Handayani', 'fitri.handayani21@malasari.id', 'Bogor', '2004-04-16', 'P', 'Dusun 4', '02', '01', '081234596387', 'SMP', 'Karyawan', 'aktif', DATE_ADD(CURDATE(), INTERVAL -195 DAY), NULL),
  ('a023', '3201151000017094', 'Hadi Gunawan', 'hadi.gunawan22@malasari.id', 'Bogor', '2005-05-17', 'L', 'Dusun 1', '03', '02', '081234597744', 'SMA/SMK', 'Bekerja Luar Kota', 'nonaktif', DATE_ADD(CURDATE(), INTERVAL -190 DAY), NULL),
  ('a024', '3201151000017871', 'Ratna Sari', 'ratna.sari23@malasari.id', 'Bogor', '2006-06-18', 'P', 'Dusun 2', '04', '03', '081234599101', 'S1', 'Ibu Rumah Tangga', 'nonaktif', DATE_ADD(CURDATE(), INTERVAL -185 DAY), NULL),
  ('a025', '3201151000018648', 'Surya Kencana', 'surya.kencana24@malasari.id', 'Bogor', '2001-07-11', 'L', 'Dusun 3', '01', '01', '081234600458', 'SMA/SMK', 'Bekerja Luar Pulau', 'nonaktif', DATE_ADD(CURDATE(), INTERVAL -180 DAY), NULL),
  ('a026', '3201151000019425', 'Maya Indriani', 'maya.indriani25@malasari.id', 'Bogor', '2002-08-12', 'P', 'Dusun 4', '02', '02', '081234601815', 'S1', 'Pindah Domisili', 'nonaktif', DATE_ADD(CURDATE(), INTERVAL -175 DAY), NULL),
  ('a027', '3201151000020202', 'Bambang Supriyadi', 'bambang.supriyadi26@malasari.id', 'Bogor', '2003-09-13', 'L', 'Dusun 1', '03', '03', '081234603172', 'D3', 'Tokoh Masyarakat', 'alumni', DATE_ADD(CURDATE(), INTERVAL -170 DAY), NULL),
  ('a028', '3201151000020979', 'Sri Mulyani', 'sri.mulyani27@malasari.id', 'Bogor', '2004-01-14', 'P', 'Dusun 2', '04', '01', '081234604529', 'SMP', 'Kepala Sekolah', 'alumni', DATE_ADD(CURDATE(), INTERVAL -165 DAY), NULL),
  ('a029', '3201151000021756', 'Wawan Darmawan', 'wawan.darmawan28@malasari.id', 'Bogor', '2005-02-15', 'L', 'Dusun 3', '01', '02', '081234605886', 'SMA/SMK', 'Pengusaha', 'alumni', DATE_ADD(CURDATE(), INTERVAL -160 DAY), NULL),
  ('a030', '3201151000022533', 'Lilis Karlina', 'lilis.karlina29@malasari.id', 'Bogor', '2006-03-16', 'P', 'Dusun 4', '02', '03', '081234607243', 'S1', 'PNS Kecamatan', 'alumni', DATE_ADD(CURDATE(), INTERVAL -155 DAY), NULL),
  ('a031', '3201151000023310', 'Irfan Maulana', 'irfan.maulana30@malasari.id', 'Bogor', '2001-04-17', 'L', 'Dusun 1', '03', '01', '081234608600', 'SMA/SMK', 'Pelajar Baru', 'menunggu', DATE_ADD(CURDATE(), INTERVAL -150 DAY), NULL),
  ('a032', '3201151000024087', 'Nadia Salsabila', 'nadia.salsabila31@malasari.id', 'Bogor', '2002-05-18', 'P', 'Dusun 3', '04', '02', '081234609957', 'S1', 'Fresh Graduate', 'menunggu', DATE_ADD(CURDATE(), INTERVAL -145 DAY), NULL);

-- 4. Users (2 akun demo: admin@malasari.id & anggota@malasari.id, password: 'demo1234')
INSERT INTO users (id, anggota_id, nama, email, password_hash, user_role, dusun, is_active) VALUES
  ('u001', NULL, 'Admin Malasari', 'admin@malasari.id', '$2b$10$.77QeUBeYfVgvSY7qhGNueWucluR5xzYJUN7FKzrIrvsEnJ6sk5na', 'admin', 'Dusun 1', 1),
  ('u002', 'a001', 'Budi Pratama', 'anggota@malasari.id', '$2b$10$.77QeUBeYfVgvSY7qhGNueWucluR5xzYJUN7FKzrIrvsEnJ6sk5na', 'anggota', 'Dusun 2', 1);

-- 5. Pengurus (9 aktif di p001, 7 demisioner di p002)
INSERT INTO pengurus (id, periode_id, anggota_id, jabatan, urutan_jabatan) VALUES
  ('pg001', 'p001', 'a001', 'Ketua', 1),
  ('pg002', 'p001', 'a002', 'Wakil Ketua', 2),
  ('pg003', 'p001', 'a003', 'Sekretaris', 3),
  ('pg004', 'p001', 'a004', 'Bendahara', 4),
  ('pg005', 'p001', 'a005', 'Seksi Olahraga', 5),
  ('pg006', 'p001', 'a006', 'Seksi Seni & Budaya', 6),
  ('pg007', 'p001', 'a007', 'Seksi Humas', 7),
  ('pg008', 'p001', 'a008', 'Seksi Lingkungan', 8),
  ('pg009', 'p001', 'a009', 'Seksi Pendidikan', 9),
  ('pg010', 'p002', 'a027', 'Ketua', 1),
  ('pg011', 'p002', 'a028', 'Wakil Ketua', 2),
  ('pg012', 'p002', 'a029', 'Sekretaris', 3),
  ('pg013', 'p002', 'a030', 'Bendahara', 4),
  ('pg014', 'p002', 'a010', 'Seksi Olahraga', 5),
  ('pg015', 'p002', 'a011', 'Seksi Seni & Budaya', 6),
  ('pg016', 'p002', 'a012', 'Seksi Humas', 7);

-- 6. Kegiatan (12 kegiatan: 7 selesai, 1 berlangsung, 3 direncanakan, 1 dibatalkan)
INSERT INTO kegiatan (
  id, nama, jenis, tanggal, jam_mulai, jam_selesai, lokasi, deskripsi, pj_id, status_kegiatan, laporan_ringkasan, laporan_hasil, laporan_kendala
) VALUES
  ('k001', 'Bakti Lingkungan Bersih Sungai Cikaniki', 'Lingkungan', DATE_ADD(CURDATE(), INTERVAL -60 DAY), '07:30', '11:30', 'Bantaran Sungai Cikaniki Dusun 1', 'Pembersihan sampah plastik dan penanaman bibit pohon di sepanjang bantaran sungai.', 'a008', 'selesai', 'Berhasil mengumpulkan 12 karung sampah.', 'Aliran sungai lancar', 'Kurang cangkul'),
  ('k002', 'Turnamen Futsal Pemuda Cup 2026', 'Olahraga', DATE_ADD(CURDATE(), INTERVAL -45 DAY), '15:30', '18:00', 'Lapangan Gelora Malasari', 'Kompetisi persahabatan antar dusun untuk mempererat solidaritas pemuda.', 'a005', 'selesai', 'Diikuti 8 tim dusun.', 'Dusun 1 juara 1', 'Hujan rintik di semifinal'),
  ('k003', 'Pelatihan Desain Grafis & Digital Marketing', 'Pendidikan', DATE_ADD(CURDATE(), INTERVAL -35 DAY), '09:00', '14:00', 'Aula Balai Desa Malasari', 'Workshop praktis pembuatan materi promosi produk UMKM desa.', 'a007', 'selesai', '15 peserta menghasilkan katalog produk.', 'Katalog terbit', 'Jaringan internet lambat'),
  ('k004', 'Bazar UMKM & Festival Kuliner Pemuda', 'Sosial', DATE_ADD(CURDATE(), INTERVAL -25 DAY), '08:00', '17:00', 'Alun-alun Desa Malasari', 'Pemberdayaan ekonomi kreatif pemuda menampilkan olahan pangan lokal.', 'a004', 'selesai', 'Omzet bazar mencapai belasan juta.', 'UMKM terangkat', 'Tenda kurang'),
  ('k005', 'Pentas Seni Musik Akustik & Tari Tradisional', 'Seni & Budaya', DATE_ADD(CURDATE(), INTERVAL -15 DAY), '19:30', '22:30', 'Panggung Kesenian Dusun 3', 'Malam apresiasi budaya dan pelestarian kesenian lokal Desa Malasari.', 'a006', 'selesai', 'Dihadiri lebih dari 200 warga.', 'Apresiasi tinggi', 'Sound system feedback'),
  ('k006', 'Peringatan Hari Santri & Pengajian Akbar', 'Keagamaan', DATE_ADD(CURDATE(), INTERVAL -7 DAY), '18:30', '21:30', 'Masjid Jami Malasari', 'Tausiyah kebangsaan dan santunan anak yatim bersama tokoh agama desa.', 'a009', 'selesai', 'Santunan tersalurkan ke 40 anak.', 'Lancar', 'Tidak ada'),
  ('k007', 'Rapat Kerja Evaluasi Tengah Semester', 'Rapat', DATE_ADD(CURDATE(), INTERVAL -2 DAY), '19:00', '22:00', 'Sekretariat Karang Taruna', 'Evaluasi program kerja berjalan dan finalisasi agenda bulan depan.', 'a001', 'selesai', 'Seluruh divisi menyampaikan progres.', 'Notulensi disepakati', 'Waktu molor 30 menit'),
  ('k008', 'Aksi Donor Darah Peduli Sesama', 'Sosial', CURDATE(), '08:30', '14:00', 'Puskesmas Pembantu Dusun 2', 'Bekerja sama dengan PMI Kabupaten untuk pengumpulan labu darah sukarela.', 'a006', 'berlangsung', NULL, NULL, NULL),
  ('k009', 'Sosialisasi Bahaya Narkoba & Kenakalan Remaja', 'Pendidikan', DATE_ADD(CURDATE(), INTERVAL 5 DAY), '09:00', '12:00', 'SMK Negeri Malasari', 'Penyuluhan bersama Babinsa dan Polsek setempat bagi pelajar tingkat akhir.', 'a009', 'direncanakan', NULL, NULL, NULL),
  ('k010', 'Penghijauan & Penanaman 500 Pohon Bambu', 'Lingkungan', DATE_ADD(CURDATE(), INTERVAL 14 DAY), '07:00', '12:00', 'Lereng Bukit Rawan Longsor Dusun 4', 'Mitigasi bencana tanah longsor dengan penanaman bambu dan vetiver.', 'a008', 'direncanakan', NULL, NULL, NULL),
  ('k011', 'Peringatan Hari Pahlawan & Napak Tilas Desa', 'Seni & Budaya', DATE_ADD(CURDATE(), INTERVAL 28 DAY), '06:00', '13:00', 'Start Lapangan Dusun 1', 'Jalan santai sejarah mengelilingi situs perjuangan desa Malasari.', 'a002', 'direncanakan', NULL, NULL, NULL),
  ('k012', 'Lomba Mancing Mania Antar RT', 'Olahraga', DATE_ADD(CURDATE(), INTERVAL -10 DAY), '09:00', '15:00', 'Kolam Pemancingan Tirta Dusun 3', 'Kegiatan dibatalkan karena kendala debit air surut ekstrem.', 'a005', 'dibatalkan', NULL, NULL, NULL);

-- 7. Kegiatan Peserta (94 relasi peserta)
INSERT INTO kegiatan_peserta (id, kegiatan_id, anggota_id) VALUES
  (1, 'k001', 'a001'), (2, 'k001', 'a002'), (3, 'k001', 'a003'), (4, 'k001', 'a004'),
  (5, 'k001', 'a005'), (6, 'k001', 'a006'), (7, 'k001', 'a007'), (8, 'k001', 'a008'),
  (9, 'k001', 'a009'), (10, 'k001', 'a010'), (11, 'k001', 'a011'), (12, 'k001', 'a012'),
  (13, 'k002', 'a001'), (14, 'k002', 'a003'), (15, 'k002', 'a005'), (16, 'k002', 'a007'),
  (17, 'k002', 'a009'), (18, 'k002', 'a011'), (19, 'k002', 'a013'), (20, 'k002', 'a015'),
  (21, 'k002', 'a017'), (22, 'k002', 'a019'),
  (23, 'k003', 'a001'), (24, 'k003', 'a002'), (25, 'k003', 'a004'), (26, 'k003', 'a006'),
  (27, 'k003', 'a007'), (28, 'k003', 'a008'), (29, 'k003', 'a010'), (30, 'k003', 'a014'),
  (31, 'k003', 'a016'),
  (32, 'k004', 'a001'), (33, 'k004', 'a002'), (34, 'k004', 'a003'), (35, 'k004', 'a004'),
  (36, 'k004', 'a008'), (37, 'k004', 'a010'), (38, 'k004', 'a012'), (39, 'k004', 'a014'),
  (40, 'k004', 'a018'),
  (41, 'k005', 'a001'), (42, 'k005', 'a002'), (43, 'k005', 'a005'), (44, 'k005', 'a006'),
  (45, 'k005', 'a009'), (46, 'k005', 'a011'), (47, 'k005', 'a013'), (48, 'k005', 'a017'),
  (49, 'k006', 'a001'), (50, 'k006', 'a002'), (51, 'k006', 'a003'), (52, 'k006', 'a004'),
  (53, 'k006', 'a007'), (54, 'k006', 'a009'), (55, 'k006', 'a015'), (56, 'k006', 'a019'),
  (57, 'k007', 'a001'), (58, 'k007', 'a002'), (59, 'k007', 'a003'), (60, 'k007', 'a004'),
  (61, 'k007', 'a005'), (62, 'k007', 'a006'), (63, 'k007', 'a007'), (64, 'k007', 'a008'),
  (65, 'k007', 'a009'),
  (66, 'k008', 'a001'), (67, 'k008', 'a002'), (68, 'k008', 'a003'), (69, 'k008', 'a005'),
  (70, 'k008', 'a008'), (71, 'k008', 'a010'), (72, 'k008', 'a012'), (73, 'k008', 'a014'),
  (74, 'k008', 'a016'),
  (75, 'k009', 'a001'), (76, 'k009', 'a003'), (77, 'k009', 'a007'), (78, 'k009', 'a009'),
  (79, 'k009', 'a011'),
  (80, 'k010', 'a001'), (81, 'k010', 'a002'), (82, 'k010', 'a004'), (83, 'k010', 'a008'),
  (84, 'k010', 'a012'), (85, 'k010', 'a016'), (86, 'k010', 'a018'),
  (87, 'k011', 'a001'), (88, 'k011', 'a002'), (89, 'k011', 'a003'), (90, 'k011', 'a005'),
  (91, 'k011', 'a007'), (92, 'k011', 'a009'),
  (93, 'k012', 'a001'), (94, 'k012', 'a005');

-- 8. Kegiatan Dokumentasi (7 dokumentasi internal kegiatan selesai)
INSERT INTO kegiatan_dokumentasi (id, kegiatan_id, warna, caption) VALUES
  ('d01', 'k001', 'from-emerald-400 to-teal-600', 'Pembersihan area hulu'),
  ('d02', 'k002', 'from-brand-500 to-lime-500', 'Final futsal Dusun 1 vs 2'),
  ('d03', 'k003', 'from-cyan-500 to-blue-600', 'Praktik desain Canva & poster'),
  ('d04', 'k004', 'from-amber-400 to-rose-500', 'Stand bazar pemuda desa'),
  ('d05', 'k005', 'from-violet-500 to-purple-700', 'Penampilan tari jaipong pemudi'),
  ('d06', 'k006', 'from-emerald-500 to-teal-700', 'Santunan anak yatim'),
  ('d07', 'k007', 'from-slate-600 to-forest-900', 'Pemaparan laporan seksi');

-- 9. Absensi (74 catatan presensi untuk kegiatan selesai & berlangsung)
INSERT INTO absensi (id, kegiatan_id, anggota_id, status_hadir) VALUES
  ('abs001', 'k001', 'a001', 'hadir'),
  ('abs002', 'k001', 'a002', 'hadir'),
  ('abs003', 'k001', 'a003', 'hadir'),
  ('abs004', 'k001', 'a004', 'hadir'),
  ('abs005', 'k001', 'a005', 'hadir'),
  ('abs006', 'k001', 'a006', 'hadir'),
  ('abs007', 'k001', 'a007', 'hadir'),
  ('abs008', 'k001', 'a008', 'izin'),
  ('abs009', 'k001', 'a009', 'sakit'),
  ('abs010', 'k001', 'a010', 'alpa'),
  ('abs011', 'k001', 'a011', 'hadir'),
  ('abs012', 'k001', 'a012', 'hadir'),
  ('abs013', 'k002', 'a001', 'hadir'),
  ('abs014', 'k002', 'a003', 'hadir'),
  ('abs015', 'k002', 'a005', 'hadir'),
  ('abs016', 'k002', 'a007', 'hadir'),
  ('abs017', 'k002', 'a009', 'hadir'),
  ('abs018', 'k002', 'a011', 'hadir'),
  ('abs019', 'k002', 'a013', 'hadir'),
  ('abs020', 'k002', 'a015', 'izin'),
  ('abs021', 'k002', 'a017', 'sakit'),
  ('abs022', 'k002', 'a019', 'alpa'),
  ('abs023', 'k003', 'a001', 'hadir'),
  ('abs024', 'k003', 'a002', 'hadir'),
  ('abs025', 'k003', 'a004', 'hadir'),
  ('abs026', 'k003', 'a006', 'hadir'),
  ('abs027', 'k003', 'a007', 'hadir'),
  ('abs028', 'k003', 'a008', 'hadir'),
  ('abs029', 'k003', 'a010', 'hadir'),
  ('abs030', 'k003', 'a014', 'izin'),
  ('abs031', 'k003', 'a016', 'sakit'),
  ('abs032', 'k004', 'a001', 'hadir'),
  ('abs033', 'k004', 'a002', 'hadir'),
  ('abs034', 'k004', 'a003', 'hadir'),
  ('abs035', 'k004', 'a004', 'hadir'),
  ('abs036', 'k004', 'a008', 'hadir'),
  ('abs037', 'k004', 'a010', 'hadir'),
  ('abs038', 'k004', 'a012', 'hadir'),
  ('abs039', 'k004', 'a014', 'izin'),
  ('abs040', 'k004', 'a018', 'sakit'),
  ('abs041', 'k005', 'a001', 'hadir'),
  ('abs042', 'k005', 'a002', 'hadir'),
  ('abs043', 'k005', 'a005', 'hadir'),
  ('abs044', 'k005', 'a006', 'hadir'),
  ('abs045', 'k005', 'a009', 'hadir'),
  ('abs046', 'k005', 'a011', 'hadir'),
  ('abs047', 'k005', 'a013', 'hadir'),
  ('abs048', 'k005', 'a017', 'izin'),
  ('abs049', 'k006', 'a001', 'hadir'),
  ('abs050', 'k006', 'a002', 'hadir'),
  ('abs051', 'k006', 'a003', 'hadir'),
  ('abs052', 'k006', 'a004', 'hadir'),
  ('abs053', 'k006', 'a007', 'hadir'),
  ('abs054', 'k006', 'a009', 'hadir'),
  ('abs055', 'k006', 'a015', 'hadir'),
  ('abs056', 'k006', 'a019', 'izin'),
  ('abs057', 'k007', 'a001', 'hadir'),
  ('abs058', 'k007', 'a002', 'hadir'),
  ('abs059', 'k007', 'a003', 'hadir'),
  ('abs060', 'k007', 'a004', 'hadir'),
  ('abs061', 'k007', 'a005', 'hadir'),
  ('abs062', 'k007', 'a006', 'hadir'),
  ('abs063', 'k007', 'a007', 'hadir'),
  ('abs064', 'k007', 'a008', 'izin'),
  ('abs065', 'k007', 'a009', 'sakit'),
  ('abs066', 'k008', 'a001', 'hadir'),
  ('abs067', 'k008', 'a002', 'hadir'),
  ('abs068', 'k008', 'a003', 'hadir'),
  ('abs069', 'k008', 'a005', 'hadir'),
  ('abs070', 'k008', 'a008', 'hadir'),
  ('abs071', 'k008', 'a010', 'hadir'),
  ('abs072', 'k008', 'a012', 'hadir'),
  ('abs073', 'k008', 'a014', 'izin'),
  ('abs074', 'k008', 'a016', 'sakit');

-- 10. Pengumuman (6 pengumuman)
INSERT INTO pengumuman (id, judul, isi, kategori, tanggal, is_pinned, is_publik, penulis_id) VALUES
  ('png001', 'Pendaftaran Anggota Baru Karang Taruna Gelombang I 2026', 'Dibuka kesempatan bagi seluruh pemuda pemudi Desa Malasari rentang usia 17–30 tahun untuk bergabung aktif membangun desa melalui Karang Taruna. Pendaftaran daring dibuka hingga akhir bulan.', 'Keanggotaan', DATE_ADD(CURDATE(), INTERVAL -3 DAY), 1, 1, 'a003'),
  ('png002', 'Jadwal Kerja Bakti Serentak Menyambut Musim Hujan', 'Diimbau kepada seluruh seksi lingkungan dan anggota karang taruna di tiap RT untuk berpartisipasi aktif dalam giat bersih saluran drainase akhir pekan ini.', 'Lingkungan', DATE_ADD(CURDATE(), INTERVAL -1 DAY), 1, 1, 'a008'),
  ('png003', 'Pemberitahuan Pelaksanaan Aksi Donor Darah Sukarela', 'Bagi rekan-rekan yang memenuhi kriteria medis, mari donorkan darah Anda untuk kemanusiaan di Pustu Dusun 2 hari ini.', 'Sosial', CURDATE(), 0, 1, 'a006'),
  ('png004', 'Hasil Rapat Pleno Penetapan Program Kerja Semester Ganjil', 'Notulensi resmi dan rincian jadwal kegiatan semester telah diunggah ke arsip organisasi. Anggota dapat melihat agenda di menu Kalender.', 'Organisasi', DATE_ADD(CURDATE(), INTERVAL -8 DAY), 0, 0, 'a003'),
  ('png005', 'Peluang Pelatihan Keterampilan Vokasional Bersama BLK', 'Tersedia kuota gratis 5 orang pemuda Malasari untuk mengikuti pelatihan barista dan servis elektronik di BLK Kabupaten.', 'Pendidikan', DATE_ADD(CURDATE(), INTERVAL -14 DAY), 0, 1, 'a009'),
  ('png006', 'Selamat Atas Kemenangan Tim Futsal Dusun 1', 'Apresiasi setinggi-tingginya kepada seluruh peserta Pemuda Cup atas sportivitas dan semangat kebersamaan selama turnamen.', 'Olahraga', DATE_ADD(CURDATE(), INTERVAL -40 DAY), 0, 1, 'a005');

-- 11. Galeri (10 item galeri)
INSERT INTO galeri (id, kegiatan_id, caption, warna) VALUES
  ('g001', 'k001', 'Pembersihan Sampah di Bantaran Cikaniki', 'from-emerald-500 via-teal-600 to-forest-900'),
  ('g002', 'k002', 'Serah Terima Piala Juara Pemuda Cup', 'from-lime-400 via-emerald-600 to-forest-950'),
  ('g003', 'k003', 'Sesi Praktik Laptop & Canva UMKM', 'from-cyan-400 via-blue-600 to-indigo-900'),
  ('g004', 'k004', 'Semarak Stand Kuliner Olahan Pemuda', 'from-amber-400 via-orange-500 to-rose-700'),
  ('g005', 'k005', 'Tari Jaipong Malam Budaya Malasari', 'from-violet-500 via-purple-600 to-forest-950'),
  ('g006', 'k006', 'Kebersamaan Santunan Santri Berdaya', 'from-brand-500 via-emerald-700 to-forest-900'),
  ('g007', 'k007', 'Diskusi Hangat Pengurus di Sekretariat', 'from-slate-600 via-slate-800 to-forest-950'),
  ('g008', 'k008', 'Antrean Pendonor Darah di Pustu', 'from-rose-500 via-red-600 to-forest-950'),
  ('g009', 'k001', 'Penanaman Bibit Pohon di Daerah Tangkapan Air', 'from-lime-500 via-emerald-600 to-teal-800'),
  ('g010', 'k005', 'Panggung Gemerlap Musik Akustik Pemuda', 'from-violet-600 via-indigo-700 to-forest-950');
