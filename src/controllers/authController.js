const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Seat = require('../models/Seat');
const Subscription = require('../models/Subscription');
const Invoice = require('../models/Invoice');

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, phone, password, role, examTarget } = req.body;

    if (!name || !phone || !password) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    // Check if user exists
    const userExists = await User.findOne({ phone });

    if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
        name,
        phone,
        password: hashedPassword,
        role: role || 'student',
        examTarget,
    });

    if (user) {
        res.status(201).json({
            _id: user.id,
            name: user.name,
            phone: user.phone,
            role: user.role,
            token: generateToken(user._id),
        });
    } else {
        res.status(400).json({ message: 'Invalid user data' });
    }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { phone, password, name } = req.body;

    let user;
    if (phone) {
        user = await User.findOne({ phone });
    } else if (name) {
        // Find users by name (potential duplicates, verify password match)
        const potentialUsers = await User.find({ name });
        for (let u of potentialUsers) {
            if (await bcrypt.compare(password, u.password)) {
                user = u;
                break;
            }
        }
    }

    if (user && (await bcrypt.compare(password, user.password))) {
        res.json({
            _id: user.id,
            name: user.name,
            phone: user.phone,
            role: user.role,
            token: generateToken(user._id),
        });
    } else {
        res.status(400).json({ message: 'Invalid credentials' });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
    const user = await User.findById(req.user.id);

    res.status(200).json({
        id: user._id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        focusPoints: user.focusPoints,
        walletBalance: user.walletBalance,
        examTarget: user.examTarget,
        permanentSeat: user.permanentSeat,
        currentSeat: user.currentSeat,
    });
};

// @desc    Get all users (for Owner)
// @route   GET /api/auth/users
// @access  Private (Owner)
const getUsers = async (req, res) => {
    try {
        const users = await User.find({ role: 'student' }).select('-password').lean();

        // Enhance users with subscription data
        const enhancedUsers = await Promise.all(users.map(async (user) => {
            // Find the latest active or most recent subscription
            const subscription = await Subscription.findOne({ studentId: user._id })
                .sort({ endDate: -1 });

            return {
                ...user,
                registrationDate: user.createdAt,
                renewalDate: subscription ? subscription.endDate : null,
                subscriptionStatus: subscription ? subscription.status : 'Inactive'
            };
        }));

        res.json(enhancedUsers);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Add a new student (Owner only)
// @route   POST /api/auth/users
// @access  Private (Owner)
const addStudent = async (req, res) => {
    const { name, phone, planType } = req.body;

    if (!name || !phone || !planType) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    // Check if user exists
    const userExists = await User.findOne({ phone });

    if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password (default to phone number)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(phone, salt);

    // Create user
    try {
        const user = await User.create({
            name,
            phone,
            password: hashedPassword,
            role: 'student',
            planType
        });

        if (user) {
            res.status(201).json({
                _id: user.id,
                name: user.name,
                phone: user.phone,
                role: user.role,
                planType: user.planType,
                registrationDate: user.createdAt
            });
        }
    } catch (error) {
        res.status(400).json({ message: 'Invalid user data', error: error.message });
    }
};

// @desc    Delete a student (Owner only)
// @route   DELETE /api/auth/users/:id
// @access  Private (Owner)
const deleteStudent = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'owner') {
            return res.status(400).json({ message: 'Cannot delete owner' });
        }

        // Unmap any seats associated with this user
        await Seat.updateMany(
            { $or: [{ reservedFor: user._id }, { assignedTo: user._id }] },
            { $set: { isReserved: false, reservedFor: null, assignedTo: null } }
        );

        // Delete subscriptions
        await Subscription.deleteMany({ studentId: user._id });

        await user.deleteOne();
        res.json({ message: 'User removed and seats unmapped' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Renew student subscription (Manual/Cash)
// @route   POST /api/auth/users/:id/renew
// @access  Private (Owner)
const renewSubscription = async (req, res) => {
    try {
        const { durationMonths, amount, paymentMethod } = req.body;
        const studentId = req.params.id;

        const user = await User.findById(studentId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // --- Date Calculation Logic ---
        // Goal: Anchor endDate to the day of registration (user.createdAt)
        const registrationDate = new Date(user.createdAt);
        const anchorDay = registrationDate.getDate(); // e.g., 15

        let startDate = new Date(); // Default to now

        // Check for existing active subscription
        const lastSubscription = await Subscription.findOne({ studentId })
            .sort({ endDate: -1 });

        if (lastSubscription && lastSubscription.endDate > new Date()) {
            // Extension: Start from last end date
            startDate = new Date(lastSubscription.endDate);
        } else {
            // New/Expired: Start now
            startDate = new Date();
        }

        // Calculate End Date
        // 1. Add duration months to start date
        let endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + (durationMonths || 1));

        // 2. FORCE the day to match registration day (Anchor Day)
        const targetYear = endDate.getFullYear();
        const targetMonth = endDate.getMonth();

        endDate = new Date(targetYear, targetMonth, anchorDay);

        // Handle edge case: If anchor day doesn't exist in target month (e.g. 31st Feb),
        // JS automatically pushes to Mar 1/2/3.
        // If we want it to stay in targetMonth (last day), we check:
        if (endDate.getMonth() !== targetMonth) {
            // We overflowed. Go back to last day of previous month.
            endDate = new Date(targetYear, targetMonth + 1, 0);
        }

        // Create Subscription
        const subscription = await Subscription.create({
            studentId,
            planType: 'Monthly', // Defaulting for manual renewals
            startDate,
            endDate,
            amount: amount || 0,
            status: 'Active',
            isActive: true
        });

        // --- Invoice Generation ---
        const invoice = await Invoice.create({
            studentId,
            amount: amount || 0,
            paymentMethod: paymentMethod || 'Cash',
            durationMonths: durationMonths || 1,
            startDate, // Billing period start
            endDate,   // Billing period end
            adminId: req.user._id
        });

        res.status(200).json({ subscription, invoice });

    } catch (error) {
        console.error('Error renewing subscription:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get Invoices for logged in student
// @route   GET /api/auth/invoices/my
// @access  Private
const getMyInvoices = async (req, res) => {
    try {
        const invoices = await Invoice.find({ studentId: req.user._id })
            .sort({ createdAt: -1 }); // Newest first
        res.json(invoices);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};


module.exports = {
    registerUser,
    loginUser,
    getMe,
    getUsers,
    addStudent,
    deleteStudent,
    renewSubscription,
    getMyInvoices
};
