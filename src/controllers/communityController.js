const User = require('../models/User');

// @desc    Matchmaker - Find students with same exam target
// @route   GET /api/community/match
// @access  Private
const matchStudyBuddy = async (req, res) => {
    const user = await User.findById(req.user.id);
    const target = user.examTarget;

    if (!target) {
        return res.status(400).json({ message: 'Please set an exam target first' });
    }

    const matches = await User.find({
        examTarget: target,
        _id: { $ne: user._id } // Exclude self
    }).select('name examTarget focusPoints');

    res.json({
        target,
        count: matches.length,
        matches
    });
};

module.exports = {
    matchStudyBuddy,
};
