const Seat = require('../models/Seat');
const User = require('../models/User');

// @desc    Get all seats
// @route   GET /api/seats
// @access  Public
const getSeats = async (req, res) => {
    const seats = await Seat.find({});
    res.json(seats);
};

// @desc    Assign/Reserve a seat
// @route   POST /api/seats/assign
// @access  Private (Owner/Student)
const assignSeat = async (req, res) => {
    const { seatId, identifier } = req.body;
    const studentId = req.user.id;

    // Check if seat exists
    let seat;
    if (seatId) {
        seat = await Seat.findById(seatId);
    } else if (identifier) {
        seat = await Seat.findOne({ identifier });
    }

    if (!seat) {
        return res.status(404).json({ message: 'Seat not found' });
    }

    // Check for reservation mismatch
    if (seat.reservedFor && seat.reservedFor.toString() !== studentId) {
        return res.status(400).json({ message: 'Seat is permanently reserved for another student' });
    }

    if (seat.isReserved) {
        return res.status(400).json({ message: 'Seat already currently occupied' });
    }

    seat.isReserved = true;
    seat.assignedTo = studentId;
    await seat.save();

    // Update user's current seat
    await User.findByIdAndUpdate(studentId, { currentSeat: seat.identifier });

    res.json({ message: 'Seat assigned', seat });
};

// @desc    Map a permanent seat to a student
// @route   POST /api/seats/map
// @access  Private (Owner)
const mapSeat = async (req, res) => {
    const { userId, seatIdentifier } = req.body;

    const user = await User.findById(userId);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    const seat = await Seat.findOne({ identifier: seatIdentifier });
    if (!seat) {
        return res.status(404).json({ message: 'Seat not found' });
    }

    // Clear previous mapping if exists
    if (user.permanentSeat) {
        const prevSeat = await Seat.findOne({ identifier: user.permanentSeat });
        if (prevSeat) {
            prevSeat.reservedFor = null;
            await prevSeat.save();
        }
    }

    // Clear previous seat reservation if exists
    if (seat.reservedFor) {
        const prevUser = await User.findById(seat.reservedFor);
        if (prevUser) {
            prevUser.permanentSeat = null;
            await prevUser.save();
        }
    }

    // Create new mapping
    user.permanentSeat = seatIdentifier;
    seat.reservedFor = user._id;

    await user.save();
    await seat.save();

    res.json({ message: 'Seat mapped successfully', user, seat });
};

// @desc    Initialize Seats (One-time setup for Owner)
// @route   POST /api/seats/init
// @access  Private (Owner)
const initSeats = async (req, res) => {
    const { count, prefix } = req.body; // e.g., 50, "A"
    const seats = [];

    for (let i = 1; i <= count; i++) {
        seats.push({
            identifier: `${prefix}${i}`,
            type: 'Seat',
            isReserved: false
        });
    }

    await Seat.insertMany(seats);
    res.json({ message: `${count} seats created` });
};

// @desc    Vacate a seat (Owner only)
// @route   POST /api/seats/vacate
// @access  Private (Owner)
const vacateSeat = async (req, res) => {
    const { seatIdentifier } = req.body;

    const seat = await Seat.findOne({ identifier: seatIdentifier });
    if (!seat) {
        return res.status(404).json({ message: 'Seat not found' });
    }

    // If seat was assigned/reserved, clear user's record
    if (seat.reservedFor || seat.assignedTo) {
        const userId = seat.reservedFor || seat.assignedTo;
        await User.findByIdAndUpdate(userId, {
            permanentSeat: null,
            currentSeat: null
        });
    }

    // Clear seat
    seat.isReserved = false;
    seat.assignedTo = null;
    seat.reservedFor = null;
    await seat.save();

    res.json({ message: 'Seat vacated successfully', seat });
};

module.exports = {
    getSeats,
    assignSeat,
    initSeats,
    mapSeat,
    vacateSeat
};
