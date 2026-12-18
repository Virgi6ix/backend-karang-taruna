const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const { DUSUN_VALUES, STATUS_ANGGOTA_VALUES } = require('../utils/validators');
const anggotaRepository = require('../repositories/anggotaRepository');
const userRepository = require('../repositories/userRepository');

const ALLOWED_AGE_RANGES = new Set(['all', '<20', '20-25', '26-30', '>30']);

async function listAnggota(query = {}) {
  const {
    search = '',
    status = 'all',
    dusun = 'all',
    ageRange = 'all',
    sortBy = 'nama',
    sortOrder = 'asc',
    page = '1',
    limit = '10',
  } = query;

  if (status !== 'all' && !STATUS_ANGGOTA_VALUES.includes(status)) {
    throw new AppError('Parameter filter status tidak valid', 400);
  }

  if (dusun !== 'all' && !DUSUN_VALUES.includes(dusun)) {
    throw new AppError('Parameter filter dusun tidak valid', 400);
  }

  if (!ALLOWED_AGE_RANGES.has(ageRange)) {
    throw new AppError('Parameter filter ageRange tidak valid', 400);
  }

  if (!Object.prototype.hasOwnProperty.call(anggotaRepository.SORT_COLUMN_ALLOWLIST, sortBy)) {
    throw new AppError('Parameter sortBy tidak valid', 400);
  }

  const normalizedOrder = String(sortOrder).toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(anggotaRepository.SORT_ORDER_ALLOWLIST, normalizedOrder)) {
    throw new AppError('Parameter sortOrder harus asc atau desc', 400);
  }

  const parsedPage = Number.parseInt(page, 10);
  const parsedLimit = Number.parseInt(limit, 10);
  if (Number.isNaN(parsedPage) || parsedPage < 1 || Number.isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    throw new AppError('Parameter page dan limit harus berupa angka positif (limit maks 100)', 400);
  }

  return anggotaRepository.findAll({
    search,
    status,
    dusun,
    ageRange,
    sortBy,
    sortOrder: normalizedOrder,
    page: parsedPage,
    limit: parsedLimit,
  });
}

async function getAnggotaById(id) {
  const [anggota, riwayatKehadiran, jabatanAktif] = await Promise.all([
    anggotaRepository.findById(id),
    anggotaRepository.findAttendanceHistoryByAnggotaId(id),
    anggotaRepository.findActiveJabatanByAnggotaId(id),
  ]);

  if (!anggota) {
    throw new AppError('Anggota tidak ditemukan', 404);
  }

  const totalAbsensi = riwayatKehadiran.length;
  const totalHadir = riwayatKehadiran.filter((item) => item.statusHadir === 'hadir').length;
  const persenKeaktifan = totalAbsensi > 0 ? Math.round((totalHadir / totalAbsensi) * 100) : 0;

  return {
    ...anggota,
    persenKeaktifan,
    totalHadir,
    totalAbsensi,
    jabatanAktif,
    riwayatKehadiran,
  };
}

async function createAnggota(payload) {
  const cleanNik = payload.nik.trim();

  return withTransaction(async (connection) => {
    const nikExists = await anggotaRepository.existsByNik(cleanNik, connection);
    if (nikExists) {
      throw new AppError('Validasi gagal pada input yang dikirim', 409, {
        errors: {
          nik: 'NIK sudah terdaftar dalam sistem',
        },
      });
    }

    const id = await anggotaRepository.getNextId(connection);

    return anggotaRepository.create(
      {
        id,
        nik: cleanNik,
        nama: payload.nama.trim(),
        email: payload.email.trim().toLowerCase(),
        tempatLahir: payload.tempatLahir ? payload.tempatLahir.trim() : 'Bogor',
        tglLahir: payload.tglLahir.trim(),
        jk: payload.jk,
        dusun: payload.dusun,
        rt: payload.rt ? payload.rt.trim() : '01',
        rw: payload.rw ? payload.rw.trim() : '01',
        hp: payload.hp.trim(),
        pendidikan: payload.pendidikan || 'SMA/SMK',
        pekerjaan: payload.pekerjaan ? payload.pekerjaan.trim() : null,
        status: payload.status || 'aktif',
        tglGabung: payload.tglGabung ? payload.tglGabung.trim() : null,
        fotoUrl: payload.fotoUrl ? payload.fotoUrl.trim() : null,
      },
      connection
    );
  });
}

async function updateAnggota(id, payload) {
  const cleanNik = payload.nik.trim();

  return withTransaction(async (connection) => {
    const existing = await anggotaRepository.findById(id, connection);
    if (!existing) {
      throw new AppError('Anggota tidak ditemukan', 404);
    }

    const nikConflict = await anggotaRepository.existsByNikExcludingId(cleanNik, id, connection);
    if (nikConflict) {
      throw new AppError('Validasi gagal pada input yang dikirim', 409, {
        errors: {
          nik: 'NIK sudah terdaftar pada anggota lain',
        },
      });
    }

    return anggotaRepository.update(
      id,
      {
        nik: cleanNik,
        nama: payload.nama.trim(),
        email: payload.email.trim().toLowerCase(),
        tempatLahir: payload.tempatLahir !== undefined ? payload.tempatLahir.trim() : existing.tempatLahir,
        tglLahir: payload.tglLahir.trim(),
        jk: payload.jk,
        dusun: payload.dusun,
        rt: payload.rt !== undefined ? payload.rt.trim() : existing.rt,
        rw: payload.rw !== undefined ? payload.rw.trim() : existing.rw,
        hp: payload.hp.trim(),
        pendidikan: payload.pendidikan || existing.pendidikan,
        pekerjaan:
          payload.pekerjaan !== undefined
            ? payload.pekerjaan
              ? payload.pekerjaan.trim()
              : null
            : existing.pekerjaan,
        status: payload.status || existing.status,
        fotoUrl:
          payload.fotoUrl !== undefined
            ? payload.fotoUrl
              ? payload.fotoUrl.trim()
              : null
            : existing.fotoUrl,
      },
      connection
    );
  });
}

async function verifyAnggota(id) {
  return withTransaction(async (connection) => {
    const existing = await anggotaRepository.findById(id, connection);
    if (!existing) {
      throw new AppError('Anggota tidak ditemukan', 404);
    }

    if (existing.status !== 'menunggu') {
      throw new AppError('Hanya anggota dengan status menunggu yang dapat diverifikasi', 400);
    }

    const updated = await anggotaRepository.updateStatus(id, 'aktif', connection);
    await userRepository.activateByAnggotaId(id, connection);

    return updated;
  });
}

async function deleteAnggota(id) {
  return withTransaction(async (connection) => {
    const existing = await anggotaRepository.findById(id, connection);
    if (!existing) {
      throw new AppError('Anggota tidak ditemukan', 404);
    }

    await userRepository.deleteByAnggotaId(id, connection);
    await anggotaRepository.deleteById(id, connection);

    return { id };
  });
}

module.exports = {
  listAnggota,
  getAnggotaById,
  createAnggota,
  updateAnggota,
  verifyAnggota,
  deleteAnggota,
};
