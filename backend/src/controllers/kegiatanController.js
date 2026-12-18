const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const kegiatanService = require('../services/kegiatanService');

const list = asyncHandler(async (req, res) => {
  const data = await kegiatanService.listKegiatan(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar kegiatan berhasil diambil',
    data,
  });
});

const getStats = asyncHandler(async (_req, res) => {
  const data = await kegiatanService.getStats();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Statistik kegiatan berhasil diambil',
    data,
  });
});

const getKalender = asyncHandler(async (req, res) => {
  const data = await kegiatanService.getKalender(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Agenda kalender kegiatan berhasil diambil',
    data,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await kegiatanService.getKegiatanById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail kegiatan berhasil diambil',
    data,
  });
});

const create = asyncHandler(async (req, res) => {
  const data = await kegiatanService.createKegiatan(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kegiatan baru berhasil ditambahkan',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await kegiatanService.updateKegiatan(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data kegiatan berhasil diperbarui',
    data,
  });
});

const addDokumentasi = asyncHandler(async (req, res) => {
  const data = await kegiatanService.addDokumentasi(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Dokumentasi kegiatan berhasil ditambahkan',
    data,
  });
});

const updateLaporan = asyncHandler(async (req, res) => {
  const data = await kegiatanService.updateLaporan(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Laporan kegiatan berhasil diperbarui',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await kegiatanService.deleteKegiatan(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kegiatan berhasil dihapus',
    data,
  });
});

module.exports = {
  list,
  getStats,
  getKalender,
  getById,
  create,
  update,
  addDokumentasi,
  updateLaporan,
  remove,
};
