const { pool } = require('../config/db');

function mapPeriodeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    namaPeriode: row.nama_periode,
    isAktif: Boolean(row.is_aktif),
  };
}

function mapPengurusDetailRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    periodeId: row.periode_id,
    anggotaId: row.anggota_id,
    jabatan: row.jabatan,
    urutanJabatan: Number(row.urutan_jabatan),
    nama: row.nama || null,
    dusun: row.dusun || null,
    hp: row.hp || null,
    status: row.status_anggota || null,
    email: row.email || null,
    fotoUrl: row.foto_url || null,
  };
}

async function findAllPeriode() {
  const [rows] = await pool.execute(
    `SELECT id, nama_periode, is_aktif
     FROM periode
     ORDER BY is_aktif DESC, nama_periode DESC`
  );
  return rows.map(mapPeriodeRow);
}

async function findPeriodeById(id) {
  const [rows] = await pool.execute(
    `SELECT id, nama_periode, is_aktif
     FROM periode
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return mapPeriodeRow(rows[0]);
}

async function findActivePeriode() {
  const [rows] = await pool.execute(
    `SELECT id, nama_periode, is_aktif
     FROM periode
     WHERE is_aktif = 1
     ORDER BY id ASC
     LIMIT 1`
  );
  return mapPeriodeRow(rows[0]);
}

async function findByPeriodeId(periodeId) {
  const [rows] = await pool.execute(
    `SELECT pg.id, pg.periode_id, pg.anggota_id, pg.jabatan, pg.urutan_jabatan,
            a.nama, a.dusun, a.hp, a.status_anggota, a.email, a.foto_url
     FROM pengurus pg
     LEFT JOIN anggota a ON pg.anggota_id = a.id
     WHERE pg.periode_id = ?
     ORDER BY pg.urutan_jabatan ASC`,
    [periodeId]
  );
  return rows.map(mapPengurusDetailRow);
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT pg.id, pg.periode_id, pg.anggota_id, pg.jabatan, pg.urutan_jabatan,
            a.nama, a.dusun, a.hp, a.status_anggota, a.email, a.foto_url
     FROM pengurus pg
     LEFT JOIN anggota a ON pg.anggota_id = a.id
     WHERE pg.id = ?
     LIMIT 1`,
    [id]
  );
  return mapPengurusDetailRow(rows[0]);
}

async function updateAnggota(id, anggotaId) {
  await pool.execute('UPDATE pengurus SET anggota_id = ? WHERE id = ?', [anggotaId ?? null, id]);
  return findById(id);
}

async function findActivePengurus() {
  const [rows] = await pool.execute(
    `SELECT pg.id, pg.jabatan, pg.anggota_id, pg.urutan_jabatan, a.nama, a.dusun
     FROM pengurus pg
     INNER JOIN periode p ON pg.periode_id = p.id
     LEFT JOIN anggota a ON pg.anggota_id = a.id
     WHERE p.is_aktif = 1
     ORDER BY pg.urutan_jabatan ASC`
  );

  return rows.map((row) => ({
    id: row.id,
    jabatan: row.jabatan,
    anggotaId: row.anggota_id,
    nama: row.nama || null,
    dusun: row.dusun || null,
  }));
}

async function countActivePengurus() {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM pengurus pg
     INNER JOIN periode p ON pg.periode_id = p.id
     WHERE p.is_aktif = 1`
  );
  return Number(rows[0]?.total || 0);
}

module.exports = {
  findAllPeriode,
  findPeriodeById,
  findActivePeriode,
  findByPeriodeId,
  findById,
  updateAnggota,
  findActivePengurus,
  countActivePengurus,
};
