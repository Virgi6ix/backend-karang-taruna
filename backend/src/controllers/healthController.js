const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const healthService = require('../services/healthService');

const getHealth = asyncHandler(async (_req, res) => {
  const data = await healthService.getHealthStatus();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Server SIP Karang Taruna dan koneksi MySQL sehat',
    data,
  });
});

module.exports = {
  getHealth,
};
