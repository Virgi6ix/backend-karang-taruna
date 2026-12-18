const { pool } = require('../config/db');

function mapKegiatanSummaryRow(row) {
  return {
    id: row.id,
    nama: row.nama,
    jenis: row.jenis,
    tanggal: row.tanggal,
    jamMulai: row.jam_mulai,
    jamSelesai: row.jam_selesai,
    lokasi: row.lokasi,
    deskripsi: row.deskripsi,
    status: row.status_kegiatan,
  };
}

function mapKegiatanFullRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    nama: row.nama,
    jenis: row.jenis,
    tanggal: row.tanggal,
    jamMulai: row.jam_mulai,
    jamSelesai: row.jam_selesai,
    lokasi: row.lokasi,
    deskripsi: row.deskripsi,
    pjId: row.pj_id,
    pjNama: row.pj_nama || null,
    status: row.status_kegiatan,
    laporan: {
      ringkasan: row.laporan_ringkasan || '',
      hasil: row.laporan_hasil || '',
      kendala: row.laporan_kendala || '',
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function countAll() {
  const [rows] = await pool.execute('SELECT COUNT(*) AS total FROM kegiatan');
  return Number(rows[0]?.total || 0);
}

async function countCurrentMonth() {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM kegiatan
     WHERE YEAR(tanggal) = YEAR(CURDATE())
       AND MONTH(tanggal) = MONTH(CURDATE())`
  );
  return Number(rows[0]?.total || 0);
}

async function countUpcoming() {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM kegiatan
     WHERE status_kegiatan IN ('direncanakan', 'berlangsung')`
  );
  return Number(rows[0]?.total || 0);
}

async function findPublicLandingAgenda() {
  const [rows] = await pool.execute(
    `SELECT id, nama, jenis, tanggal, jam_mulai, jam_selesai, lokasi, deskripsi, status_kegiatan
     FROM kegiatan
     WHERE status_kegiatan <> 'dibatalkan'
     ORDER BY
       CASE WHEN status_kegiatan IN ('berlangsung', 'direncanakan') THEN 0 ELSE 1 END ASC,
       ABS(DATEDIFF(tanggal, CURDATE())) ASC,
       id ASC
     LIMIT 6`
  );
  return rows.map(mapKegiatanSummaryRow);
}

async function findUpcomingDashboard() {
  const [rows] = await pool.execute(
    `SELECT id, nama, jenis, tanggal, jam_mulai, jam_selesai, lokasi, deskripsi, status_kegiatan
     FROM kegiatan
     WHERE status_kegiatan IN ('direncanakan', 'berlangsung')
     ORDER BY tanggal ASC, jam_mulai ASC, id ASC
     LIMIT 4`
  );
  return rows.map(mapKegiatanSummaryRow);
}

async function getCompletedAttendanceStats() {
  const [rows] = await pool.execute(
    `SELECT
       k.id,
       k.nama,
       k.tanggal,
       COUNT(DISTINCT kp.anggota_id) AS total_peserta,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'hadir' THEN ab.anggota_id ELSE NULL END) AS hadir_count
     FROM kegiatan k
     LEFT JOIN kegiatan_peserta kp ON k.id = kp.kegiatan_id
     LEFT JOIN absensi ab ON k.id = ab.kegiatan_id
     WHERE k.status_kegiatan = 'selesai'
     GROUP BY k.id, k.nama, k.tanggal
     ORDER BY k.tanggal DESC, k.id DESC`
  );

  return rows.map((row) => ({
    id: row.id,
    nama: row.nama,
    tanggal: row.tanggal,
    totalPeserta: Number(row.total_peserta || 0),
    hadirCount: Number(row.hadir_count || 0),
  }));
}

async function getMonthlyCountsLast6Months() {
  const [dateRows] = await pool.execute(
    'SELECT YEAR(CURDATE()) AS current_year, MONTH(CURDATE()) AS current_month'
  );
  const currentYear = Number(dateRows[0].current_year);
  const currentMonth = Number(dateRows[0].current_month);

  const [rows] = await pool.execute(
    `SELECT DATE_FORMAT(tanggal, '%Y-%m') AS ym, COUNT(*) AS total
     FROM kegiatan
     WHERE tanggal >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 5 MONTH), '%Y-%m-01')
     GROUP BY ym
     ORDER BY ym ASC`
  );

  return {
    currentYear,
    currentMonth,
    counts: rows.map((row) => ({
      ym: row.ym,
      total: Number(row.total),
    })),
  };
}

