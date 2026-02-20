const mongoose = require('mongoose');

const subscriptionSchema = mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    planType: { type: String, enum: ['Monthly', 'Quarterly', 'DayPass', 'Locker'], required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    amount: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    status: { type: String, enum: ['Active', 'Expired', 'Paused'], default: 'Active' },
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
