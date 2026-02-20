const express = require('express');
const router = express.Router();
const { getWifiConfig, updateWifiConfig, getPricing, updatePricing } = require('../controllers/configController');
const { protect, owner } = require('../middleware/authMiddleware');

router.get('/wifi', protect, getWifiConfig);
router.put('/wifi', protect, owner, updateWifiConfig);
router.get('/pricing', protect, getPricing);
router.put('/pricing', protect, owner, updatePricing);

module.exports = router;
