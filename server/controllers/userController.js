const { getUserModel, getAppointmentModel, getAIAnalysisModel, getReportModel } = require('../utils/modelHelper.js');
const { statsCache } = require('../utils/cache.js');

// Cache TTL: 5 minutes
const STATS_CACHE_TTL = 5 * 60 * 1000;

const getUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const User = getUserModel();
    let query = {};

    if (role) {
      query.role = role;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    let users = await User.find(query);
    
    // Remove passwords and sort
    users = users.map(u => {
      const { password, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
    
    users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    users = users.slice(0, 100);

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const User = getUserModel();
    let user = await User.findById(req.params.id);
    
    // Remove password
    if (user && user.password) {
      const { password, ...userWithoutPassword } = user;
      user = userWithoutPassword;
    }
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const allowedUpdates = ['name', 'phone', 'dateOfBirth', 'address', 'specialization', 'licenseNumber', 'bloodGroup', 'emergencyContact', 'isActive', 'role'];
    const updates = Object.keys(req.body);
    const isValidOperation = updates.every(update => allowedUpdates.includes(update));

    if (!isValidOperation) {
      return res.status(400).json({ message: 'Invalid updates' });
    }

    const User = getUserModel();
    let user = await User.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );
    
    // Remove password
    if (user && user.password) {
      const { password, ...userWithoutPassword } = user;
      user = userWithoutPassword;
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Don't allow self-deletion
    if (id === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const User = getUserModel();
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      message: 'User deleted'
    });
  } catch (error) {
    next(error);
  }
};

const getDashboardStats = async (req, res, next) => {
  const startTime = Date.now();
  
  try {
    const userId = req.user.id;
    const role = req.user.role;

    // Generate cache key based on role and user ID
    const cacheKey = `stats:${role}:${userId}`;
    
    // Check cache first
    const cachedStats = statsCache.get(cacheKey);
    if (cachedStats) {
      const responseTime = Date.now() - startTime;
      return res.json({
        success: true,
        stats: cachedStats,
        cached: true,
        responseTimeMs: responseTime
      });
    }

    let stats = {};

    const User = getUserModel();
    const Appointment = getAppointmentModel();
    const AIAnalysis = getAIAnalysisModel();
    
    if (role === 'admin') {
      // For admin, use parallel queries for better performance
      const [
        totalUsers,
        totalPatients,
        totalDoctors,
        totalAppointments,
        totalAnalyses,
        pendingAppointments
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: 'patient' }),
        User.countDocuments({ role: 'doctor' }),
        Appointment.countDocuments(),
        AIAnalysis.countDocuments(),
        Appointment.countDocuments({ status: 'pending' })
      ]);

      stats = {
        totalUsers,
        totalPatients,
        totalDoctors,
        totalAppointments,
        totalAnalyses,
        pendingAppointments
      };
    } else if (role === 'doctor') {
      // For doctor, use parallel queries
      const [
        myAppointments,
        pendingAppointments,
        completedAppointments,
        myAnalyses,
        myPatients
      ] = await Promise.all([
        Appointment.countDocuments({ doctor: userId }),
        Appointment.countDocuments({ doctor: userId, status: 'pending' }),
        Appointment.countDocuments({ doctor: userId, status: 'completed' }),
        AIAnalysis.countDocuments({ doctor: userId }),
        Appointment.distinct('patient', { doctor: userId })
      ]);

      stats = {
        myAppointments,
        pendingAppointments,
        completedAppointments,
        myAnalyses,
        totalPatients: myPatients.length
      };
    } else if (role === 'patient') {
      const Report = getReportModel();
      
      // For patient, use parallel queries
      const [
        myAppointments,
        upcomingAppointments,
        myReports,
        myAnalyses
      ] = await Promise.all([
        Appointment.countDocuments({ patient: userId }),
        Appointment.countDocuments({ 
          patient: userId, 
          status: { $in: ['pending', 'confirmed'] },
          appointmentDate: { $gte: new Date() }
        }),
        Report.countDocuments({ patient: userId }),
        AIAnalysis.countDocuments({ patient: userId })
      ]);

      stats = {
        myAppointments,
        upcomingAppointments,
        myReports,
        myAnalyses
      };
    }

    // Cache the stats
    statsCache.set(cacheKey, stats, STATS_CACHE_TTL);

    const responseTime = Date.now() - startTime;
    res.json({
      success: true,
      stats,
      cached: false,
      responseTimeMs: responseTime
    });
  } catch (error) {
    next(error);
  }
};

const getHealthTrends = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    const AIAnalysis = getAIAnalysisModel();
    let analyses = [];

    // For admin, get all analyses; for others, get their own
    if (role === 'admin') {
      analyses = await AIAnalysis.find({});
    } else {
      analyses = await AIAnalysis.find({ patient: userId });
    }
    
    // Sort by creation date
    analyses.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    const trends = analyses.map(analysis => ({
      date: analysis.createdAt,
      severity: analysis.aiResponse?.severity || 'low',
      confidence: analysis.aiResponse?.confidence || 0,
      accuracy: analysis.accuracy || null,
      diagnosisCount: analysis.aiResponse?.possibleDiagnosis?.length || 0
    }));

    res.json({
      success: true,
      trends
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all doctors - accessible by all authenticated users
 * Used for appointment booking
 */
const getDoctors = async (req, res, next) => {
  try {
    const User = getUserModel();
    let doctors = await User.find({ role: 'doctor', isActive: true });
    
    // Remove passwords and sort by name
    doctors = doctors.map(u => {
      const { password, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
    
    doctors.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

    res.json({
      success: true,
      count: doctors.length,
      users: doctors
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Clear stats cache - call when users/appointments are created/modified
 * This ensures fresh data on next stats request
 */
const clearStatsCache = () => {
  statsCache.deletePattern('stats:');
};

/**
 * Clear stats cache for a specific user
 * @param {string} userId - User ID to clear cache for
 */
const clearUserStatsCache = (userId) => {
  if (userId) {
    statsCache.deletePattern(`stats:patient:${userId}`);
    statsCache.deletePattern(`stats:doctor:${userId}`);
  }
  // Always clear admin stats as they include totals
  statsCache.deletePattern('stats:admin');
};

module.exports = {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  getDashboardStats,
  getHealthTrends,
  getDoctors,
  clearStatsCache,
  clearUserStatsCache
};