async function getCountsByJenis() {
  const [rows] = await pool.execute(
    `SELECT jenis, COUNT(*) AS total
     FROM kegiatan
     GROUP BY jenis`
  );
  return rows.map((row) => ({
    jenis: row.jenis,
    total: Number(row.total),
  }));
}

async function getCountsByStatus() {
  const [rows] = await pool.execute(
    `SELECT status_kegiatan, COUNT(*) AS total
     FROM kegiatan
     GROUP BY status_kegiatan`
  );
  return rows.map((row) => ({
    status: row.status_kegiatan,
    total: Number(row.total),
  }));
}

async function findAll({ search = '', jenis = 'all', status = 'all', bulan = 'all' } = {}) {
  const cleanSearch = typeof search === 'string' ? search.trim() : '';
  const searchPattern = `%${cleanSearch}%`;
  const cleanJenis = jenis || 'all';
  const cleanStatus = status || 'all';
  const cleanBulan = bulan || 'all';

  const [rows] = await pool.execute(
    `SELECT k.id, k.nama, k.jenis, k.tanggal, k.jam_mulai, k.jam_selesai, k.lokasi,
            k.deskripsi, k.pj_id, a.nama AS pj_nama, k.status_kegiatan,
            k.laporan_ringkasan, k.laporan_hasil, k.laporan_kendala,
            k.created_at, k.updated_at
     FROM kegiatan k
     LEFT JOIN anggota a ON k.pj_id = a.id
     WHERE (? = '' OR k.nama LIKE ? OR k.lokasi LIKE ? OR k.deskripsi LIKE ?)
       AND (? = 'all' OR k.jenis = ?)
       AND (? = 'all' OR k.status_kegiatan = ?)
       AND (
         ? = 'all'
         OR DATE_FORMAT(k.tanggal, '%Y-%m') = ?
         OR DATE_FORMAT(k.tanggal, '%m') = ?
       )
     ORDER BY k.tanggal DESC, k.id DESC`,
    [
      cleanSearch,
      searchPattern,
      searchPattern,
      searchPattern,
      cleanJenis,
      cleanJenis,
      cleanStatus,
      cleanStatus,
      cleanBulan,
      cleanBulan,
      cleanBulan,
    ]
  );

  return rows.map(mapKegiatanFullRow);
}

async function findByCalendarMonth(year, month) {
  const [rows] = await pool.execute(
    `SELECT k.id, k.nama, k.jenis, k.tanggal, k.jam_mulai, k.jam_selesai, k.lokasi,
            k.deskripsi, k.pj_id, a.nama AS pj_nama, k.status_kegiatan,
            k.laporan_ringkasan, k.laporan_hasil, k.laporan_kendala,
            k.created_at, k.updated_at
     FROM kegiatan k
     LEFT JOIN anggota a ON k.pj_id = a.id
     WHERE YEAR(k.tanggal) = ? AND MONTH(k.tanggal) = ?
     ORDER BY k.tanggal ASC, k.jam_mulai ASC, k.id ASC`,
    [year, month]
  );
  return rows.map(mapKegiatanFullRow);
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT k.id, k.nama, k.jenis, k.tanggal, k.jam_mulai, k.jam_selesai, k.lokasi,
            k.deskripsi, k.pj_id, a.nama AS pj_nama, a.dusun AS pj_dusun, a.hp AS pj_hp,
            k.status_kegiatan, k.laporan_ringkasan, k.laporan_hasil, k.laporan_kendala,
            k.created_at, k.updated_at
     FROM kegiatan k
     LEFT JOIN anggota a ON k.pj_id = a.id
     WHERE k.id = ?
     LIMIT 1`,
    [id]
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ...mapKegiatanFullRow(row),
    pj: row.pj_id
      ? {
          id: row.pj_id,
          nama: row.pj_nama,
          dusun: row.pj_dusun,
          hp: row.pj_hp,
        }
      : null,
  };
}

async function findPesertaIdsByKegiatanIds(kegiatanIds, connection = pool) {
  if (!Array.isArray(kegiatanIds) || kegiatanIds.length === 0) {
    return new Map();
  }
  const placeholders = kegiatanIds.map(() => '?').join(', ');
  const [rows] = await connection.execute(
    `SELECT kegiatan_id, anggota_id
     FROM kegiatan_peserta
     WHERE kegiatan_id IN (${placeholders})
     ORDER BY id ASC`,
    kegiatanIds
  );

  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.kegiatan_id)) {
      map.set(row.kegiatan_id, []);
    }
    map.get(row.kegiatan_id).push(row.anggota_id);
  }
  return map;
}

async function findDokumentasiByKegiatanIds(kegiatanIds, connection = pool) {
  if (!Array.isArray(kegiatanIds) || kegiatanIds.length === 0) {
    return new Map();
  }
  const placeholders = kegiatanIds.map(() => '?').join(', ');
  const [rows] = await connection.execute(
    `SELECT id, kegiatan_id, warna, caption, created_at
     FROM kegiatan_dokumentasi
     WHERE kegiatan_id IN (${placeholders})
     ORDER BY created_at ASC, id ASC`,
    kegiatanIds
  );

  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.kegiatan_id)) {
      map.set(row.kegiatan_id, []);
    }
    map.get(row.kegiatan_id).push({
      id: row.id,
      kegiatanId: row.kegiatan_id,
      warna: row.warna,
      caption: row.caption,
      createdAt: row.created_at,
    });
  }
  return map;
}

async function findPesertaWithAttendance(kegiatanId, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT kp.anggota_id, a.nama, a.dusun, a.jk, a.status_anggota, ab.status_hadir
     FROM kegiatan_peserta kp
     INNER JOIN anggota a ON kp.anggota_id = a.id
     LEFT JOIN absensi ab ON kp.kegiatan_id = ab.kegiatan_id AND kp.anggota_id = ab.anggota_id
     WHERE kp.kegiatan_id = ?
     ORDER BY a.nama ASC, kp.anggota_id ASC`,
    [kegiatanId]
  );

  return rows.map((row) => ({
    anggotaId: row.anggota_id,
    nama: row.nama,
    dusun: row.dusun,
    jk: row.jk,
    statusAnggota: row.status_anggota,
    statusHadir: row.status_hadir || null,
  }));
}

