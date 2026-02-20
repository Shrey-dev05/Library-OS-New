const mongoose = require('mongoose');

const attendanceSchema = mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true }, // Normalized to midnight
    inTime: { type: Date, required: true },
    outTime: { type: Date },
    durationMinutes: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
