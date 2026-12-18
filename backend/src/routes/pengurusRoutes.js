const express = require('express');
const pengurusController = require('../controllers/pengurusController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const validateMiddleware = require('../middleware/validateMiddleware');

const router = express.Router();

function validateUpdatePengurus(req) {
  const errors = {};
  const { anggotaId } = req.body || {};

  if (
    anggotaId !== null &&
    anggotaId !== undefined &&
    (typeof anggotaId !== 'string' || anggotaId.trim().length > 16)
  ) {
    errors.anggotaId = 'anggotaId harus berupa string ID anggota yang valid atau null';
  }

  return errors;
}

router.use(authMiddleware);

router.get('/', roleMiddleware('admin', 'anggota'), pengurusController.listPengurus);
router.put(
  '/:id',
  roleMiddleware('admin'),
  validateMiddleware(validateUpdatePengurus),
  pengurusController.updatePengurus
);

module.exports = router;
