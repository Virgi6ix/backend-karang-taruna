const { pool } = require('../config/db');

function mapGaleriRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    kegiatanId: row.kegiatan_id,
    kegiatanNama: row.kegiatan_nama || null,
    caption: row.caption,
    warna: row.warna,
    createdAt: row.created_at,
  };
}

async function findPublic({ kegiatanId = 'all' } = {}) {
  const cleanKegiatanId = kegiatanId && kegiatanId.trim() ? kegiatanId.trim() : 'all';

  const [rows] = await pool.execute(
    `SELECT g.id, g.kegiatan_id, k.nama AS kegiatan_nama, g.caption, g.warna, g.created_at
     FROM galeri g
     LEFT JOIN kegiatan k ON g.kegiatan_id = k.id
     WHERE (? = 'all' OR g.kegiatan_id = ?)
     ORDER BY g.created_at DESC, g.id DESC`,
    [cleanKegiatanId, cleanKegiatanId]
  );

  return rows.map(mapGaleriRow);
}

async function findLatestTop6() {
  const [rows] = await pool.execute(
    `SELECT g.id, g.kegiatan_id, k.nama AS kegiatan_nama, g.caption, g.warna, g.created_at
     FROM galeri g
     LEFT JOIN kegiatan k ON g.kegiatan_id = k.id
     ORDER BY g.created_at DESC, g.id DESC
     LIMIT 6`
  );

  return rows.map(mapGaleriRow);
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT g.id, g.kegiatan_id, k.nama AS kegiatan_nama, g.caption, g.warna, g.created_at
     FROM galeri g
     LEFT JOIN kegiatan k ON g.kegiatan_id = k.id
     WHERE g.id = ?
     LIMIT 1`,
    [id]
  );
  return mapGaleriRow(rows[0]);
}

async function getNextId(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM galeri
     WHERE id REGEXP '^g[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 2) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );

  if (rows.length === 0) {
    return 'g001';
  }
  const currentNum = Number.parseInt(rows[0].id.slice(1), 10);
  return `g${String(currentNum + 1).padStart(3, '0')}`;
}

async function create(data, connection = pool) {
  await connection.execute(
    `INSERT INTO galeri (id, kegiatan_id, caption, warna)
     VALUES (?, ?, ?, ?)`,
    [data.id, data.kegiatanId ?? null, data.caption, data.warna]
  );
  return findById(data.id, connection);
}

async function deleteById(id, connection = pool) {
  const [result] = await connection.execute('DELETE FROM galeri WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findPublic,
  findLatestTop6,
  findById,
  getNextId,
  create,
  deleteById,
};
