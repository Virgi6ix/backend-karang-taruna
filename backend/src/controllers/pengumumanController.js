const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const pengumumanService = require('../services/pengumumanService');

const list = asyncHandler(async (req, res) => {
  const { kategori = 'all', search = '' } = req.query;
  const data = await pengumumanService.listPengumuman({ kategori, search });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar pengumuman berhasil diambil',
    data,
  });
});

const create = asyncHandler(async (req, res) => {
  const data = await pengumumanService.createPengumuman(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pengumuman berhasil dipublikasikan',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await pengumumanService.updatePengumuman(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pengumuman berhasil diperbarui',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await pengumumanService.deletePengumuman(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pengumuman berhasil dihapus',
    data,
  });
});

module.exports = {
  list,
  create,
  update,
  remove,
};
