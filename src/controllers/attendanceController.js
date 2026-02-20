const Attendance = require('../models/Attendance');
const User = require('../models/User');

// @desc    Punch In
// @route   POST /api/attendance/punch-in
// @access  Private (Student)
const punchIn = async (req, res) => {
    try {
        console.log('Punch In Request for User:', req.user.id);
        const studentId = req.user.id;

        // Check if already punched in (optional: prevent double punch-in)
        const openSession = await Attendance.findOne({ studentId, outTime: null });
        if (openSession) {
            return res.status(400).json({ message: 'Already punched in' });
        }

        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const attendance = await Attendance.create({
            studentId,
            date: startOfDay,
            inTime: now
        });

        res.status(201).json(attendance);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Punch Out
// @route   POST /api/attendance/punch-out
// @access  Private (Student)
const punchOut = async (req, res) => {
    try {
        console.log('Punch Out Request for User:', req.user.id);
        const studentId = req.user.id;
        const now = new Date();

        const attendance = await Attendance.findOne({ studentId, outTime: null });

        if (!attendance) {
            return res.status(400).json({ message: 'No active session found' });
        }

        attendance.outTime = now;
        // Calculate duration in minutes
        const diffMs = now - attendance.inTime;
        const diffMins = Math.round(diffMs / 60000);

        attendance.durationMinutes = diffMins;
        await attendance.save();

        res.json(attendance);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get Weekly Analysis
// @route   GET /api/attendance/analysis
// @access  Private (Student)
const getWeeklyAnalysis = async (req, res) => {
    try {
        const studentId = req.user.id;
        const today = new Date();
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(today.getDate() - 6);
        sevenDaysAgo.setHours(0, 0, 0, 0);

        const records = await Attendance.find({
            studentId,
            date: { $gte: sevenDaysAgo }
        });

        // Initialize last 7 days map
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const analysisMap = {};

        // Create entries for last 7 days
        for (let i = 0; i < 7; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dayName = days[d.getDay()];
            // Use date string as key for uniqueness if needed, but for chart we want day name
            // If multiple days have same name (e.g. today is Mon, 7 days ago was Mon), logical issue? 
            // 7 days includes today. 
            // array: [Today, Yesterday, ...]

            // Let's structure for the chart: { name: 'Mon', hours: 0 }
            // But we actually need them in chronological order
        }

        // Better approach: 
        // 1. Generate array of last 7 dates in chronological order
        // 2. Aggregate hours for each date

        const chartData = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            d.setHours(0, 0, 0, 0);

            const dayName = days[d.getDay()];

            // Filter records for this day
            // Note: record.date is normalized to midnight in punchIn, but let's be safe
            // record.inTime is precise. 
            // We stored 'date' in punchIn as startOfDay. So strict equality check on record.date usually works 
            // if we are consistent.

            const dayTotalMinutes = records
                .filter(r => {
                    const rDate = new Date(r.date);
                    return rDate.getTime() === d.getTime();
                })
                .reduce((acc, r) => acc + (r.durationMinutes || 0), 0);

            // Check if there's an active session for "Today" and add elapsed time dynamically?
            // "it should add the time spend in multiple session" - done by reduce
            // "when the student puch out the time should get updated" - implied
            // Active session duration is usually not stored in DB until punch out.
            // If we want to show meaningful "current" hours for today including active session:
            // We can find if there is an open session for this day and add (now - inTime)

            let activeMinutes = 0;
            if (i === 0) { // Today
                const activeSession = await Attendance.findOne({ studentId, outTime: null });
                if (activeSession) {
                    const diffMs = new Date() - activeSession.inTime;
                    activeMinutes = Math.round(diffMs / 60000);
                }
            }

            const totalHours = Number(((dayTotalMinutes + activeMinutes) / 60).toFixed(1));

            chartData.push({
                name: dayName,
                hours: totalHours
            });
        }

        // Also return current status
        const currentSession = await Attendance.findOne({ studentId, outTime: null });

        res.json({
            analysis: chartData,
            isPunchedIn: !!currentSession,
            currentSessionStartTime: currentSession ? currentSession.inTime : null
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    punchIn,
    punchOut,
    getWeeklyAnalysis
};
