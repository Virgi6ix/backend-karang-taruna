const express = require('express');
const galeriController = require('../controllers/galeriController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');
const { isNonEmptyString } = require('../utils/validators');

const router = express.Router();

function validateCreateGaleri(req) {
  const errors = {};
  const body = req.body || {};

  if (!isNonEmptyString(body.caption)) {
    errors.caption = 'Caption galeri wajib diisi';
  }
  if (!isNonEmptyString(body.warna)) {
    errors.warna = 'Warna atau preset gradasi galeri wajib diisi';
  }
  if (
    body.kegiatanId !== undefined &&
    body.kegiatanId !== null &&
    typeof body.kegiatanId !== 'string'
  ) {
    errors.kegiatanId = 'kegiatanId harus berupa string ID kegiatan atau null';
  }

  return errors;
}

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'anggota'), galeriController.list);
router.post(
  '/',
  roleMiddleware('admin'),
  validateMiddleware(validateCreateGaleri),
  galeriController.create
);
router.delete('/:id', roleMiddleware('admin'), galeriController.remove);

module.exports = router;
