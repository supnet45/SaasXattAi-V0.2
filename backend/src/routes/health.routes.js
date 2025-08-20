/**
 * Health Check Routes
 * Endpoint simple para verificar el estado del servidor
 */

const express = require('express');
const router = express.Router();

/**
 * GET /api/health
 * Verificar estado del servidor
 */
router.get('/', (req, res) => {
  try {
    console.log('🏥 Health endpoint called from:', req.get('origin') || 'no-origin');
    console.log('🏥 Headers:', JSON.stringify(req.headers, null, 2));
    
    const uptime = process.uptime();
    const timestamp = new Date().toISOString();
    
    // Headers para CORS explícitos
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    const responseData = {
      success: true,
      status: 'ok',
      message: 'Backend server is running',
      timestamp,
      environment: process.env.NODE_ENV || 'development',
      uptime: Math.floor(uptime),
      memoryUsage: process.memoryUsage(),
      version: process.env.npm_package_version || '1.0.0'
    };
    
    console.log('🏥 Sending response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('🏥 Health endpoint error:', error);
    res.status(500).json({
      success: false,
      status: 'error',
      message: 'Health check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
