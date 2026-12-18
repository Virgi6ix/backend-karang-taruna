const express = require('express');
const pengumumanController = require('../controllers/pengumumanController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const { isNonEmptyString, isValidDateString } = require('../utils/validators');

const router = express.Router();

function validateCreatePengumuman(req) {
  const errors = {};
  const body = req.body || {};

  if (!isNonEmptyString(body.judul) || body.judul.trim().length < 3) {
    errors.judul = 'Judul pengumuman minimal 3 karakter';
  }
  if (!isNonEmptyString(body.isi) || body.isi.trim().length < 5) {
    errors.isi = 'Isi pengumuman minimal 5 karakter';
  }
  if (body.kategori !== undefined && !isNonEmptyString(body.kategori)) {
    errors.kategori = 'Kategori pengumuman tidak boleh kosong';
  }
  if (body.tanggal !== undefined && body.tanggal !== null && !isValidDateString(body.tanggal)) {
    errors.tanggal = 'Format tanggal harus YYYY-MM-DD';
  }
  if (body.pinned !== undefined && typeof body.pinned !== 'boolean') {
    errors.pinned = 'pinned harus berupa boolean';
  }
  if (body.publik !== undefined && typeof body.publik !== 'boolean') {
    errors.publik = 'publik harus berupa boolean';
  }

  return errors;
}

function validateUpdatePengumuman(req) {
  const errors = {};
  const body = req.body || {};

  if (body.judul !== undefined && (!isNonEmptyString(body.judul) || body.judul.trim().length < 3)) {
    errors.judul = 'Judul pengumuman minimal 3 karakter';
  }
  if (body.isi !== undefined && (!isNonEmptyString(body.isi) || body.isi.trim().length < 5)) {
    errors.isi = 'Isi pengumuman minimal 5 karakter';
  }
  if (body.kategori !== undefined && !isNonEmptyString(body.kategori)) {
    errors.kategori = 'Kategori pengumuman tidak boleh kosong';
  }
  if (body.tanggal !== undefined && !isValidDateString(body.tanggal)) {
    errors.tanggal = 'Format tanggal harus YYYY-MM-DD';
  }
  if (body.pinned !== undefined && typeof body.pinned !== 'boolean') {
    errors.pinned = 'pinned harus berupa boolean';
  }
  if (body.publik !== undefined && typeof body.publik !== 'boolean') {
    errors.publik = 'publik harus berupa boolean';
  }

  return errors;
}

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'anggota'), pengumumanController.list);
router.post(
  '/',
  roleMiddleware('admin'),
  validateMiddleware(validateCreatePengumuman),
  pengumumanController.create
);
router.put(
  '/:id',
  roleMiddleware('admin'),
  validateMiddleware(validateUpdatePengumuman),
  pengumumanController.update
);
router.delete('/:id', roleMiddleware('admin'), pengumumanController.remove);

module.exports = router;
