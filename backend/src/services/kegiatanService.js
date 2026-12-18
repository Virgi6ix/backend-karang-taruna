const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const { JENIS_KEGIATAN_VALUES, STATUS_KEGIATAN_VALUES } = require('../utils/validators');
const kegiatanRepository = require('../repositories/kegiatanRepository');
const anggotaRepository = require('../repositories/anggotaRepository');
const dashboardService = require('./dashboardService');

const BULAN_FILTER_REGEX = /^(0[1-9]|1[0-2]|\d{4}-(0[1-9]|1[0-2]))$/;

function hydrateKegiatanList(items, pesertaMap, docsMap) {
  return items.map((item) => ({
    ...item,
    pesertaIds: pesertaMap.get(item.id) || [],
    dokumentasi: docsMap.get(item.id) || [],
  }));
}

async function listKegiatan(query = {}) {
  const { search = '', jenis = 'all', status = 'all', bulan = 'all' } = query;

  if (jenis !== 'all' && !JENIS_KEGIATAN_VALUES.includes(jenis)) {
    throw new AppError('Parameter filter jenis kegiatan tidak valid', 400);
  }
  if (status !== 'all' && !STATUS_KEGIATAN_VALUES.includes(status)) {
    throw new AppError('Parameter filter status kegiatan tidak valid', 400);
  }
  if (bulan !== 'all' && !BULAN_FILTER_REGEX.test(String(bulan))) {
    throw new AppError('Parameter filter bulan harus all, MM, atau YYYY-MM', 400);
  }

  const items = await kegiatanRepository.findAll({ search, jenis, status, bulan });
  const ids = items.map((item) => item.id);
  const [pesertaMap, docsMap] = await Promise.all([
    kegiatanRepository.findPesertaIdsByKegiatanIds(ids),
    kegiatanRepository.findDokumentasiByKegiatanIds(ids),
  ]);

  return hydrateKegiatanList(items, pesertaMap, docsMap);
}

async function getStats() {
  const [charts, completedStats] = await Promise.all([
    dashboardService.getCharts(),
    kegiatanRepository.getCompletedAttendanceStats(),
  ]);

  const kehadiranPerKegiatan = completedStats.map((item) => ({
    id: item.id,
    nama: item.nama,
    tanggal: item.tanggal,
    totalPeserta: item.totalPeserta,
    hadirCount: item.hadirCount,
    rate: item.totalPeserta > 0 ? Math.round((item.hadirCount / item.totalPeserta) * 100) : 0,
  }));

  return {
    kegiatanPerBulan: charts.kegiatanPerBulan,
    kegiatanPerJenis: charts.kegiatanPerJenis,
    kegiatanPerStatus: charts.kegiatanPerStatus,
    kehadiranPerKegiatan,
  };
}

async function getKalender(query = {}) {
  const now = new Date();
  const year = query.year !== undefined ? Number.parseInt(query.year, 10) : now.getFullYear();
  const month = query.month !== undefined ? Number.parseInt(query.month, 10) : now.getMonth() + 1;

  if (Number.isNaN(year) || year < 2000 || year > 2100) {
    throw new AppError('Parameter year tidak valid (2000–2100)', 400);
  }
  if (Number.isNaN(month) || month < 1 || month > 12) {
    throw new AppError('Parameter month tidak valid (1–12)', 400);
  }

  const items = await kegiatanRepository.findByCalendarMonth(year, month);
  const ids = items.map((item) => item.id);
  const [pesertaMap, docsMap] = await Promise.all([
    kegiatanRepository.findPesertaIdsByKegiatanIds(ids),
    kegiatanRepository.findDokumentasiByKegiatanIds(ids),
  ]);

  return hydrateKegiatanList(items, pesertaMap, docsMap);
}

async function getKegiatanById(id, connection) {
  const [kegiatan, peserta, docsMap] = await Promise.all([
    kegiatanRepository.findById(id, connection),
    kegiatanRepository.findPesertaWithAttendance(id, connection),
    kegiatanRepository.findDokumentasiByKegiatanIds([id], connection),
  ]);

  if (!kegiatan) {
    throw new AppError('Kegiatan tidak ditemukan', 404);
  }

  return {
    ...kegiatan,
    pesertaIds: peserta.map((p) => p.anggotaId),
    peserta,
    dokumentasi: docsMap.get(id) || [],
  };
}

async function validateMemberReferences(pjId, pesertaIds, connection) {
  if (pjId) {
    const pj = await anggotaRepository.findById(pjId, connection);
    if (!pj) {
      throw new AppError('Penanggung jawab (anggota) tidak ditemukan', 404);
    }
  }

  if (pesertaIds.length > 0) {
    const existingIds = await anggotaRepository.findExistingIds(pesertaIds, connection);
    const existingSet = new Set(existingIds);
    const missing = pesertaIds.filter((id) => !existingSet.has(id));
    if (missing.length > 0) {
      throw new AppError(`Anggota peserta tidak ditemukan: ${missing.join(', ')}`, 404);
    }
  }
}

