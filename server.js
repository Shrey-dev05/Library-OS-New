const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./src/config/db');
const setupCronJobs = require('./src/utils/cronJobs');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/attendance', require('./src/routes/attendanceRoutes'));
app.use('/api/subscription', require('./src/routes/subscriptionRoutes'));
app.use('/api/seats', require('./src/routes/seatRoutes'));
app.use('/api/config', require('./src/routes/configRoutes'));
app.use('/api/community', require('./src/routes/communityRoutes'));
app.use('/api/issues', require('./src/routes/issueRoutes'));

// Cron Jobs
setupCronJobs();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
