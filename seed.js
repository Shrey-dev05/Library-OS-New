const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');
const Seat = require('./src/models/Seat');

dotenv.config();

const seedDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected...');

        // Clear existing data
        await User.deleteMany({});
        await Seat.deleteMany({});

        // Hash passwords
        const salt = await bcrypt.genSalt(10);
        const studentPass = await bcrypt.hash('password123', salt);
        const ownerPass = await bcrypt.hash('admin123', salt);

        // Create Users
        const users = [
            {
                name: 'Rahul Student',
                phone: '9876543210',
                password: studentPass,
                role: 'student',
                examTarget: 'UPSC',
                focusPoints: 120,
                walletBalance: 500
            },
            {
                name: 'Library Owner',
                phone: 'admin',
                password: ownerPass,
                role: 'owner'
            }
        ];

        await User.insertMany(users);
        console.log('Users Created...');

        // Create Seats
        const seats = [];
        for (let i = 1; i <= 50; i++) {
            seats.push({
                identifier: `A${i}`,
                type: 'Seat',
                isReserved: i % 5 === 0 // Mark some as reserved
            });
        }
        await Seat.insertMany(seats);
        console.log('Seats Created...');

        console.log('Database Seeded Successfully!');
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedDB();