async function createKegiatan(payload) {
  const pjId = payload.pjId ? String(payload.pjId).trim() : null;
  const rawPesertaIds = Array.isArray(payload.pesertaIds) ? payload.pesertaIds : [];
  const pesertaIds = [...new Set(rawPesertaIds.map((id) => String(id).trim()).filter(Boolean))];

  return withTransaction(async (connection) => {
    await validateMemberReferences(pjId, pesertaIds, connection);

    const id = await kegiatanRepository.getNextId(connection);
    await kegiatanRepository.create(
      {
        id,
        nama: payload.nama.trim(),
        jenis: payload.jenis,
        tanggal: payload.tanggal.trim(),
        jamMulai: payload.jamMulai ? payload.jamMulai.trim() : '08:00',
        jamSelesai: payload.jamSelesai ? payload.jamSelesai.trim() : '12:00',
        lokasi: payload.lokasi.trim(),
        deskripsi: payload.deskripsi !== undefined && payload.deskripsi !== null ? payload.deskripsi.trim() : null,
        pjId,
        status: payload.status || 'direncanakan',
      },
      connection
    );

    if (pesertaIds.length > 0) {
      await kegiatanRepository.replacePeserta(id, pesertaIds, connection);
    }

    return getKegiatanById(id, connection);
  });
}

async function updateKegiatan(id, payload) {
  const hasPesertaIds = Array.isArray(payload.pesertaIds);
  const pesertaIds = hasPesertaIds
    ? [...new Set(payload.pesertaIds.map((item) => String(item).trim()).filter(Boolean))]
    : [];

  return withTransaction(async (connection) => {
    const existing = await kegiatanRepository.findById(id, connection);
    if (!existing) {
      throw new AppError('Kegiatan tidak ditemukan', 404);
    }

    const pjId =
      payload.pjId !== undefined
        ? payload.pjId
          ? String(payload.pjId).trim()
          : null
        : existing.pjId;

    await validateMemberReferences(pjId, hasPesertaIds ? pesertaIds : [], connection);

    await kegiatanRepository.update(
      id,
      {
        nama: payload.nama.trim(),
        jenis: payload.jenis,
        tanggal: payload.tanggal.trim(),
        jamMulai: payload.jamMulai ? payload.jamMulai.trim() : existing.jamMulai,
        jamSelesai: payload.jamSelesai ? payload.jamSelesai.trim() : existing.jamSelesai,
        lokasi: payload.lokasi.trim(),
        deskripsi:
          payload.deskripsi !== undefined
            ? payload.deskripsi !== null
              ? payload.deskripsi.trim()
              : null
            : existing.deskripsi,
        pjId,
        status: payload.status || existing.status,
      },
      connection
    );

    if (hasPesertaIds) {
      await kegiatanRepository.replacePeserta(id, pesertaIds, connection);
    }

    return getKegiatanById(id, connection);
  });
}

async function addDokumentasi(kegiatanId, { warna, caption }) {
  return withTransaction(async (connection) => {
    const existing = await kegiatanRepository.findById(kegiatanId, connection);
    if (!existing) {
      throw new AppError('Kegiatan tidak ditemukan', 404);
    }

    const id = await kegiatanRepository.getNextDokumentasiId(connection);
    return kegiatanRepository.addDokumentasi(
      {
        id,
        kegiatanId,
        warna: warna.trim(),
        caption: caption.trim(),
      },
      connection
    );
  });
}

async function updateLaporan(kegiatanId, payload) {
  const existing = await kegiatanRepository.findById(kegiatanId);
  if (!existing) {
    throw new AppError('Kegiatan tidak ditemukan', 404);
  }

  const ringkasan = payload.ringkasan ?? payload.laporanRingkasan ?? null;
  const hasil = payload.hasil ?? payload.laporanHasil ?? null;
  const kendala = payload.kendala ?? payload.laporanKendala ?? null;

  const updated = await kegiatanRepository.updateLaporan(kegiatanId, {
    ringkasan: ringkasan !== null ? String(ringkasan).trim() : null,
    hasil: hasil !== null ? String(hasil).trim() : null,
    kendala: kendala !== null ? String(kendala).trim() : null,
  });

  return {
    id: updated.id,
    laporan: updated.laporan,
  };
}

async function deleteKegiatan(id) {
  const existing = await kegiatanRepository.findById(id);
  if (!existing) {
    throw new AppError('Kegiatan tidak ditemukan', 404);
  }

  await kegiatanRepository.deleteById(id);
  return { id };
}

module.exports = {
  listKegiatan,
  getStats,
  getKalender,
  getKegiatanById,
  createKegiatan,
  updateKegiatan,
  addDokumentasi,
  updateLaporan,
  deleteKegiatan,
};
