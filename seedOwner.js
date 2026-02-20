const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');

dotenv.config();

const seedOwner = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        // Check if owner exists
        let owner = await User.findOne({ role: 'owner' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('monu', salt);

        if (owner) {
            console.log('Owner account found, updating credentials...');
            owner.phone = '1111111111';
            owner.password = hashedPassword;
            owner.name = 'Owner Admin'; // Ensure name is set
            await owner.save();
            console.log('Owner account updated successfully');
        } else {
            console.log('Creating new owner account...');
            await User.create({
                name: 'Owner Admin',
                phone: '1111111111',
                password: hashedPassword,
                role: 'owner',
                examTarget: 'Management'
            });
            console.log('Owner account created successfully');
        }

        console.log('Phone: 1111111111');
        console.log('Password: monu');
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedOwner();
