const { sendError } = require('../utils/response');

/**
 * Middleware for unmatched routes returning standard 404 JSON envelope.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
function notFound(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
}

module.exports = notFound;
