const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const galeriService = require('../services/galeriService');

const list = asyncHandler(async (req, res) => {
  const { kegiatanId = 'all' } = req.query;
  const data = await galeriService.listGaleri({ kegiatanId });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar galeri berhasil diambil',
    data,
  });
});

const create = asyncHandler(async (req, res) => {
  const data = await galeriService.createGaleri(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Dokumentasi galeri berhasil ditambahkan',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await galeriService.deleteGaleri(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Item galeri berhasil dihapus',
    data,
  });
});

module.exports = {
  list,
  create,
  remove,
};
