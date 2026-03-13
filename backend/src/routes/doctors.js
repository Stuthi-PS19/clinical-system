const express = require('express');
const router = express.Router();
const { getAllDoctors, getDoctorById, addDoctor, getDoctorConsultations } = require('../controllers/doctorController');

router.get('/', getAllDoctors);
router.post('/add', addDoctor);
router.get('/:id', getDoctorById);
router.get('/:id/consultations', getDoctorConsultations);

module.exports = router;