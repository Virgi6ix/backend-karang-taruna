const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const userRepository = require('../repositories/userRepository');

/**
 * Verify JWT Bearer token and attach authenticated user payload to req.user.
 */
const authMiddleware = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Token autentikasi tidak ditemukan atau format tidak valid', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Token autentikasi tidak boleh kosong', 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch (error) {
    throw new AppError('Token autentikasi tidak valid atau sudah kedaluwarsa', 401);
  }

  const user = await userRepository.findById(decoded.id);
  if (!user || !user.isActive) {
    throw new AppError('Akun pengguna tidak ditemukan atau sudah tidak aktif', 401);
  }

  req.user = {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    anggotaId: user.anggotaId,
    dusun: user.dusun,
  };

  return next();
});

module.exports = authMiddleware;
