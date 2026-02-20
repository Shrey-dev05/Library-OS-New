const mongoose = require('mongoose');

const seatSchema = mongoose.Schema({
    identifier: { type: String, required: true, unique: true },
    type: { type: String, enum: ['Seat', 'Locker'], required: true },
    isReserved: { type: Boolean, default: false },
    reservedFor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

module.exports = mongoose.model('Seat', seatSchema);
