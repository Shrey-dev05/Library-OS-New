const express = require('express');
const router = express.Router();
const { getSeats, assignSeat, initSeats, mapSeat, vacateSeat } = require('../controllers/seatController');
const { protect, owner } = require('../middleware/authMiddleware');

router.get('/', getSeats);
router.post('/assign', protect, assignSeat);
router.post('/map', protect, owner, mapSeat);
router.post('/vacate', protect, owner, vacateSeat);
router.post('/init', protect, owner, initSeats);

module.exports = router;
