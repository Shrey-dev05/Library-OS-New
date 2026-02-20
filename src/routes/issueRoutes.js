const express = require('express');
const router = express.Router();
const { reportIssue, getIssues } = require('../controllers/issueController');
const { protect, owner } = require('../middleware/authMiddleware');

router.post('/', reportIssue); // Public/Anonymous
router.get('/', protect, owner, getIssues);

module.exports = router;
