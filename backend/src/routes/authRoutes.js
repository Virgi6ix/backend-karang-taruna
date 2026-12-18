const express = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const {
  DUSUN_VALUES,
  JK_VALUES,
  PENDIDIKAN_VALUES,
  isNonEmptyString,
  isValidEmail,
  isValidNik,
  isValidHp,
  isValidDateString,
} = require('../utils/validators');

const router = express.Router();

function validateLogin(req) {
  const errors = {};
  const { email, password } = req.body || {};

  if (!isValidEmail(email)) {
    errors.email = 'Format email tidak valid';
  }
  if (!isNonEmptyString(password)) {
    errors.password = 'Kata sandi wajib diisi';
  }

  return errors;
}

function validateRegister(req) {
  const errors = {};
  const body = req.body || {};

  if (!isNonEmptyString(body.nama) || body.nama.trim().length < 2) {
    errors.nama = 'Nama lengkap minimal 2 karakter';
  }
  if (!isValidNik(body.nik)) {
    errors.nik = 'NIK harus terdiri dari 16 digit angka';
  }
  if (!isValidEmail(body.email)) {
    errors.email = 'Format email tidak valid';
  }
  if (!isValidHp(body.hp)) {
    errors.hp = 'Format nomor HP tidak valid (contoh: 081234567890)';
  }
  if (!DUSUN_VALUES.includes(body.dusun)) {
    errors.dusun = `Dusun harus salah satu dari: ${DUSUN_VALUES.join(', ')}`;
  }
  if (typeof body.password !== 'string' || body.password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter';
  }
  if (body.jk !== undefined && !JK_VALUES.includes(body.jk)) {
    errors.jk = 'Jenis kelamin harus L atau P';
  }
  if (body.tglLahir !== undefined && !isValidDateString(body.tglLahir)) {
    errors.tglLahir = 'Format tanggal lahir harus YYYY-MM-DD';
  }
  if (body.pendidikan !== undefined && !PENDIDIKAN_VALUES.includes(body.pendidikan)) {
    errors.pendidikan = `Pendidikan harus salah satu dari: ${PENDIDIKAN_VALUES.join(', ')}`;
  }

  return errors;
}

function validateChangePassword(req) {
  const errors = {};
  const { oldPassword, newPassword } = req.body || {};

  if (!isNonEmptyString(oldPassword)) {
    errors.oldPassword = 'Kata sandi lama wajib diisi';
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    errors.newPassword = 'Kata sandi baru minimal 6 karakter';
  }

  return errors;
}

function validateForgotPassword(req) {
  const errors = {};
  const { email } = req.body || {};

  if (!isValidEmail(email)) {
    errors.email = 'Format email tidak valid';
  }

  return errors;
}

router.post('/login', validateMiddleware(validateLogin), authController.login);
router.post('/register', validateMiddleware(validateRegister), authController.register);
router.get('/me', authMiddleware, roleMiddleware('admin', 'anggota'), authController.me);
router.put(
  '/change-password',
  authMiddleware,
  roleMiddleware('admin', 'anggota'),
  validateMiddleware(validateChangePassword),
  authController.changePassword
);
router.post(
  '/forgot-password',
  validateMiddleware(validateForgotPassword),
  authController.forgotPassword
);

module.exports = router;
