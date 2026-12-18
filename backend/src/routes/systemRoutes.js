const express = require('express');
const systemController = require('../controllers/systemController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authMiddleware, roleMiddleware('admin'));

router.post('/reset-demo', systemController.resetDemo);

module.exports = router;
