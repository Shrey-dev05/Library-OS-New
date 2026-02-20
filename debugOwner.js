const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');

dotenv.config();

const debugOwner = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected');

        // Check if owner exists
        const owners = await User.find({ role: 'owner' });
        console.log(`Found ${owners.length} owners.`);

        if (owners.length > 0) {
            console.log('Owner details:', owners.map(o => ({
                name: o.name,
                phone: o.phone,
                // Only showing hash prefix for security, but checking if it's set
                passwordHash: o.password ? o.password.substring(0, 10) + '...' : 'MISSING'
            })));
        } else {
            // Create if not exists
            console.log('No owner found. Creating default owner...');
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash('admin123', salt);

            await User.create({
                name: 'Owner Admin',
                phone: '9999999999',
                password: hashedPassword,
                role: 'owner',
                examTarget: 'Management'
            });
            console.log('Owner created: 9999999999 / admin123');
        }

        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

debugOwner();
