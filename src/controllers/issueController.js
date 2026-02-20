const IssueReport = require('../models/IssueReport');

// @desc    Report an issue
// @route   POST /api/issues
// @access  Public (Anonymous) or Private
const reportIssue = async (req, res) => {
    const { type, message, zone } = req.body;

    if (!type || !message || !zone) {
        return res.status(400).json({ message: 'Please provide type, message, and zone' });
    }

    const issue = await IssueReport.create({
        type,
        message,
        zone,
        status: 'Open',
    });

    res.status(201).json({ message: 'Issue reported successfully' });
};

// @desc    Get all issues (Owner)
// @route   GET /api/issues
// @access  Private (Owner)
const getIssues = async (req, res) => {
    const issues = await IssueReport.find({}).sort({ createdAt: -1 });
    res.json(issues);
};

module.exports = {
    reportIssue,
    getIssues,
};
