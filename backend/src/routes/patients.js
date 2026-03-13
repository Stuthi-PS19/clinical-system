const express = require('express');
const router = express.Router();
const { registerPatient, getAllPatients, getPatientRecord, searchPatient } = require('../controllers/patientController');

router.post('/register', registerPatient);
router.get('/', getAllPatients);
router.get('/search', searchPatient);
router.get('/:id/record', getPatientRecord);

module.exports = router;