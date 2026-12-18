const express = require('express');
const absensiController = require('../controllers/absensiController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const { STATUS_HADIR_VALUES, isNonEmptyString } = require('../utils/validators');

const router = express.Router();

function validateBulkAbsensi(req) {
  const errors = {};
  const { records } = req.body || {};

  if (!Array.isArray(records) || records.length === 0) {
    errors.records = 'records wajib berupa array presensi yang tidak kosong';
    return errors;
  }

  for (let i = 0; i < records.length; i += 1) {
    const item = records[i];
    if (!item || !isNonEmptyString(item.anggotaId)) {
      errors[`records[${i}].anggotaId`] = 'anggotaId wajib diisi';
    }
    if (!item || !STATUS_HADIR_VALUES.includes(item.status)) {
      errors[`records[${i}].status`] = `status harus salah satu dari: ${STATUS_HADIR_VALUES.join(', ')}`;
    }
  }

  return errors;
}

router.use(authMiddleware, roleMiddleware('admin'));

router.get('/kegiatan', absensiController.listKegiatan);
router.get('/kegiatan/:kegiatanId', absensiController.getByKegiatanId);
router.put(
  '/kegiatan/:kegiatanId/bulk',
  validateMiddleware(validateBulkAbsensi),
  absensiController.saveBulk
);
router.get('/rekap-anggota', absensiController.getRekapAnggota);

module.exports = router;
