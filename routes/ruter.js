const express = require('express');
const router = express.Router();
const authController = require('../controllers/login');
const uploadPendukung = require('../middleware/uploadpendukung');

router.get('/login', authController.getLogin);
router.post('/login', authController.postLogin);
router.post('/logout', authController.logout);
router.get('/register', authController.getRegister);
router.post('/register', authController.postRegister);


module.exports = router;