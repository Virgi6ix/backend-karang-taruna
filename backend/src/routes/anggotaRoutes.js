const express = require('express');
const anggotaController = require('../controllers/anggotaController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const {
  DUSUN_VALUES,
  JK_VALUES,
  PENDIDIKAN_VALUES,
  STATUS_ANGGOTA_VALUES,
  isNonEmptyString,
  isValidEmail,
  isValidNik,
  isValidHp,
  isValidDateString,
} = require('../utils/validators');

const router = express.Router();

function validateAnggotaBody(req) {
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
  if (!JK_VALUES.includes(body.jk)) {
    errors.jk = 'Jenis kelamin harus L atau P';
  }
  if (!isValidDateString(body.tglLahir)) {
    errors.tglLahir = 'Tanggal lahir wajib diisi dengan format YYYY-MM-DD';
  }
  if (!DUSUN_VALUES.includes(body.dusun)) {
    errors.dusun = `Dusun harus salah satu dari: ${DUSUN_VALUES.join(', ')}`;
  }
  if (body.pendidikan !== undefined && !PENDIDIKAN_VALUES.includes(body.pendidikan)) {
    errors.pendidikan = `Pendidikan harus salah satu dari: ${PENDIDIKAN_VALUES.join(', ')}`;
  }
  if (body.status !== undefined && !STATUS_ANGGOTA_VALUES.includes(body.status)) {
    errors.status = `Status anggota harus salah satu dari: ${STATUS_ANGGOTA_VALUES.join(', ')}`;
  }
  if (body.tglGabung !== undefined && body.tglGabung !== null && !isValidDateString(body.tglGabung)) {
    errors.tglGabung = 'Format tanggal gabung harus YYYY-MM-DD';
  }

  return errors;
}

router.use(authMiddleware, roleMiddleware('admin'));

router.get('/', anggotaController.list);
router.get('/:id', anggotaController.getById);
router.post('/', validateMiddleware(validateAnggotaBody), anggotaController.create);
router.put('/:id', validateMiddleware(validateAnggotaBody), anggotaController.update);
router.patch('/:id/verify', anggotaController.verify);
router.delete('/:id', anggotaController.remove);

module.exports = router;
