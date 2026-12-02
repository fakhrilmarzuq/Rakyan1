const express = require('express');
const router = express.Router();
const siswaController = require('../controllers/siswa');
const { requireRole } = require('../middleware/middleware');
const uploadPendukung = require('../middleware/uploadpendukung');

router.get('/dashboard', requireRole('siswa'), siswaController.getDashboard);

router.post(
    '/pengajuan',
    requireRole('siswa'),
    uploadPendukung.single('lampiran'),
    siswaController.postPengajuan
);

module.exports = router;