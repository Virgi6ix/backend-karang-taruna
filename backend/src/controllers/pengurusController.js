const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const pengurusService = require('../services/pengurusService');

const listPeriode = asyncHandler(async (_req, res) => {
  const data = await pengurusService.listPeriode();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar periode kepengurusan berhasil diambil',
    data,
  });
});

const listPengurus = asyncHandler(async (req, res) => {
  const { periodeId } = req.query;
  const { periode, items } = await pengurusService.listPengurus(periodeId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Struktur pengurus berhasil diambil',
    data: items,
    meta: { periode },
  });
});

const updatePengurus = asyncHandler(async (req, res) => {
  const data = await pengurusService.updatePengurus(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data pengurus berhasil diperbarui',
    data,
  });
});

module.exports = {
  listPeriode,
  listPengurus,
  updatePengurus,
};
