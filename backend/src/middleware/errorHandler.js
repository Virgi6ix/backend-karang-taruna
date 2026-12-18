const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendError } = require('../utils/response');

const DB_CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_CON_COUNT_ERROR',
]);

/**
 * Centralized Express error handler.
 * @param {Error & { statusCode?: number, status?: number, type?: string, code?: string, details?: unknown }} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, req, res, _next) {
  let statusCode = 500;
  let message = 'Terjadi kesalahan internal pada server';
  let data = null;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    data = err.details || null;
  } else if (
    (err instanceof SyntaxError && err.status === 400 && 'body' in err) ||
    err.type === 'entity.parse.failed'
  ) {
    statusCode = 400;
    message = 'Format JSON pada request body tidak valid';
  } else if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'Data sudah terdaftar dan melanggar aturan keunikan';
  } else if (DB_CONNECTION_ERROR_CODES.has(err.code)) {
    statusCode = 500;
    message = 'Koneksi database gagal atau layanan MySQL belum tersedia';
  } else if (!env.isProduction && err.message) {
    message = err.message;
  }

  if (!env.isProduction) {
    console.error(`[Error] ${req.method} ${req.originalUrl} -> ${statusCode}:`, err);
  } else if (statusCode >= 500) {
    console.error(`[Error] ${req.method} ${req.originalUrl} -> ${statusCode}:`, err.message);
  }

  return sendError(res, {
    statusCode,
    message,
    data,
    meta: null,
  });
}

module.exports = errorHandler;
