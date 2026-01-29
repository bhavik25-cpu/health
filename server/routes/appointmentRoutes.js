const express = require('express');
const { 
  createAppointment, 
  getAppointments, 
  getAppointmentById, 
  updateAppointment, 
  deleteAppointment 
} = require('../controllers/appointmentController.js');
const { protect } = require('../middlewares/auth.js');
const { appointmentValidation, validate } = require('../middlewares/validator.js');

const router = express.Router();

// Debug endpoint - shows all appointments (no auth required for testing)
router.get('/debug/all', async (req, res) => {
  try {
    const { getStorageMode } = require('../config/database.js');
    const { appointmentStore } = require('../storage/inMemoryStore.js');
    
    if (getStorageMode()) {
      const allAppointments = await appointmentStore.find({});
      res.json({
        success: true,
        message: 'Debug: All appointments in memory',
        count: allAppointments.length,
        appointments: allAppointments
      });
    } else {
      res.json({ message: 'Using MongoDB, not in-memory' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reset data endpoint (for testing)
router.post('/debug/reset', async (req, res) => {
  try {
    const { resetData } = require('../storage/inMemoryStore.js');
    await resetData();
    res.json({ success: true, message: 'Data reset to sample data' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.use(protect);

router.route('/')
  .get(getAppointments)
  .post(validate(appointmentValidation), createAppointment);

router.route('/:id')
  .get(getAppointmentById)
  .put(updateAppointment)
  .delete(deleteAppointment);

module.exports = router;
