const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const dashboardService = require('../services/dashboardService');

const getSummary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getSummary(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ringkasan dashboard berhasil diambil',
    data,
  });
});

const getCharts = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getCharts();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data grafik dashboard berhasil diambil',
    data,
  });
});

module.exports = {
  getSummary,
  getCharts,
};
