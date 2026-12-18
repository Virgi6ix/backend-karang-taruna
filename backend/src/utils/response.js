/**
 * Send a standardized success JSON response following API_SPECH.md envelope.
 * @param {import('express').Response} res
 * @param {object} [options]
 * @param {number} [options.statusCode=200]
 * @param {string} [options.message='Berhasil']
 * @param {unknown} [options.data=null]
 * @param {Record<string, unknown>|null} [options.meta=null]
 */
function sendSuccess(res, { statusCode = 200, message = 'Berhasil', data = null, meta = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}

/**
 * Send a standardized error JSON response following API_SPECH.md envelope.
 * @param {import('express').Response} res
 * @param {object} [options]
 * @param {number} [options.statusCode=500]
 * @param {string} [options.message='Terjadi kesalahan pada server']
 * @param {unknown} [options.data=null]
 * @param {Record<string, unknown>|null} [options.meta=null]
 */
function sendError(
  res,
  { statusCode = 500, message = 'Terjadi kesalahan pada server', data = null, meta = null } = {}
) {
  return res.status(statusCode).json({
    success: false,
    message,
    data,
    meta,
  });
}

module.exports = {
  sendSuccess,
  sendError,
};
