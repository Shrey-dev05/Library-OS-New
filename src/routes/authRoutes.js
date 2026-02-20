const express = require('express');
const router = express.Router();
const {
    registerUser,
    loginUser,
    getMe,
    getUsers,
    addStudent,
    deleteStudent,
    renewSubscription,
    getMyInvoices
} = require('../controllers/authController');
const { protect, owner } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);

// Owner routes
router.get('/users', protect, owner, getUsers);
router.post('/users', protect, owner, addStudent);
router.delete('/users/:id', protect, owner, deleteStudent);
router.post('/users/:id/renew', protect, owner, renewSubscription);

// Student routes
router.get('/invoices/my', protect, getMyInvoices);

module.exports = router;
