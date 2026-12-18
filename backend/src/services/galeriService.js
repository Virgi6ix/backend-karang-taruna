const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const galeriRepository = require('../repositories/galeriRepository');
const kegiatanRepository = require('../repositories/kegiatanRepository');

async function listGaleri({ kegiatanId = 'all' } = {}) {
  return galeriRepository.findPublic({ kegiatanId });
}

async function createGaleri(payload) {
  const kegiatanId =
    payload.kegiatanId !== undefined && payload.kegiatanId !== null && String(payload.kegiatanId).trim() !== ''
      ? String(payload.kegiatanId).trim()
      : null;

  return withTransaction(async (connection) => {
    if (kegiatanId) {
      const kegiatan = await kegiatanRepository.findById(kegiatanId, connection);
      if (!kegiatan) {
        throw new AppError('Kegiatan terkait tidak ditemukan', 404);
      }
    }

    const id = await galeriRepository.getNextId(connection);
    return galeriRepository.create(
      {
        id,
        kegiatanId,
        caption: payload.caption.trim(),
        warna: payload.warna.trim(),
      },
      connection
    );
  });
}

async function deleteGaleri(id) {
  const existing = await galeriRepository.findById(id);
  if (!existing) {
    throw new AppError('Item galeri tidak ditemukan', 404);
  }

  await galeriRepository.deleteById(id);
  return { id };
}

module.exports = {
  listGaleri,
  createGaleri,
  deleteGaleri,
};
