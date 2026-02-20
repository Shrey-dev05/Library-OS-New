const cron = require('node-cron');
const Subscription = require('../models/Subscription');
const Attendance = require('../models/Attendance');

const setupCronJobs = () => {
    // Run daily at 10:00 AM
    cron.schedule('0 10 * * *', async () => {
        console.log('Running daily maintenance check at 10:00 AM');

        // Expiry Check
        const fourDaysFromNow = new Date();
        fourDaysFromNow.setDate(fourDaysFromNow.getDate() + 4);
        const expiringSubs = await Subscription.find({ endDate: { $lte: fourDaysFromNow }, isActive: true });

        expiringSubs.forEach(sub => {
            console.log(`WhatsApp sent to User ${sub.studentId}: Renew soon!`);
        });

        // Wifi Sync (Mock)
        const expiredSubs = await Subscription.find({ endDate: { $lt: new Date() }, isActive: true });
        expiredSubs.forEach(async sub => {
            sub.isActive = false;
            sub.status = 'Expired';
            await sub.save();
            console.log(`Removing User ${sub.studentId} from Mikrotik Router`);
        });
    });

    // Mock Electricity Saver - Check every hour
    cron.schedule('0 * * * *', async () => {
        // Mock check for attendance
        // In reality, we'd check active attendance records
        console.log("Smart Switch: Checking active users for Zone A...");
        // If 0 active users, turn off lights (Mock)
    });
};

module.exports = setupCronJobs;
