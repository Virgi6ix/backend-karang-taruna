const express = require('express');
const laporanController = require('../controllers/laporanController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authMiddleware, roleMiddleware('admin'));

router.get('/resume', laporanController.getResume);
router.get('/:type', laporanController.getByType);

module.exports = router;
