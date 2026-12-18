const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const systemService = require('../services/systemService');

const resetDemo = asyncHandler(async (_req, res) => {
  const data = await systemService.resetDemo();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data demo berhasil dipulihkan ke kondisi awal',
    data,
  });
});

module.exports = {
  resetDemo,
};
