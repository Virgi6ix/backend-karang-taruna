const anggotaRepository = require('../repositories/anggotaRepository');
const pengurusRepository = require('../repositories/pengurusRepository');
const kegiatanRepository = require('../repositories/kegiatanRepository');
const galeriRepository = require('../repositories/galeriRepository');
const pengumumanRepository = require('../repositories/pengumumanRepository');

async function getLandingData() {
  const [
    anggotaStats,
    totalPengurusAktif,
    totalKegiatan,
    pengurusAktif,
    kegiatan,
    galeri,
    pengumuman,
  ] = await Promise.all([
    anggotaRepository.getPublicSummaryStats(),
    pengurusRepository.countActivePengurus(),
    kegiatanRepository.countAll(),
    pengurusRepository.findActivePengurus(),
    kegiatanRepository.findPublicLandingAgenda(),
    galeriRepository.findLatestTop6(),
    pengumumanRepository.findPublicTop3(),
  ]);

  return {
    stats: {
      totalAnggotaAktif: anggotaStats.totalAnggotaAktif,
      totalPengurusAktif,
      totalKegiatan,
      totalDusun: anggotaStats.totalDusun,
    },
    pengurusAktif,
    kegiatan,
    galeri,
    pengumuman,
  };
}

async function getPublicPengumuman({ kategori = 'all', search = '' } = {}) {
  return pengumumanRepository.findPublic({ kategori, search });
}

async function getPublicGaleri({ kegiatanId = 'all' } = {}) {
  return galeriRepository.findPublic({ kegiatanId });
}

module.exports = {
  getLandingData,
  getPublicPengumuman,
  getPublicGaleri,
};
