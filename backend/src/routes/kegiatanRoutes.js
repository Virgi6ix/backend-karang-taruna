const express = require('express');
const kegiatanController = require('../controllers/kegiatanController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const {
  JENIS_KEGIATAN_VALUES,
  STATUS_KEGIATAN_VALUES,
  isNonEmptyString,
  isValidDateString,
  isValidTimeString,
} = require('../utils/validators');

const router = express.Router();

function validateKegiatanBody(req) {
  const errors = {};
  const body = req.body || {};

  if (!isNonEmptyString(body.nama) || body.nama.trim().length < 2) {
    errors.nama = 'Nama kegiatan minimal 2 karakter';
  }
  if (!JENIS_KEGIATAN_VALUES.includes(body.jenis)) {
    errors.jenis = `Jenis kegiatan harus salah satu dari: ${JENIS_KEGIATAN_VALUES.join(', ')}`;
  }
  if (!isValidDateString(body.tanggal)) {
    errors.tanggal = 'Tanggal kegiatan wajib diisi dengan format YYYY-MM-DD';
  }
  if (body.jamMulai !== undefined && !isValidTimeString(body.jamMulai)) {
    errors.jamMulai = 'Format jamMulai harus HH:MM';
  }
  if (body.jamSelesai !== undefined && !isValidTimeString(body.jamSelesai)) {
    errors.jamSelesai = 'Format jamSelesai harus HH:MM';
  }
  if (!isNonEmptyString(body.lokasi) || body.lokasi.trim().length < 2) {
    errors.lokasi = 'Lokasi kegiatan minimal 2 karakter';
  }
  if (body.status !== undefined && !STATUS_KEGIATAN_VALUES.includes(body.status)) {
    errors.status = `Status kegiatan harus salah satu dari: ${STATUS_KEGIATAN_VALUES.join(', ')}`;
  }
  if (
    body.pesertaIds !== undefined &&
    (!Array.isArray(body.pesertaIds) || body.pesertaIds.some((id) => !isNonEmptyString(id)))
  ) {
    errors.pesertaIds = 'pesertaIds harus berupa array ID anggota yang valid';
  }

  return errors;
}

function validateDokumentasiBody(req) {
  const errors = {};
  const body = req.body || {};

  if (!isNonEmptyString(body.warna)) {
    errors.warna = 'Warna atau preset gradasi dokumentasi wajib diisi';
  }
  if (!isNonEmptyString(body.caption)) {
    errors.caption = 'Caption dokumentasi wajib diisi';
  }

  return errors;
}

function validateLaporanBody(req) {
  const errors = {};
  const body = req.body || {};
  const fields = ['ringkasan', 'hasil', 'kendala', 'laporanRingkasan', 'laporanHasil', 'laporanKendala'];

  for (const field of fields) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== 'string') {
      errors[field] = `Field ${field} harus berupa teks`;
    }
  }

  return errors;
}

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'anggota'), kegiatanController.list);
router.get('/stats', roleMiddleware('admin', 'anggota'), kegiatanController.getStats);
router.get('/kalender', roleMiddleware('admin', 'anggota'), kegiatanController.getKalender);
router.get('/:id', roleMiddleware('admin', 'anggota'), kegiatanController.getById);

router.post(
  '/',
  roleMiddleware('admin'),
  validateMiddleware(validateKegiatanBody),
  kegiatanController.create
);
router.put(
  '/:id',
  roleMiddleware('admin'),
  validateMiddleware(validateKegiatanBody),
  kegiatanController.update
);
router.post(
  '/:id/dokumentasi',
  roleMiddleware('admin'),
  validateMiddleware(validateDokumentasiBody),
  kegiatanController.addDokumentasi
);
router.put(
  '/:id/laporan',
  roleMiddleware('admin'),
  validateMiddleware(validateLaporanBody),
  kegiatanController.updateLaporan
);
router.delete('/:id', roleMiddleware('admin'), kegiatanController.remove);

module.exports = router;
