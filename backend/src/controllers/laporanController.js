const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const laporanService = require('../services/laporanService');

const getResume = asyncHandler(async (req, res) => {
  const data = await laporanService.getResume(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Resume kegiatan berhasil disusun',
    data,
  });
});

const getByType = asyncHandler(async (req, res) => {
  const { rows, meta } = await laporanService.getLaporanByType(req.params.type, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Data laporan ${req.params.type} berhasil diambil`,
    data: rows,
    meta,
  });
});

module.exports = {
  getResume,
  getByType,
};
