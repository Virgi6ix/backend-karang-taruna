const express = require('express');
const healthRoutes = require('./healthRoutes');
const publicRoutes = require('./publicRoutes');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const anggotaRoutes = require('./anggotaRoutes');
const pengurusRoutes = require('./pengurusRoutes');
const kegiatanRoutes = require('./kegiatanRoutes');
const absensiRoutes = require('./absensiRoutes');
const pengumumanRoutes = require('./pengumumanRoutes');
const galeriRoutes = require('./galeriRoutes');
const laporanRoutes = require('./laporanRoutes');
const systemRoutes = require('./systemRoutes');
const pengurusController = require('../controllers/pengurusController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/public', publicRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/anggota', anggotaRoutes);
router.get('/periode', authMiddleware, roleMiddleware('admin', 'anggota'), pengurusController.listPeriode);
router.use('/pengurus', pengurusRoutes);
router.use('/kegiatan', kegiatanRoutes);
router.use('/absensi', absensiRoutes);
router.use('/pengumuman', pengumumanRoutes);
router.use('/galeri', galeriRoutes);
router.use('/laporan', laporanRoutes);
router.use('/system', systemRoutes);

module.exports = router;
