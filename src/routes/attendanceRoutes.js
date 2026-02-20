const express = require('express');
const router = express.Router();
const { punchIn, punchOut, getWeeklyAnalysis } = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');

router.post('/punch-in', protect, punchIn);
router.post('/punch-out', protect, punchOut);
router.get('/analysis', protect, getWeeklyAnalysis);

module.exports = router;
