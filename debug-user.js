const mongoose = require('mongoose');
const User = require('./src/models/User');
const bcrypt = require('bcryptjs');

const checkUser = async () => {
    try {
        await mongoose.connect('mongodb://localhost:27017/library_manager');
        console.log('Connected to DB');

        // Check for Owner
        const phone = 'admin';
        const user = await User.findOne({ phone });

        if (!user) {
            console.log('Owner User not found!');
        } else {
            console.log('Owner Found:', user.name, user.phone, user.role);
            const isMatch = await bcrypt.compare('admin123', user.password);
            console.log('Password match for "admin123":', isMatch);
        }

        mongoose.connection.close();
    } catch (err) {
        console.error(err);
    }
};

checkUser();
