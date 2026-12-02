const express = require('express');
const router = express.Router();
const petugasController = require('../controllers/petugas');
const { requireRole } = require('../middleware/middleware');

router.get('/dashboard', requireRole('petugas'), petugasController.getDashboard);
router.get('/pengajuan/:id', requireRole('petugas'), petugasController.getDetail);
router.post('/pengajuan/:id', requireRole('petugas'), petugasController.postTindakLanjut);
router.get('/export', requireRole('petugas'), petugasController.exportExcel);
router.get('/logs', requireRole('petugas'), petugasController.getLogs);

module.exports = router;