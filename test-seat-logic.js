const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/User');
const Seat = require('./src/models/Seat');

dotenv.config();

const testSeatLogic = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        // 1. Create Test User
        const user = await User.create({
            name: 'Test Seat User',
            phone: '5555555555',
            password: 'password',
            role: 'student'
        });
        console.log('Test User Created:', user._id);

        // 2. Reserve Seat
        let seat = await Seat.create({
            identifier: 'TEST1',
            type: 'Seat',
            isReserved: true,
            assignedTo: user._id
        });
        console.log('Seat Reserved for User using assignedTo');

        // 3. Simulate Delete Logic (Copy from authController)
        console.log('Simulating User Deletion & Unmap...');
        await Seat.updateMany(
            { $or: [{ reservedFor: user._id }, { assignedTo: user._id }] },
            { $set: { isReserved: false, reservedFor: null, assignedTo: null } }
        );
        await user.deleteOne();

        // 4. Verify Seat is Free
        const updatedSeat = await Seat.findOne({ identifier: 'TEST1' });
        if (!updatedSeat.isReserved && !updatedSeat.assignedTo) {
            console.log('SUCCESS: Seat automatically unmapped after delete.');
        } else {
            console.error('FAILURE: Seat NOT unmapped.');
            console.log(updatedSeat);
        }

        // Cleanup
        await Seat.deleteOne({ identifier: 'TEST1' });
        console.log('Cleanup Complete');
        process.exit();

    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

testSeatLogic();
