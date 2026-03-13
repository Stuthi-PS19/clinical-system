const express = require('express');
const router = express.Router();
const { getPendingPrescriptions, dispensePrescription, getAllPrescriptions } = require('../controllers/pharmacyController');

router.get('/pending', getPendingPrescriptions);
router.get('/all', getAllPrescriptions);
router.put('/dispense/:id', dispensePrescription);

module.exports = router;