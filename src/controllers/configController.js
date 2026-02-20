const Config = require('../models/Config');

// @desc    Get WiFi Config
// @route   GET /api/config/wifi
// @access  Private (Owner/Student)
const getWifiConfig = async (req, res) => {
    let config = await Config.findOne({ key: 'wifi' });

    if (!config) {
        // Return default array if not set
        return res.json([{ ssid: 'Library_Guest', password: 'read_books_24' }]);
    }

    // Migration: If value is a single object, wrap it in an array
    if (!Array.isArray(config.value)) {
        return res.json([config.value]);
    }

    res.json(config.value);
};

// @desc    Update WiFi Config
// @route   PUT /api/config/wifi
// @access  Private (Owner)
const updateWifiConfig = async (req, res) => {
    console.log("updateWifiConfig body:", JSON.stringify(req.body, null, 2));
    const wifiList = req.body;

    if (!Array.isArray(wifiList)) {
        return res.status(400).json({ message: 'Input must be an array of WiFi networks' });
    }

    // Validate each item
    for (let wifi of wifiList) {
        if (!wifi.ssid || !wifi.password) {
            return res.status(400).json({ message: 'SSID and Password are required for all networks' });
        }
    }

    try {
        let config = await Config.findOne({ key: 'wifi' });

        if (config) {
            config.value = wifiList;
            await config.save();
        } else {
            config = await Config.create({
                key: 'wifi',
                value: wifiList
            });
        }

        res.json(config.value);
    } catch (error) {
        console.error("Error updating config:", error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get Pricing Plans
// @route   GET /api/config/pricing
// @access  Private (Owner/Student)
const getPricing = async (req, res) => {
    let config = await Config.findOne({ key: 'pricing_plans' });

    if (!config) {
        // Return default if not set
        return res.json({ 'Reserved': 0, 'Unreserved': 0, '6 Hours': 0 });
    }

    res.json(config.value);
};

// @desc    Update Pricing Plans
// @route   PUT /api/config/pricing
// @access  Private (Owner)
const updatePricing = async (req, res) => {
    const pricing = req.body; // e.g., { 'Reserved': 1000, ... }

    try {
        let config = await Config.findOne({ key: 'pricing_plans' });

        if (config) {
            config.value = pricing;
            await config.save();
        } else {
            config = await Config.create({
                key: 'pricing_plans',
                value: pricing
            });
        }

        res.json(config.value);
    } catch (error) {
        console.error("Error updating pricing:", error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

module.exports = {
    getWifiConfig,
    updateWifiConfig,
    getPricing,
    updatePricing
};
