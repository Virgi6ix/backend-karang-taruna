const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const pengumumanRepository = require('../repositories/pengumumanRepository');
const anggotaRepository = require('../repositories/anggotaRepository');

async function listPengumuman({ kategori = 'all', search = '' } = {}) {
  return pengumumanRepository.findAll({ kategori, search });
}

async function createPengumuman(payload, currentUser) {
  let penulisId = null;
  if (payload.penulisId !== undefined) {
    penulisId = payload.penulisId ? String(payload.penulisId).trim() : null;
  } else if (currentUser?.anggotaId) {
    penulisId = currentUser.anggotaId;
  }

  return withTransaction(async (connection) => {
    if (penulisId) {
      const penulis = await anggotaRepository.findById(penulisId, connection);
      if (!penulis) {
        throw new AppError('Penulis (anggota) tidak ditemukan', 404);
      }
    }

    const id = await pengumumanRepository.getNextId(connection);
    return pengumumanRepository.create(
      {
        id,
        judul: payload.judul.trim(),
        isi: payload.isi.trim(),
        kategori: payload.kategori ? payload.kategori.trim() : 'Organisasi',
        tanggal: payload.tanggal ? payload.tanggal.trim() : null,
        pinned: Boolean(payload.pinned),
        publik: payload.publik !== undefined ? Boolean(payload.publik) : true,
        penulisId,
      },
      connection
    );
  });
}

async function updatePengumuman(id, payload) {
  const existing = await pengumumanRepository.findById(id);
  if (!existing) {
    throw new AppError('Pengumuman tidak ditemukan', 404);
  }

  return pengumumanRepository.update(id, {
    judul: payload.judul !== undefined ? payload.judul.trim() : existing.judul,
    isi: payload.isi !== undefined ? payload.isi.trim() : existing.isi,
    kategori: payload.kategori !== undefined ? payload.kategori.trim() : existing.kategori,
    tanggal: payload.tanggal !== undefined ? payload.tanggal.trim() : existing.tanggal,
    pinned: payload.pinned !== undefined ? Boolean(payload.pinned) : existing.pinned,
    publik: payload.publik !== undefined ? Boolean(payload.publik) : existing.publik,
  });
}

async function deletePengumuman(id) {
  const existing = await pengumumanRepository.findById(id);
  if (!existing) {
    throw new AppError('Pengumuman tidak ditemukan', 404);
  }

  await pengumumanRepository.deleteById(id);
  return { id };
}

module.exports = {
  listPengumuman,
  createPengumuman,
  updatePengumuman,
  deletePengumuman,
};
