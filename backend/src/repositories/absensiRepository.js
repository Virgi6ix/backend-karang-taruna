const { pool } = require('../config/db');

async function getAnggotaAttendanceSummary(anggotaId) {
  const [rows] = await pool.execute(
    `SELECT
       COUNT(*) AS total_records,
       SUM(CASE WHEN status_hadir = 'hadir' THEN 1 ELSE 0 END) AS hadir_count
     FROM absensi
     WHERE anggota_id = ?`,
    [anggotaId]
  );

  return {
    totalRecords: Number(rows[0]?.total_records || 0),
    hadirCount: Number(rows[0]?.hadir_count || 0),
  };
}

async function findKegiatanAttendanceRecap() {
  const [rows] = await pool.execute(
    `SELECT
       k.id,
       k.nama,
       k.jenis,
       k.tanggal,
       k.lokasi,
       k.status_kegiatan,
       COUNT(DISTINCT kp.anggota_id) AS total_peserta,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'hadir' THEN ab.anggota_id ELSE NULL END) AS hadir_count,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'izin' THEN ab.anggota_id ELSE NULL END) AS izin_count,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'sakit' THEN ab.anggota_id ELSE NULL END) AS sakit_count,
       COUNT(DISTINCT CASE WHEN ab.status_hadir = 'alpa' THEN ab.anggota_id ELSE NULL END) AS alpa_count
     FROM kegiatan k
     LEFT JOIN kegiatan_peserta kp ON k.id = kp.kegiatan_id
     LEFT JOIN absensi ab ON k.id = ab.kegiatan_id
     GROUP BY k.id, k.nama, k.jenis, k.tanggal, k.lokasi, k.status_kegiatan
     ORDER BY k.tanggal DESC, k.id DESC`
  );

  return rows.map((row) => {
    const totalPeserta = Number(row.total_peserta || 0);
    const hadirCount = Number(row.hadir_count || 0);
    return {
      id: row.id,
      nama: row.nama,
      jenis: row.jenis,
      tanggal: row.tanggal,
      lokasi: row.lokasi,
      status: row.status_kegiatan,
      totalPeserta,
      hadirCount,
      izinCount: Number(row.izin_count || 0),
      sakitCount: Number(row.sakit_count || 0),
      alpaCount: Number(row.alpa_count || 0),
      rate: totalPeserta > 0 ? Math.round((hadirCount / totalPeserta) * 100) : 0,
    };
  });
}

async function getCountersByKegiatanId(kegiatanId, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT
       COALESCE(SUM(CASE WHEN status_hadir = 'hadir' THEN 1 ELSE 0 END), 0) AS hadir,
       COALESCE(SUM(CASE WHEN status_hadir = 'izin' THEN 1 ELSE 0 END), 0) AS izin,
       COALESCE(SUM(CASE WHEN status_hadir = 'sakit' THEN 1 ELSE 0 END), 0) AS sakit,
       COALESCE(SUM(CASE WHEN status_hadir = 'alpa' THEN 1 ELSE 0 END), 0) AS alpa
     FROM absensi
     WHERE kegiatan_id = ?`,
    [kegiatanId]
  );

  return {
    hadir: Number(rows[0]?.hadir || 0),
    izin: Number(rows[0]?.izin || 0),
    sakit: Number(rows[0]?.sakit || 0),
    alpa: Number(rows[0]?.alpa || 0),
  };
}

async function findRegisteredPesertaIds(kegiatanId, connection) {
  const [rows] = await connection.execute(
    'SELECT anggota_id FROM kegiatan_peserta WHERE kegiatan_id = ?',
    [kegiatanId]
  );
  return new Set(rows.map((row) => row.anggota_id));
}

async function findExistingMapByKegiatanId(kegiatanId, connection) {
  const [rows] = await connection.execute(
    'SELECT id, anggota_id FROM absensi WHERE kegiatan_id = ? FOR UPDATE',
    [kegiatanId]
  );
  return new Map(rows.map((row) => [row.anggota_id, row.id]));
}

async function getNextNumericIdSeed(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM absensi
     WHERE id REGEXP '^abs[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 4) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );
  if (rows.length === 0) {
    return 0;
  }
  return Number.parseInt(rows[0].id.slice(3), 10);
}

async function upsertBulkForKegiatan(kegiatanId, records, connection) {
  const existingMap = await findExistingMapByKegiatanId(kegiatanId, connection);
  let nextNum = await getNextNumericIdSeed(connection);

  for (const record of records) {
    if (existingMap.has(record.anggotaId)) {
      await connection.execute(
        'UPDATE absensi SET status_hadir = ? WHERE kegiatan_id = ? AND anggota_id = ?',
        [record.status, kegiatanId, record.anggotaId]
      );
    } else {
      nextNum += 1;
      const newId = `abs${String(nextNum).padStart(3, '0')}`;
      await connection.execute(
        `INSERT INTO absensi (id, kegiatan_id, anggota_id, status_hadir)
         VALUES (?, ?, ?, ?)`,
        [newId, kegiatanId, record.anggotaId, record.status]
      );
    }
  }

  return getCountersByKegiatanId(kegiatanId, connection);
}

async function findActiveAnggotaAttendanceRecap() {
  const [rows] = await pool.execute(
    `SELECT
       a.id AS anggota_id,
       a.nama,
       a.dusun,
       a.jk,
       COALESCE(SUM(CASE WHEN ab.status_hadir = 'hadir' THEN 1 ELSE 0 END), 0) AS hadir,
       COALESCE(SUM(CASE WHEN ab.status_hadir = 'izin' THEN 1 ELSE 0 END), 0) AS izin,
       COALESCE(SUM(CASE WHEN ab.status_hadir = 'sakit' THEN 1 ELSE 0 END), 0) AS sakit,
       COALESCE(SUM(CASE WHEN ab.status_hadir = 'alpa' THEN 1 ELSE 0 END), 0) AS alpa,
       COUNT(ab.id) AS total
     FROM anggota a
     LEFT JOIN absensi ab ON a.id = ab.anggota_id
     WHERE a.status_anggota = 'aktif'
     GROUP BY a.id, a.nama, a.dusun, a.jk
     ORDER BY a.nama ASC, a.id ASC`
  );

  return rows.map((row) => {
    const hadir = Number(row.hadir || 0);
    const izin = Number(row.izin || 0);
    const sakit = Number(row.sakit || 0);
    const alpa = Number(row.alpa || 0);
    const total = Number(row.total || 0);
    return {
      anggotaId: row.anggota_id,
      nama: row.nama,
      dusun: row.dusun,
      jk: row.jk,
      hadir,
      izin,
      sakit,
      alpa,
      total,
      rate: total > 0 ? Math.round((hadir / total) * 100) : 0,
    };
  });
}

module.exports = {
  getAnggotaAttendanceSummary,
  findKegiatanAttendanceRecap,
  getCountersByKegiatanId,
  findRegisteredPesertaIds,
  upsertBulkForKegiatan,
  findActiveAnggotaAttendanceRecap,
};
