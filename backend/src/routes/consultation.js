const express = require('express');
const router = express.Router();
const { processConsult, getAllConsultations } = require('../controllers/consultationController');

router.post('/process', processConsult);
router.get('/', getAllConsultations);

module.exports = router;