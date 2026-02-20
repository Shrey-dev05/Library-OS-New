const express = require('express');
const router = express.Router();
const { createSubscription, pauseSubscription } = require('../controllers/subscriptionController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createSubscription);
router.post('/pause', protect, pauseSubscription);

module.exports = router;
