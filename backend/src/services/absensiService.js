const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const kegiatanRepository = require('../repositories/kegiatanRepository');
const absensiRepository = require('../repositories/absensiRepository');

async function listKegiatanRecap() {
  return absensiRepository.findKegiatanAttendanceRecap();
}

async function getKegiatanAbsensi(kegiatanId) {
  const [kegiatan, peserta, counters] = await Promise.all([
    kegiatanRepository.findById(kegiatanId),
    kegiatanRepository.findPesertaWithAttendance(kegiatanId),
    absensiRepository.getCountersByKegiatanId(kegiatanId),
  ]);

  if (!kegiatan) {
    throw new AppError('Kegiatan tidak ditemukan', 404);
  }

  return {
    kegiatan: {
      id: kegiatan.id,
      nama: kegiatan.nama,
      jenis: kegiatan.jenis,
      tanggal: kegiatan.tanggal,
      jamMulai: kegiatan.jamMulai,
      jamSelesai: kegiatan.jamSelesai,
      lokasi: kegiatan.lokasi,
      status: kegiatan.status,
    },
    peserta,
    counters,
  };
}

async function saveBulkAbsensi(kegiatanId, records) {
  const dedupedMap = new Map();
  for (const item of records) {
    dedupedMap.set(String(item.anggotaId).trim(), item.status);
  }
  const normalizedRecords = Array.from(dedupedMap.entries()).map(([anggotaId, status]) => ({
    anggotaId,
    status,
  }));

  return withTransaction(async (connection) => {
    const kegiatan = await kegiatanRepository.findById(kegiatanId, connection);
    if (!kegiatan) {
      throw new AppError('Kegiatan tidak ditemukan', 404);
    }

    const registeredSet = await absensiRepository.findRegisteredPesertaIds(kegiatanId, connection);
    const unregistered = normalizedRecords
      .map((r) => r.anggotaId)
      .filter((anggotaId) => !registeredSet.has(anggotaId));

    if (unregistered.length > 0) {
      throw new AppError(
        `Anggota belum terdaftar sebagai peserta kegiatan: ${unregistered.join(', ')}`,
        400
      );
    }

    const counters = await absensiRepository.upsertBulkForKegiatan(
      kegiatanId,
      normalizedRecords,
      connection
    );

    return {
      kegiatanId,
      counters,
    };
  });
}

async function getRekapAnggota() {
  return absensiRepository.findActiveAnggotaAttendanceRecap();
}

module.exports = {
  listKegiatanRecap,
  getKegiatanAbsensi,
  saveBulkAbsensi,
  getRekapAnggota,
};
