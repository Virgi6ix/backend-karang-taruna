const anggotaRepository = require('../repositories/anggotaRepository');
const kegiatanRepository = require('../repositories/kegiatanRepository');
const absensiRepository = require('../repositories/absensiRepository');
const pengumumanRepository = require('../repositories/pengumumanRepository');
const { DUSUN_VALUES } = require('../utils/validators');

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const JENIS_COLOR_MAP = {
  Lingkungan: '#10B981',
  Olahraga: '#BEF264',
  Pendidikan: '#22D3EE',
  Sosial: '#FBBF24',
  'Seni & Budaya': '#A78BFA',
  Keagamaan: '#34D399',
  Rapat: '#94A3B8',
};

const STATUS_META = [
  { status: 'selesai', name: 'Selesai', color: '#10B981' },
  { status: 'berlangsung', name: 'Berlangsung', color: '#FBBF24' },
  { status: 'direncanakan', name: 'Direncanakan', color: '#22D3EE' },
  { status: 'dibatalkan', name: 'Dibatalkan', color: '#FB7185' },
];

function truncateLabel(text, maxLen = 18) {
  if (!text || text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 3)}...`;
}

async function getSummary(user) {
  const [upcomingKegiatan, latestPengumuman] = await Promise.all([
    kegiatanRepository.findUpcomingDashboard(),
    pengumumanRepository.findLatestTop3(),
  ]);

  if (user.role === 'admin') {
    const [anggotaStats, kegiatanBulanIni, completedStats] = await Promise.all([
      anggotaRepository.getAdminSummaryStats(),
      kegiatanRepository.countCurrentMonth(),
      kegiatanRepository.getCompletedAttendanceStats(),
    ]);

    const withParticipants = completedStats.filter((item) => item.totalPeserta > 0);
    const rataRataKehadiran =
      withParticipants.length > 0
        ? Math.round(
            withParticipants.reduce(
              (acc, item) => acc + (item.hadirCount / item.totalPeserta) * 100,
              0
            ) / withParticipants.length
          )
        : 0;

    return {
      totalAnggota: anggotaStats.totalAnggota,
      anggotaAktif: anggotaStats.anggotaAktif,
      kegiatanBulanIni,
      rataRataKehadiran,
      upcomingKegiatan,
      latestPengumuman,
    };
  }

  const kegiatanMendatang = await kegiatanRepository.countUpcoming();
  let keaktifanSaya = 0;
  let kegiatanDiikuti = 0;
  let statusKeanggotaan = 'aktif';

  if (user.anggotaId) {
    const [anggota, absensiSummary] = await Promise.all([
      anggotaRepository.findById(user.anggotaId),
      absensiRepository.getAnggotaAttendanceSummary(user.anggotaId),
    ]);

    kegiatanDiikuti = absensiSummary.hadirCount;
    keaktifanSaya =
      absensiSummary.totalRecords > 0
        ? Math.round((absensiSummary.hadirCount / absensiSummary.totalRecords) * 100)
        : 0;
    if (anggota) {
      statusKeanggotaan = anggota.status;
    }
  }

  return {
    keaktifanSaya,
    kegiatanDiikuti,
    kegiatanMendatang,
    statusKeanggotaan,
    upcomingKegiatan,
    latestPengumuman,
  };
}

async function getCharts() {
  const [completedStats, genderRows, dusunRows, monthlyData, jenisRows, statusRows] =
    await Promise.all([
      kegiatanRepository.getCompletedAttendanceStats(),
      anggotaRepository.getActiveGenderComposition(),
      anggotaRepository.getActiveDusunComposition(),
      kegiatanRepository.getMonthlyCountsLast6Months(),
      kegiatanRepository.getCountsByJenis(),
      kegiatanRepository.getCountsByStatus(),
    ]);

  const trenKehadiran = completedStats
    .slice(0, 6)
    .reverse()
    .map((item) => ({
      name: truncateLabel(item.nama, 18),
      kehadiran:
        item.totalPeserta > 0 ? Math.round((item.hadirCount / item.totalPeserta) * 100) : 0,
      totalPeserta: item.totalPeserta,
      hadir: item.hadirCount,
    }));

  const genderMap = new Map(genderRows.map((row) => [row.jk, row.total]));
  const komposisiGender = [
    { name: 'Laki-laki', value: genderMap.get('L') || 0, color: '#10B981' },
    { name: 'Perempuan', value: genderMap.get('P') || 0, color: '#BEF264' },
  ];

  const dusunMap = new Map(dusunRows.map((row) => [row.dusun, row.total]));
  const komposisiDusun = DUSUN_VALUES.map((dusun) => ({
    name: dusun,
    total: dusunMap.get(dusun) || 0,
  }));

  const monthCountMap = new Map(monthlyData.counts.map((row) => [row.ym, row.total]));
  const kegiatanPerBulan = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(monthlyData.currentYear, monthlyData.currentMonth - 1 - offset, 1));
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    kegiatanPerBulan.push({
      name: `${MONTH_SHORT_ID[month - 1]} ${String(year).slice(-2)}`,
      total: monthCountMap.get(prefix) || 0,
      year,
      month,
      prefix,
    });
  }

  const jenisMap = new Map(jenisRows.map((row) => [row.jenis, row.total]));
  const kegiatanPerJenis = Object.entries(JENIS_COLOR_MAP)
    .map(([jenis, color]) => ({
      name: jenis,
      value: jenisMap.get(jenis) || 0,
      color,
    }))
    .filter((item) => item.value > 0);

  const statusMap = new Map(statusRows.map((row) => [row.status, row.total]));
  const kegiatanPerStatus = STATUS_META.map((item) => ({
    name: item.name,
    value: statusMap.get(item.status) || 0,
    color: item.color,
    status: item.status,
  }));

  return {
    trenKehadiran,
    komposisiGender,
    komposisiDusun,
    kegiatanPerBulan,
    kegiatanPerJenis,
    kegiatanPerStatus,
  };
}

module.exports = {
  getSummary,
  getCharts,
};