async function getNextId(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM kegiatan
     WHERE id REGEXP '^k[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 2) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );

  if (rows.length === 0) {
    return 'k001';
  }
  const currentNum = Number.parseInt(rows[0].id.slice(1), 10);
  return `k${String(currentNum + 1).padStart(3, '0')}`;
}

async function getNextDokumentasiId(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM kegiatan_dokumentasi
     WHERE id REGEXP '^d[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 2) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );

  if (rows.length === 0) {
    return 'd01';
  }
  const currentNum = Number.parseInt(rows[0].id.slice(1), 10);
  return `d${String(currentNum + 1).padStart(2, '0')}`;
}

async function create(data, connection) {
  await connection.execute(
    `INSERT INTO kegiatan (
       id, nama, jenis, tanggal, jam_mulai, jam_selesai, lokasi, deskripsi, pj_id, status_kegiatan
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.id,
      data.nama,
      data.jenis,
      data.tanggal,
      data.jamMulai,
      data.jamSelesai,
      data.lokasi,
      data.deskripsi ?? null,
      data.pjId ?? null,
      data.status,
    ]
  );
  return findById(data.id, connection);
}

async function update(id, data, connection) {
  await connection.execute(
    `UPDATE kegiatan
     SET nama = ?,
         jenis = ?,
         tanggal = ?,
         jam_mulai = ?,
         jam_selesai = ?,
         lokasi = ?,
         deskripsi = ?,
         pj_id = ?,
         status_kegiatan = ?
     WHERE id = ?`,
    [
      data.nama,
      data.jenis,
      data.tanggal,
      data.jamMulai,
      data.jamSelesai,
      data.lokasi,
      data.deskripsi ?? null,
      data.pjId ?? null,
      data.status,
      id,
    ]
  );
  return findById(id, connection);
}

async function replacePeserta(kegiatanId, pesertaIds, connection) {
  await connection.execute('DELETE FROM kegiatan_peserta WHERE kegiatan_id = ?', [kegiatanId]);

  if (pesertaIds.length > 0) {
    const valuesSql = pesertaIds.map(() => '(?, ?)').join(', ');
    const params = [];
    for (const anggotaId of pesertaIds) {
      params.push(kegiatanId, anggotaId);
    }
    await connection.execute(
      `INSERT INTO kegiatan_peserta (kegiatan_id, anggota_id) VALUES ${valuesSql}`,
      params
    );
  }

  if (pesertaIds.length === 0) {
    await connection.execute('DELETE FROM absensi WHERE kegiatan_id = ?', [kegiatanId]);
  } else {
    const keepPlaceholders = pesertaIds.map(() => '?').join(', ');
    await connection.execute(
      `DELETE FROM absensi WHERE kegiatan_id = ? AND anggota_id NOT IN (${keepPlaceholders})`,
      [kegiatanId, ...pesertaIds]
    );
  }
}

async function addDokumentasi(doc, connection) {
  await connection.execute(
    `INSERT INTO kegiatan_dokumentasi (id, kegiatan_id, warna, caption)
     VALUES (?, ?, ?, ?)`,
    [doc.id, doc.kegiatanId, doc.warna, doc.caption]
  );

  const [rows] = await connection.execute(
    `SELECT id, kegiatan_id, warna, caption, created_at
     FROM kegiatan_dokumentasi
     WHERE id = ?
     LIMIT 1`,
    [doc.id]
  );
  const row = rows[0];
  return {
    id: row.id,
    kegiatanId: row.kegiatan_id,
    warna: row.warna,
    caption: row.caption,
    createdAt: row.created_at,
  };
}

async function updateLaporan(id, laporan, connection = pool) {
  await connection.execute(
    `UPDATE kegiatan
     SET laporan_ringkasan = ?,
         laporan_hasil = ?,
         laporan_kendala = ?
     WHERE id = ?`,
    [laporan.ringkasan ?? null, laporan.hasil ?? null, laporan.kendala ?? null, id]
  );
  return findById(id, connection);
}

async function deleteById(id, connection = pool) {
  const [result] = await connection.execute('DELETE FROM kegiatan WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function findForLaporan({ bulan = 'all', tahun = 'all' } = {}) {
  const cleanBulan = bulan || 'all';
  const cleanTahun = tahun || 'all';

  const [rows] = await pool.execute(
    `SELECT
       k.id,
       k.nama,
       k.jenis,
       k.tanggal,
       k.jam_mulai,
       k.jam_selesai,
       k.lokasi,
       k.pj_id,
       a.nama AS pj_nama,
       k.status_kegiatan,
       k.laporan_ringkasan,
       k.laporan_hasil,
       k.laporan_kendala,
       COUNT(DISTINCT kp.anggota_id) AS total_peserta,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'hadir' THEN ab.anggota_id ELSE NULL END) AS hadir_count,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'izin' THEN ab.anggota_id ELSE NULL END) AS izin_count,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'sakit' THEN ab.anggota_id ELSE NULL END) AS sakit_count,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'alpa' THEN ab.anggota_id ELSE NULL END) AS alpa_count
     FROM kegiatan k
     LEFT JOIN anggota a ON k.pj_id = a.id
     LEFT JOIN kegiatan_peserta kp ON k.id = kp.kegiatan_id
     LEFT JOIN absensi ab ON k.id = ab.kegiatan_id
     WHERE (? = 'all' OR DATE_FORMAT(k.tanggal, '%m') = ?)
       AND (? = 'all' OR YEAR(k.tanggal) = ?)
     GROUP BY
       k.id, k.nama, k.jenis, k.tanggal, k.jam_mulai, k.jam_selesai, k.lokasi,
       k.pj_id, a.nama, k.status_kegiatan, k.laporan_ringkasan, k.laporan_hasil, k.laporan_kendala
     ORDER BY k.tanggal DESC, k.id DESC`,
    [cleanBulan, cleanBulan, cleanTahun, cleanTahun]
  );

  return rows.map((row) => {
    const totalPeserta = Number(row.total_peserta || 0);
    const hadir = Number(row.hadir_count || 0);
    return {
      id: row.id,
      nama: row.nama,
      jenis: row.jenis,
      tanggal: row.tanggal,
      jamMulai: row.jam_mulai,
      jamSelesai: row.jam_selesai,
      lokasi: row.lokasi,
      pjId: row.pj_id,
      pjNama: row.pj_nama || null,
      status: row.status_kegiatan,
      totalPeserta,
      hadir,
      izin: Number(row.izin_count || 0),
      sakit: Number(row.sakit_count || 0),
      alpa: Number(row.alpa_count || 0),
      rate: totalPeserta > 0 ? Math.round((hadir / totalPeserta) * 100) : 0,
      laporan: {
        ringkasan: row.laporan_ringkasan || '',
        hasil: row.laporan_hasil || '',
        kendala: row.laporan_kendala || '',
      },
    };
  });
}

module.exports = {
  countAll,
  countCurrentMonth,
  countUpcoming,
  findPublicLandingAgenda,
  findUpcomingDashboard,
  getCompletedAttendanceStats,
  getMonthlyCountsLast6Months,
  getCountsByJenis,
  getCountsByStatus,
  findAll,
  findByCalendarMonth,
  findById,
  findPesertaIdsByKegiatanIds,
  findDokumentasiByKegiatanIds,
  findPesertaWithAttendance,
  getNextId,
  getNextDokumentasiId,
  create,
  update,
  replacePeserta,
  addDokumentasi,
  updateLaporan,
  deleteById,
  findForLaporan,
};
