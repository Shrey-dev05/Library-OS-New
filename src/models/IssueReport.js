const mongoose = require('mongoose');

const issueReportSchema = mongoose.Schema({
    type: { type: String, enum: ['Noise', 'Temperature', 'Wifi', 'Cleanliness'], required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['Open', 'Resolved'], default: 'Open' },
    zone: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('IssueReport', issueReportSchema);
