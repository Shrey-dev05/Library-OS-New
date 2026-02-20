const Subscription = require('../models/Subscription');
const User = require('../models/User');

// @desc    Create a new subscription
// @route   POST /api/subscription
// @access  Private (Owner/Student)
const createSubscription = async (req, res) => {
    const { planType, amount, durationDays } = req.body;
    const studentId = req.user.id;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + durationDays);

    const subscription = await Subscription.create({
        studentId,
        planType,
        startDate,
        endDate,
        amount,
        isActive: true,
        status: 'Active',
    });

    res.status(201).json(subscription);
};

// @desc    Pause Membership (Freeze)
// @route   POST /api/subscription/pause
// @access  Private
const pauseSubscription = async (req, res) => {
    const studentId = req.user.id;
    const { days } = req.body; // Max 5 days

    const user = await User.findById(studentId);
    if (user.isFrozen) {
        return res.status(400).json({ message: 'Membership is already paused' });
    }

    if (days > 5) {
        return res.status(400).json({ message: 'Cannot pause for more than 5 days' });
    }

    // Find active subscription
    const subscription = await Subscription.findOne({ studentId, isActive: true });
    if (!subscription) {
        return res.status(404).json({ message: 'No active subscription found' });
    }

    // Extend end date
    const currentEndDate = new Date(subscription.endDate);
    currentEndDate.setDate(currentEndDate.getDate() + days);
    subscription.endDate = currentEndDate;
    subscription.status = 'Paused'; // Optionally mark as paused, or just extend

    // Mark user as frozen
    user.isFrozen = true;

    await subscription.save();
    await user.save();

    res.status(200).json({
        message: `Membership paused for ${days} days`,
        newEndDate: subscription.endDate
    });
};

module.exports = {
    createSubscription,
    pauseSubscription,
};
