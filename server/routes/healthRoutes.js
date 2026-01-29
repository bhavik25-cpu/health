 /**
 * Health Check Routes
 * Provides endpoints for monitoring application health
 */

const express = require('express');
const router = express.Router();

// Start time for uptime calculation
const startTime = Date.now();

/**
 * GET /health
 * Basic health check endpoint
 */
router.get('/', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - startTime) / 1000) + 's'
  });
});

/**
 * GET /health/detailed
 * Detailed health check with system information
 */
router.get('/detailed', async (req, res) => {
  try {
    const { getStorageMode, getConnectionStatus } = require('../config/database.js');
    
    const memoryUsage = process.memoryUsage();
    const uptime = Date.now() - startTime;
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(uptime / 1000),
        formatted: formatUptime(uptime)
      },
      database: {
        type: getStorageMode() ? 'in-memory' : 'mongodb',
        connected: getStorageMode() ? true : getConnectionStatus()
      },
      memory: {
        heapUsed: formatBytes(memoryUsage.heapUsed),
        heapTotal: formatBytes(memoryUsage.heapTotal),
        external: formatBytes(memoryUsage.external),
        rss: formatBytes(memoryUsage.rss)
      },
      node: {
        version: process.version,
        platform: process.platform,
        arch: process.arch
      },
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

/**
 * GET /health/ready
 * Readiness probe - checks if app is ready to receive traffic
 */
router.get('/ready', async (req, res) => {
  try {
    const { getStorageMode, getConnectionStatus } = require('../config/database.js');
    
    // Check database connectivity
    const dbReady = getStorageMode() ? true : getConnectionStatus();
    
    if (!dbReady) {
      return res.status(503).json({
        status: 'not ready',
        reason: 'Database not connected'
      });
    }
    
    res.json({
      status: 'ready',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'not ready',
      error: error.message
    });
  }
});

/**
 * GET /health/live
 * Liveness probe - checks if app is running
 */
router.get('/live', (req, res) => {
  res.json({
    status: 'alive',
    timestamp: new Date().toISOString()
  });
});

// Helper functions
function formatUptime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
  if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

module.exports = router;
