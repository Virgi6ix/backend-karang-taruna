const AppError = require('../utils/AppError');
const anggotaRepository = require('../repositories/anggotaRepository');
const kegiatanRepository = require('../repositories/kegiatanRepository');
const absensiRepository = require('../repositories/absensiRepository');
const pengurusService = require('./pengurusService');

const MONTH_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const ALLOWED_LAPORAN_TYPES = new Set(['anggota', 'pengurus', 'kegiatan', 'kehadiran']);

function normalizeBulanFilter(bulan) {
  if (bulan === undefined || bulan === null || bulan === '' || bulan === 'all') {
    return 'all';
  }
  const num = Number.parseInt(String(bulan), 10);
  if (Number.isNaN(num) || num < 1 || num > 12 || !/^\d{1,2}$/.test(String(bulan).trim())) {
    throw new AppError('Parameter bulan harus "all" atau 01–12', 400);
  }
  return String(num).padStart(2, '0');
}

function normalizeTahunFilter(tahun) {
  if (tahun === undefined || tahun === null || tahun === '' || tahun === 'all') {
    return 'all';
  }
  const num = Number.parseInt(String(tahun), 10);
  if (Number.isNaN(num) || num < 2000 || num > 2100 || !/^\d{4}$/.test(String(tahun).trim())) {
    throw new AppError('Parameter tahun harus "all" atau 4 digit tahun (2000–2100)', 400);
  }
  return String(num);
}

function buildPeriodeLabel(bulan, tahun) {
  if (bulan === 'all' && tahun === 'all') {
    return 'Semua Periode';
  }
  if (bulan === 'all') {
    return `Tahun ${tahun}`;
  }
  const monthName = MONTH_FULL_ID[Number.parseInt(bulan, 10) - 1];
  if (tahun === 'all') {
    return `Bulan ${monthName} (Semua Tahun)`;
  }
  return `${monthName} ${tahun}`;
}

async function getResume(query = {}) {
  const bulan = normalizeBulanFilter(query.bulan);
  const tahun = normalizeTahunFilter(query.tahun);
  const periodeLabel = buildPeriodeLabel(bulan, tahun);

  const rows = await kegiatanRepository.findForLaporan({ bulan, tahun });

  const total = rows.length;
  const selesai = rows.filter((r) => r.status === 'selesai').length;
  const berlangsung = rows.filter((r) => r.status === 'berlangsung').length;
  const direncanakan = rows.filter((r) => r.status === 'direncanakan').length;
  const dibatalkan = rows.filter((r) => r.status === 'dibatalkan').length;

  const completedWithParticipants = rows.filter((r) => r.status === 'selesai' && r.totalPeserta > 0);
  const avgAttendance =
    completedWithParticipants.length > 0
      ? Math.round(
          completedWithParticipants.reduce((acc, r) => acc + r.rate, 0) /
            completedWithParticipants.length
        )
      : 0;

  const jenisCounts = new Map();
  for (const row of rows) {
    jenisCounts.set(row.jenis, (jenisCounts.get(row.jenis) || 0) + 1);
  }

  let jenisTerbanyak = '-';
  if (jenisCounts.size > 0) {
    const [topJenis, topCount] = [...jenisCounts.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    )[0];
    jenisTerbanyak = `${topJenis} (${topCount} agenda)`;
  }

  let tertinggi = null;
  let terendah = null;
  if (completedWithParticipants.length > 0) {
    const sorted = [...completedWithParticipants].sort(
      (a, b) => b.rate - a.rate || b.hadir - a.hadir || a.id.localeCompare(b.id)
    );
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];

    tertinggi = {
      id: best.id,
      nama: best.nama,
      hadir: best.hadir,
      totalPeserta: best.totalPeserta,
      rate: best.rate,
    };
    terendah = {
      id: worst.id,
      nama: worst.nama,
      hadir: worst.hadir,
      totalPeserta: worst.totalPeserta,
      rate: worst.rate,
    };
  }

  let narasi;
  if (total === 0) {
    narasi = `Pada periode ${periodeLabel}, belum terdapat agenda kegiatan Karang Taruna Desa Malasari yang tercatat.`;
  } else {
    narasi =
      `Pada periode ${periodeLabel}, Karang Taruna Desa Malasari telah melaksanakan dan merencanakan total ${total} kegiatan ` +
      `(${selesai} selesai, ${berlangsung} berlangsung, ${direncanakan} direncanakan, dan ${dibatalkan} dibatalkan). ` +
      `Bidang kegiatan terbanyak adalah ${jenisTerbanyak} dengan rata-rata tingkat kehadiran sebesar ${avgAttendance}%.`;
    if (tertinggi) {
      narasi += ` Rekor partisipasi tertinggi tercatat pada "${tertinggi.nama}" (${tertinggi.rate}%).`;
    }
  }

  return {
    periodeLabel,
    summary: {
      total,
      selesai,
      berlangsung,
      direncanakan,
      dibatalkan,
      avgAttendance,
      jenisTerbanyak,
    },
    tertinggi,
    terendah,
    narasi,
    rows: rows.map((row) => ({
      id: row.id,
      nama: row.nama,
      jenis: row.jenis,
      tanggal: row.tanggal,
      lokasi: row.lokasi,
      pjNama: row.pjNama,
      status: row.status,
      totalPeserta: row.totalPeserta,
      hadir: row.hadir,
      rate: row.rate,
    })),
  };
}

async function getLaporanByType(type, query = {}) {
  if (!ALLOWED_LAPORAN_TYPES.has(type)) {
    throw new AppError(
      'Tipe laporan harus salah satu dari: anggota, pengurus, kegiatan, kehadiran',
      400
    );
  }

  if (type === 'anggota') {
    const rows = await anggotaRepository.findAllForLaporan();
    return {
      rows,
      meta: {
        type: 'anggota',
        total: rows.length,
        summary: {
          aktif: rows.filter((r) => r.status === 'aktif').length,
          nonaktif: rows.filter((r) => r.status === 'nonaktif').length,
          alumni: rows.filter((r) => r.status === 'alumni').length,
          menunggu: rows.filter((r) => r.status === 'menunggu').length,
        },
      },
    };
  }

  if (type === 'pengurus') {
    const { periode, items } = await pengurusService.listPengurus(query.periodeId);
    return {
      rows: items,
      meta: {
        type: 'pengurus',
        total: items.length,
        periode,
      },
    };
  }

  if (type === 'kegiatan') {
    const rows = await kegiatanRepository.findForLaporan();
    return {
      rows,
      meta: {
        type: 'kegiatan',
        total: rows.length,
        summary: {
          selesai: rows.filter((r) => r.status === 'selesai').length,
          berlangsung: rows.filter((r) => r.status === 'berlangsung').length,
          direncanakan: rows.filter((r) => r.status === 'direncanakan').length,
          dibatalkan: rows.filter((r) => r.status === 'dibatalkan').length,
        },
      },
    };
  }

  const rows = await absensiRepository.findActiveAnggotaAttendanceRecap();
  const withRecords = rows.filter((r) => r.total > 0);
  const avgRate =
    withRecords.length > 0
      ? Math.round(withRecords.reduce((acc, r) => acc + r.rate, 0) / withRecords.length)
      : 0;

  return {
    rows,
    meta: {
      type: 'kehadiran',
      total: rows.length,
      avgRate,
    },
  };
}

module.exports = {
  getResume,
  getLaporanByType,
};
