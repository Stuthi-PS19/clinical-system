const express = require('express');
const router = express.Router();
const { getPendingLabOrders, submitLabResult, updateLabStatus, getAllLabOrders } = require('../controllers/labController');

router.get('/pending', getPendingLabOrders);
router.get('/all', getAllLabOrders);
router.put('/result/:id', submitLabResult);
router.put('/status/:id', updateLabStatus);

module.exports = router;