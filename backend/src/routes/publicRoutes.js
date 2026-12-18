const express = require('express');
const publicController = require('../controllers/publicController');

const router = express.Router();

router.get('/landing', publicController.getLanding);
router.get('/pengumuman', publicController.getPengumuman);
router.get('/galeri', publicController.getGaleri);

module.exports = router;
