const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const anggotaService = require('../services/anggotaService');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await anggotaService.listAnggota(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar anggota berhasil diambil',
    data: items,
    meta,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await anggotaService.getAnggotaById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail anggota berhasil diambil',
    data,
  });
});

const create = asyncHandler(async (req, res) => {
  const data = await anggotaService.createAnggota(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Anggota baru berhasil ditambahkan',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await anggotaService.updateAnggota(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data anggota berhasil diperbarui',
    data,
  });
});

const verify = asyncHandler(async (req, res) => {
  const data = await anggotaService.verifyAnggota(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Anggota berhasil diverifikasi dan diaktifkan',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await anggotaService.deleteAnggota(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Anggota berhasil dihapus',
    data,
  });
});

module.exports = {
  list,
  getById,
  create,
  update,
  verify,
  remove,
};
