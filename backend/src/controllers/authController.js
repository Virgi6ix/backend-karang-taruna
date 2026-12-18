const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/authService');

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login berhasil',
    data,
  });
});

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pendaftaran berhasil. Akun Anda menunggu verifikasi admin.',
    data,
  });
});

const me = asyncHandler(async (req, res) => {
  const data = await authService.getProfile(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profil pengguna berhasil diambil',
    data,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kata sandi berhasil diperbarui',
    data: null,
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Jika email terdaftar, instruksi pemulihan kata sandi telah dikirim (simulasi).',
    data,
  });
});

module.exports = {
  login,
  register,
  me,
  changePassword,
  forgotPassword,
};
