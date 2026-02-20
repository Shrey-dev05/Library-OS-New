const express = require('express');
const router = express.Router();
const { matchStudyBuddy } = require('../controllers/communityController');
const { protect } = require('../middleware/authMiddleware');

router.get('/match', protect, matchStudyBuddy);

module.exports = router;
