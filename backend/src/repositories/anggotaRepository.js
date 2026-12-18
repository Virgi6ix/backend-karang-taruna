const { pool } = require('../config/db');

const SORT_COLUMN_ALLOWLIST = {
  nama: 'a.nama',
  nik: 'a.nik',
  dusun: 'a.dusun',
  tglLahir: 'a.tgl_lahir',
  usia: 'TIMESTAMPDIFF(YEAR, a.tgl_lahir, CURDATE())',
  tglGabung: 'a.tgl_gabung',
  status: 'a.status_anggota',
};

const SORT_ORDER_ALLOWLIST = {
  asc: 'ASC',
  desc: 'DESC',
};

function mapAnggotaRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    nik: row.nik,
    nama: row.nama,
    email: row.email,
    tempatLahir: row.tempat_lahir,
    tglLahir: row.tgl_lahir,
    usia: row.usia !== undefined && row.usia !== null ? Number(row.usia) : undefined,
    jk: row.jk,
    dusun: row.dusun,
    rt: row.rt,
    rw: row.rw,
    hp: row.hp,
    pendidikan: row.pendidikan,
    pekerjaan: row.pekerjaan,
    status: row.status_anggota,
    tglGabung: row.tgl_gabung,
    fotoUrl: row.foto_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findAll({
  search = '',
  status = 'all',
  dusun = 'all',
  ageRange = 'all',
  sortBy = 'nama',
  sortOrder = 'asc',
  page = 1,
  limit = 10,
} = {}) {
  const cleanSearch = typeof search === 'string' ? search.trim() : '';
  const searchPattern = `%${cleanSearch}%`;
  const cleanStatus = status || 'all';
  const cleanDusun = dusun || 'all';
  const cleanAgeRange = ageRange || 'all';

  const sortColSql = SORT_COLUMN_ALLOWLIST[sortBy] || SORT_COLUMN_ALLOWLIST.nama;
  const sortOrderSql =
    SORT_ORDER_ALLOWLIST[String(sortOrder || 'asc').toLowerCase()] || SORT_ORDER_ALLOWLIST.asc;

  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10));
  const offset = (safePage - 1) * safeLimit;

  const filterParams = [
    cleanSearch,
    searchPattern,
    searchPattern,
    searchPattern,
    cleanStatus,
    cleanStatus,
    cleanDusun,
    cleanDusun,
    cleanAgeRange,
    cleanAgeRange,
    cleanAgeRange,
    cleanAgeRange,
    cleanAgeRange,
  ];

  const whereClause = `
    WHERE (? = '' OR a.nama LIKE ? OR a.nik LIKE ? OR a.email LIKE ?)
      AND (? = 'all' OR a.status_anggota = ?)
      AND (? = 'all' OR a.dusun = ?)
      AND (
        ? = 'all'
        OR (? = '<20' AND TIMESTAMPDIFF(YEAR, a.tgl_lahir, CURDATE()) < 20)
        OR (? = '20-25' AND TIMESTAMPDIFF(YEAR, a.tgl_lahir, CURDATE()) BETWEEN 20 AND 25)
        OR (? = '26-30' AND TIMESTAMPDIFF(YEAR, a.tgl_lahir, CURDATE()) BETWEEN 26 AND 30)
        OR (? = '>30' AND TIMESTAMPDIFF(YEAR, a.tgl_lahir, CURDATE()) > 30)
      )
  `;

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM anggota a ${whereClause}`,
    filterParams
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.execute(
    `SELECT a.id, a.nik, a.nama, a.email, a.tempat_lahir, a.tgl_lahir,
            TIMESTAMPDIFF(YEAR, a.tgl_lahir, CURDATE()) AS usia,
            a.jk, a.dusun, a.rt, a.rw, a.hp, a.pendidikan, a.pekerjaan,
            a.status_anggota, a.tgl_gabung, a.foto_url, a.created_at, a.updated_at
     FROM anggota a
     ${whereClause}
     ORDER BY ${sortColSql} ${sortOrderSql}, a.id ASC
     LIMIT ? OFFSET ?`,
    [...filterParams, String(safeLimit), String(offset)]
  );

  return {
    items: rows.map(mapAnggotaRow),
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / safeLimit),
    },
  };
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT id, nik, nama, email, tempat_lahir, tgl_lahir,
            TIMESTAMPDIFF(YEAR, tgl_lahir, CURDATE()) AS usia,
            jk, dusun, rt, rw, hp, pendidikan, pekerjaan,
            status_anggota, tgl_gabung, foto_url, created_at, updated_at
     FROM anggota
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return mapAnggotaRow(rows[0]);
}

async function findAttendanceHistoryByAnggotaId(anggotaId) {
  const [rows] = await pool.execute(
    `SELECT k.id AS kegiatan_id, k.nama AS kegiatan_nama, k.jenis, k.tanggal, k.lokasi,
            k.status_kegiatan, ab.status_hadir, ab.recorded_at
     FROM absensi ab
     INNER JOIN kegiatan k ON ab.kegiatan_id = k.id
     WHERE ab.anggota_id = ?
     ORDER BY k.tanggal DESC, k.id DESC`,
    [anggotaId]
  );

  return rows.map((row) => ({
    kegiatanId: row.kegiatan_id,
    nama: row.kegiatan_nama,
    jenis: row.jenis,
    tanggal: row.tanggal,
    lokasi: row.lokasi,
    statusKegiatan: row.status_kegiatan,
    statusHadir: row.status_hadir,
    recordedAt: row.recorded_at,
  }));
}

async function findActiveJabatanByAnggotaId(anggotaId) {
  const [rows] = await pool.execute(
    `SELECT pg.jabatan, p.nama_periode
     FROM pengurus pg
     INNER JOIN periode p ON pg.periode_id = p.id
     WHERE pg.anggota_id = ? AND p.is_aktif = 1
     ORDER BY pg.urutan_jabatan ASC
     LIMIT 1`,
    [anggotaId]
  );

  if (rows.length === 0) return null;
  return {
    jabatan: rows[0].jabatan,
    namaPeriode: rows[0].nama_periode,
  };
}

async function existsByNik(nik, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT 1 AS found FROM anggota WHERE nik = ? LIMIT 1',
    [nik]
  );
  return rows.length > 0;
}

async function existsByNikExcludingId(nik, excludeId, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT 1 AS found FROM anggota WHERE nik = ? AND id <> ? LIMIT 1',
    [nik, excludeId]
  );
  return rows.length > 0;
}

async function findExistingIds(ids, connection = pool) {
  if (!Array.isArray(ids) || ids.length === 0) {
    return [];
  }
  const placeholders = ids.map(() => '?').join(', ');
  const [rows] = await connection.execute(
    `SELECT id FROM anggota WHERE id IN (${placeholders})`,
    ids
  );
  return rows.map((row) => row.id);
}

async function getNextId(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM anggota
     WHERE id REGEXP '^a[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 2) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );

  if (rows.length === 0) {
    return 'a001';
  }

  const currentNum = Number.parseInt(rows[0].id.slice(1), 10);
  const nextNum = currentNum + 1;
  return `a${String(nextNum).padStart(3, '0')}`;
}

async function create(anggota, connection = pool) {
  await connection.execute(
    `INSERT INTO anggota (
       id, nik, nama, email, tempat_lahir, tgl_lahir, jk, dusun, rt, rw, hp,
       pendidikan, pekerjaan, status_anggota, tgl_gabung, foto_url
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURDATE()), ?)`,
    [
      anggota.id,
      anggota.nik,
      anggota.nama,
      anggota.email ?? null,
      anggota.tempatLahir || 'Bogor',
      anggota.tglLahir || '2000-01-01',
      anggota.jk || 'L',
      anggota.dusun,
      anggota.rt || '01',
      anggota.rw || '01',
      anggota.hp ?? null,
      anggota.pendidikan || 'SMA/SMK',
      anggota.pekerjaan ?? null,
      anggota.status || 'aktif',
      anggota.tglGabung ?? null,
      anggota.fotoUrl ?? null,
    ]
  );
  return findById(anggota.id, connection);
}

async function update(id, anggota, connection = pool) {
  await connection.execute(
    `UPDATE anggota
     SET nik = ?,
         nama = ?,
         email = ?,
         tempat_lahir = ?,
         tgl_lahir = ?,
         jk = ?,
         dusun = ?,
         rt = ?,
         rw = ?,
         hp = ?,
         pendidikan = ?,
         pekerjaan = ?,
         status_anggota = ?,
         foto_url = ?
     WHERE id = ?`,
    [
      anggota.nik,
      anggota.nama,
      anggota.email ?? null,
      anggota.tempatLahir,
      anggota.tglLahir,
      anggota.jk,
      anggota.dusun,
      anggota.rt,
      anggota.rw,
      anggota.hp ?? null,
      anggota.pendidikan,
      anggota.pekerjaan ?? null,
      anggota.status,
      anggota.fotoUrl ?? null,
      id,
    ]
  );
  return findById(id, connection);
}

async function updateStatus(id, status, connection = pool) {
  await connection.execute(
    'UPDATE anggota SET status_anggota = ? WHERE id = ?',
    [status, id]
  );
  return findById(id, connection);
}

async function deleteById(id, connection = pool) {
  const [result] = await connection.execute('DELETE FROM anggota WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function getPublicSummaryStats() {
  const [rows] = await pool.execute(
    `SELECT
       SUM(CASE WHEN status_anggota = 'aktif' THEN 1 ELSE 0 END) AS total_anggota_aktif,
       COUNT(DISTINCT CASE WHEN status_anggota = 'aktif' THEN dusun ELSE NULL END) AS total_dusun
     FROM anggota`
  );
  return {
    totalAnggotaAktif: Number(rows[0]?.total_anggota_aktif || 0),
    totalDusun: Number(rows[0]?.total_dusun || 0),
  };
}

async function getAdminSummaryStats() {
  const [rows] = await pool.execute(
    `SELECT
       COUNT(*) AS total_anggota,
       SUM(CASE WHEN status_anggota = 'aktif' THEN 1 ELSE 0 END) AS anggota_aktif
     FROM anggota`
  );
  return {
    totalAnggota: Number(rows[0]?.total_anggota || 0),
    anggotaAktif: Number(rows[0]?.anggota_aktif || 0),
  };
}

async function getActiveGenderComposition() {
  const [rows] = await pool.execute(
    `SELECT jk, COUNT(*) AS total
     FROM anggota
     WHERE status_anggota = 'aktif'
     GROUP BY jk`
  );
  return rows.map((row) => ({
    jk: row.jk,
    total: Number(row.total),
  }));
}

async function getActiveDusunComposition() {
  const [rows] = await pool.execute(
    `SELECT dusun, COUNT(*) AS total
     FROM anggota
     WHERE status_anggota = 'aktif'
     GROUP BY dusun`
  );
  return rows.map((row) => ({
    dusun: row.dusun,
    total: Number(row.total),
  }));
}

async function findAllForLaporan() {
  const [rows] = await pool.execute(
    `SELECT id, nik, nama, email, tempat_lahir, tgl_lahir,
            TIMESTAMPDIFF(YEAR, tgl_lahir, CURDATE()) AS usia,
            jk, dusun, rt, rw, hp, pendidikan, pekerjaan,
            status_anggota, tgl_gabung, foto_url, created_at, updated_at
     FROM anggota
     ORDER BY nama ASC, id ASC`
  );
  return rows.map(mapAnggotaRow);
}

module.exports = {
  SORT_COLUMN_ALLOWLIST,
  SORT_ORDER_ALLOWLIST,
  findAll,
  findById,
  findAttendanceHistoryByAnggotaId,
  findActiveJabatanByAnggotaId,
  existsByNik,
  existsByNikExcludingId,
  findExistingIds,
  getNextId,
  create,
  update,
  updateStatus,
  deleteById,
  getPublicSummaryStats,
  getAdminSummaryStats,
  getActiveGenderComposition,
  getActiveDusunComposition,
  findAllForLaporan,
};
