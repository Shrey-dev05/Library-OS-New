const mongoose = require('mongoose');

const configSchema = mongoose.Schema({
    key: { type: String, required: true, unique: true }, // e.g., 'wifi'
    value: { type: mongoose.Schema.Types.Mixed, required: true }, // Store object or string
}, { timestamps: true });

module.exports = mongoose.model('Config', configSchema);
