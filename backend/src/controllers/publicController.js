const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const publicService = require('../services/publicService');

const getLanding = asyncHandler(async (_req, res) => {
  const data = await publicService.getLandingData();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data landing publik berhasil diambil',
    data,
  });
});

const getPengumuman = asyncHandler(async (req, res) => {
  const { kategori = 'all', search = '' } = req.query;
  const data = await publicService.getPublicPengumuman({ kategori, search });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar pengumuman publik berhasil diambil',
    data,
  });
});

const getGaleri = asyncHandler(async (req, res) => {
  const { kegiatanId = 'all' } = req.query;
  const data = await publicService.getPublicGaleri({ kegiatanId });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar galeri publik berhasil diambil',
    data,
  });
});

module.exports = {
  getLanding,
  getPengumuman,
  getGaleri,
};
