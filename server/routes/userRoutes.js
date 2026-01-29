const express = require('express');
const { 
  getUsers, 
  getUserById, 
  updateUser, 
  deleteUser, 
  getDashboardStats,
  getHealthTrends,
  getDoctors
} = require('../controllers/userController.js');
const { protect, authorize } = require('../middlewares/auth.js');

const router = express.Router();

router.use(protect);

// Stats and trends - accessible by all authenticated users
router.get('/stats', getDashboardStats);
router.get('/trends', getHealthTrends);

// Doctors list - accessible by all authenticated users (needed for booking appointments)
router.get('/doctors', getDoctors);

// Admin/Doctor routes
router.get('/', authorize('admin', 'doctor'), getUsers);
router.get('/:id', authorize('admin', 'doctor'), getUserById);
router.put('/:id', authorize('admin'), updateUser);
router.delete('/:id', authorize('admin'), deleteUser);

module.exports = router;

