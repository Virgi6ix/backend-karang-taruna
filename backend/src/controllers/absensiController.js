const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const absensiService = require('../services/absensiService');

const listKegiatan = asyncHandler(async (_req, res) => {
  const data = await absensiService.listKegiatanRecap();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Rekap presensi per kegiatan berhasil diambil',
    data,
  });
});

const getByKegiatanId = asyncHandler(async (req, res) => {
  const data = await absensiService.getKegiatanAbsensi(req.params.kegiatanId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail presensi kegiatan berhasil diambil',
    data,
  });
});

const saveBulk = asyncHandler(async (req, res) => {
  const data = await absensiService.saveBulkAbsensi(req.params.kegiatanId, req.body.records);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Presensi kegiatan berhasil disimpan',
    data,
  });
});

const getRekapAnggota = asyncHandler(async (_req, res) => {
  const data = await absensiService.getRekapAnggota();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Rekap keaktifan presensi anggota berhasil diambil',
    data,
  });
});

module.exports = {
  listKegiatan,
  getByKegiatanId,
  saveBulk,
  getRekapAnggota,
};
