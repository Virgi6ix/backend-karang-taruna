const { pool } = require('../config/db');

function mapPengumumanRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    judul: row.judul,
    isi: row.isi,
    kategori: row.kategori,
    tanggal: row.tanggal,
    pinned: Boolean(row.is_pinned),
    publik: Boolean(row.is_publik),
    penulisId: row.penulis_id,
    penulisNama: row.penulis_nama || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findAll({ kategori = 'all', search = '' } = {}) {
  const cleanKategori = kategori && kategori.trim() ? kategori.trim() : 'all';
  const cleanSearch = search && search.trim() ? search.trim() : '';
  const searchPattern = `%${cleanSearch}%`;

  const [rows] = await pool.execute(
    `SELECT p.id, p.judul, p.isi, p.kategori, p.tanggal, p.is_pinned, p.is_publik,
            p.penulis_id, a.nama AS penulis_nama, p.created_at, p.updated_at
     FROM pengumuman p
     LEFT JOIN anggota a ON p.penulis_id = a.id
     WHERE (? = 'all' OR p.kategori = ?)
       AND (? = '' OR p.judul LIKE ? OR p.isi LIKE ?)
     ORDER BY p.is_pinned DESC, p.tanggal DESC, p.id DESC`,
    [cleanKategori, cleanKategori, cleanSearch, searchPattern, searchPattern]
  );

  return rows.map(mapPengumumanRow);
}

async function findPublic({ kategori = 'all', search = '' } = {}) {
  const cleanKategori = kategori && kategori.trim() ? kategori.trim() : 'all';
  const cleanSearch = search && search.trim() ? search.trim() : '';
  const searchPattern = `%${cleanSearch}%`;

  const [rows] = await pool.execute(
    `SELECT p.id, p.judul, p.isi, p.kategori, p.tanggal, p.is_pinned, p.is_publik,
            p.penulis_id, a.nama AS penulis_nama, p.created_at, p.updated_at
     FROM pengumuman p
     LEFT JOIN anggota a ON p.penulis_id = a.id
     WHERE p.is_publik = 1
       AND (? = 'all' OR p.kategori = ?)
       AND (? = '' OR p.judul LIKE ? OR p.isi LIKE ?)
     ORDER BY p.is_pinned DESC, p.tanggal DESC, p.id DESC`,
    [cleanKategori, cleanKategori, cleanSearch, searchPattern, searchPattern]
  );

  return rows.map(mapPengumumanRow);
}

async function findPublicTop3() {
  const [rows] = await pool.execute(
    `SELECT p.id, p.judul, p.isi, p.kategori, p.tanggal, p.is_pinned, p.is_publik,
            p.penulis_id, a.nama AS penulis_nama, p.created_at, p.updated_at
     FROM pengumuman p
     LEFT JOIN anggota a ON p.penulis_id = a.id
     WHERE p.is_publik = 1
     ORDER BY p.is_pinned DESC, p.tanggal DESC, p.id DESC
     LIMIT 3`
  );

  return rows.map(mapPengumumanRow);
}

async function findLatestTop3() {
  const [rows] = await pool.execute(
    `SELECT p.id, p.judul, p.isi, p.kategori, p.tanggal, p.is_pinned, p.is_publik,
            p.penulis_id, a.nama AS penulis_nama, p.created_at, p.updated_at
     FROM pengumuman p
     LEFT JOIN anggota a ON p.penulis_id = a.id
     ORDER BY p.tanggal DESC, p.is_pinned DESC, p.id DESC
     LIMIT 3`
  );

  return rows.map(mapPengumumanRow);
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT p.id, p.judul, p.isi, p.kategori, p.tanggal, p.is_pinned, p.is_publik,
            p.penulis_id, a.nama AS penulis_nama, p.created_at, p.updated_at
     FROM pengumuman p
     LEFT JOIN anggota a ON p.penulis_id = a.id
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );
  return mapPengumumanRow(rows[0]);
}

async function getNextId(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM pengumuman
     WHERE id REGEXP '^png[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 4) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );

  if (rows.length === 0) {
    return 'png001';
  }
  const currentNum = Number.parseInt(rows[0].id.slice(3), 10);
  return `png${String(currentNum + 1).padStart(3, '0')}`;
}

async function create(data, connection = pool) {
  await connection.execute(
    `INSERT INTO pengumuman (id, judul, isi, kategori, tanggal, is_pinned, is_publik, penulis_id)
     VALUES (?, ?, ?, ?, COALESCE(?, CURDATE()), ?, ?, ?)`,
    [
      data.id,
      data.judul,
      data.isi,
      data.kategori || 'Organisasi',
      data.tanggal ?? null,
      data.pinned ? 1 : 0,
      data.publik ? 1 : 0,
      data.penulisId ?? null,
    ]
  );
  return findById(data.id, connection);
}

async function update(id, data, connection = pool) {
  await connection.execute(
    `UPDATE pengumuman
     SET judul = ?,
         isi = ?,
         kategori = ?,
         tanggal = ?,
         is_pinned = ?,
         is_publik = ?
     WHERE id = ?`,
    [
      data.judul,
      data.isi,
      data.kategori,
      data.tanggal,
      data.pinned ? 1 : 0,
      data.publik ? 1 : 0,
      id,
    ]
  );
  return findById(id, connection);
}

async function deleteById(id, connection = pool) {
  const [result] = await connection.execute('DELETE FROM pengumuman WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findPublic,
  findPublicTop3,
  findLatestTop3,
  findById,
  getNextId,
  create,
  update,
  deleteById,
};
