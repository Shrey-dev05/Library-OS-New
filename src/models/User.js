const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['student', 'owner'], default: 'student' },
    examTarget: { type: String },
    focusPoints: { type: Number, default: 0 },
    currentSeat: { type: String, default: null },
    permanentSeat: { type: String, default: null },
    isFrozen: { type: Boolean, default: false },
    walletBalance: { type: Number, default: 0 },
    planType: { type: String, enum: ['Reserved', 'Unreserved', '6 Hours'], default: 'Unreserved' },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
