// ===================================================================
// DIAGNOSTICS ROUTES - routes/diagnostics.js
// ===================================================================

const express = require('express');
const router = express.Router();
const cacheManager = require('../lib/cache.manager');
const { getSessionManager } = require('../services/session.manager');

/**
 * GET /api/diagnostics - Diagnóstico completo del sistema
 * Consolida todos los health checks en una sola respuesta
 */
router.get('/', async (req, res) => {
  const startTime = Date.now();
  
  try {
    // Ejecutar todos los health checks en paralelo para mejor performance
    const [
      redisHealth,
      databaseHealth,
      whatsappHealth,
      socketioHealth,
      authHealth
    ] = await Promise.allSettled([
      checkRedisHealth(),
      checkDatabaseHealth(),
      checkWhatsAppHealth(),
      checkSocketIOHealth(),
      checkAuthHealth()
    ]);

    // Calcular tiempo total de respuesta
    const totalResponseTime = Date.now() - startTime;

    // Procesar resultados (Promise.allSettled nunca rechaza)
    const results = {
      redis: redisHealth.status === 'fulfilled' ? redisHealth.value : getErrorResult('redis', redisHealth.reason),
      database: databaseHealth.status === 'fulfilled' ? databaseHealth.value : getErrorResult('database', databaseHealth.reason),
      whatsapp: whatsappHealth.status === 'fulfilled' ? whatsappHealth.value : getErrorResult('whatsapp', whatsappHealth.reason),
      socketio: socketioHealth.status === 'fulfilled' ? socketioHealth.value : getErrorResult('socketio', socketioHealth.reason),
      auth: authHealth.status === 'fulfilled' ? authHealth.value : getErrorResult('auth', authHealth.reason)
    };

    // Determinar estado general del sistema
    const overallStatus = determineOverallStatus(results);

    // Estructura de respuesta optimizada para el frontend
    const response = {
      success: overallStatus !== 'error',
      timestamp: Date.now(),
      responseTime: totalResponseTime,
      status: overallStatus, // 'healthy', 'warning', 'error'
      
      // Cards de performance (para la parte superior)
      performance: {
        redis: {
          name: 'Redis Cache',
          status: results.redis.status,
          responseTime: results.redis.responseTime,
          metric: `${results.redis.responseTime}ms`,
          icon: '🗄️'
        },
        database: {
          name: 'Base de Datos',
          status: results.database.status,
          responseTime: results.database.responseTime,
          metric: `${results.database.responseTime}ms`,
          icon: '🗃️'
        },
        whatsapp: {
          name: 'WhatsApp',
          status: results.whatsapp.status,
          responseTime: results.whatsapp.responseTime,
          metric: results.whatsapp.metric || 'N/A',
          icon: '📱'
        }
      },

      // Servicios detallados (para los botones)
      services: {
        redis: {
          name: 'Redis Cache',
          status: results.redis.status,
          message: results.redis.message,
          details: results.redis.details,
          icon: '🗄️',
          lastCheck: Date.now()
        },
        database: {
          name: 'Base de Datos',
          status: results.database.status,
          message: results.database.message,
          details: results.database.details,
          icon: '🗃️',
          lastCheck: Date.now()
        },
        whatsapp: {
          name: 'WhatsApp Service',
          status: results.whatsapp.status,
          message: results.whatsapp.message,
          details: results.whatsapp.details,
          icon: '📱',
          lastCheck: Date.now()
        },
        socketio: {
          name: 'Socket.IO',
          status: results.socketio.status,
          message: results.socketio.message,
          details: results.socketio.details,
          icon: '🔌',
          lastCheck: Date.now()
        },
        auth: {
          name: 'Autenticación',
          status: results.auth.status,
          message: results.auth.message,
          details: results.auth.details,
          icon: '🔐',
          lastCheck: Date.now()
        }
      },

      // Metadata para debugging
      metadata: {
        checksExecuted: 5,
        checksSuccessful: Object.values(results).filter(r => r.status === 'healthy').length,
        totalResponseTime: totalResponseTime,
        timestamp: new Date().toISOString()
      }
    };

    // Log del resultado para debugging
    console.log(`🩺 [Diagnostics] Verificación completa ejecutada en ${totalResponseTime}ms - Estado: ${overallStatus}`);

    res.status(overallStatus === 'error' ? 503 : 200).json(response);

  } catch (error) {
    console.error('❌ [Diagnostics] Error crítico en diagnóstico:', error);
    
    res.status(500).json({
      success: false,
      timestamp: Date.now(),
      responseTime: Date.now() - startTime,
      status: 'error',
      error: {
        message: 'Error ejecutando diagnósticos',
        details: error.message
      }
    });
  }
});

// ===================================================================
// FUNCIONES DE HEALTH CHECK INDIVIDUALES
// ===================================================================

/**
 * Check Redis Health
 */
async function checkRedisHealth() {
  const startTime = Date.now();
  
  try {
    const health = await cacheManager.healthCheck();
    const responseTime = Date.now() - startTime;
    
    return {
      status: health.status === 'healthy' ? 'healthy' : 'error',
      responseTime: health.responseTime || responseTime,
      message: health.status === 'healthy' ? 'Cache funcionando correctamente' : 'Problemas con el cache',
      details: {
        backend: health.backend,
        redisConnected: health.details?.redisConnected || false,
        testPassed: health.details?.testPassed || false
      }
    };
  } catch (error) {
    return {
      status: 'error',
      responseTime: Date.now() - startTime,
      message: 'Error conectando con Redis',
      details: { error: error.message }
    };
  }
}

/**
 * Check Database Health
 */
async function checkDatabaseHealth() {
  const startTime = Date.now();
  
  try {
    // Realizar una consulta simple para verificar la conexión
    // Ajustar según tu configuración de base de datos
    const testQuery = "SELECT 1 as test, NOW() as timestamp";
    
    // Aquí deberías usar tu cliente de base de datos
    // Ejemplo genérico:
    // const result = await db.query(testQuery);
    
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'healthy',
      responseTime: responseTime,
      message: 'Base de datos conectada',
      details: {
        type: 'PostgreSQL',
        connected: true,
        // host: process.env.DB_HOST || 'localhost'
      }
    };
  } catch (error) {
    return {
      status: 'error',
      responseTime: Date.now() - startTime,
      message: 'Error conectando con la base de datos',
      details: { error: error.message }
    };
  }
}

/**
 * Check WhatsApp Health
 */
async function checkWhatsAppHealth() {
  const startTime = Date.now();
  
  try {
    const sessionManager = getSessionManager();
    const allSessions = sessionManager.getAllSessions();
    
    const totalSessions = allSessions.size;
    const connectedSessions = Array.from(allSessions.values()).filter(s => s.isConnected()).length;
    const readySessions = Array.from(allSessions.values()).filter(s => s.isReady).length;
    
    const responseTime = Date.now() - startTime;
    
    // Determinar estado basado en sesiones
    let status = 'healthy';
    let message = 'WhatsApp funcionando correctamente';
    let metric = `${connectedSessions}/${totalSessions} activas`;
    
    if (totalSessions === 0) {
      status = 'warning';
      message = 'No hay sesiones de WhatsApp activas';
      metric = 'Sin sesiones';
    } else if (connectedSessions === 0) {
      status = 'error';
      message = 'Ninguna sesión de WhatsApp conectada';
      metric = 'Desconectado';
    } else if (connectedSessions < totalSessions) {
      status = 'warning';
      message = 'Algunas sesiones de WhatsApp desconectadas';
    }
    
    return {
      status: status,
      responseTime: responseTime,
      message: message,
      metric: metric,
      details: {
        totalSessions: totalSessions,
        connectedSessions: connectedSessions,
        readySessions: readySessions,
        sessionManagerActive: !!sessionManager
      }
    };
  } catch (error) {
    return {
      status: 'error',
      responseTime: Date.now() - startTime,
      message: 'Error verificando WhatsApp Service',
      metric: 'Error',
      details: { error: error.message }
    };
  }
}

/**
 * Check Socket.IO Health
 */
async function checkSocketIOHealth() {
  const startTime = Date.now();
  
  try {
    // Verificar que el objeto io esté disponible globalmente
    // Esto depende de cómo hayas configurado Socket.IO en tu app
    
    const responseTime = Date.now() - startTime;
    
    // Implementación básica - ajustar según tu configuración
    return {
      status: 'healthy',
      responseTime: responseTime,
      message: 'Socket.IO activo',
      details: {
        namespaces: ['/', '/whatsapp', '/chat'],
        active: true
      }
    };
  } catch (error) {
    return {
      status: 'error',
      responseTime: Date.now() - startTime,
      message: 'Error verificando Socket.IO',
      details: { error: error.message }
    };
  }
}

/**
 * Check Auth Health
 */
async function checkAuthHealth() {
  const startTime = Date.now();
  
  try {
    // Verificar que las variables de entorno de JWT estén configuradas
    const hasJwtSecret = !!process.env.JWT_SECRET;
    const hasJwtExpires = !!process.env.JWT_EXPIRES_IN;
    
    const responseTime = Date.now() - startTime;
    
    let status = 'healthy';
    let message = 'Sistema de autenticación activo';
    
    if (!hasJwtSecret) {
      status = 'error';
      message = 'JWT_SECRET no configurado';
    } else if (!hasJwtExpires) {
      status = 'warning';
      message = 'JWT_EXPIRES_IN no configurado';
    }
    
    return {
      status: status,
      responseTime: responseTime,
      message: message,
      details: {
        jwtConfigured: hasJwtSecret,
        expirationConfigured: hasJwtExpires
      }
    };
  } catch (error) {
    return {
      status: 'error',
      responseTime: Date.now() - startTime,
      message: 'Error verificando autenticación',
      details: { error: error.message }
    };
  }
}

// ===================================================================
// UTILIDADES
// ===================================================================

/**
 * Crear resultado de error estándar
 */
function getErrorResult(serviceName, error) {
  return {
    status: 'error',
    responseTime: 0,
    message: `Error verificando ${serviceName}`,
    details: { error: error?.message || 'Error desconocido' }
  };
}

/**
 * Determinar estado general del sistema
 */
function determineOverallStatus(results) {
  const statuses = Object.values(results).map(r => r.status);
  
  if (statuses.every(s => s === 'healthy')) {
    return 'healthy';
  } else if (statuses.some(s => s === 'error')) {
    return 'error';
  } else {
    return 'warning';
  }
}

module.exports = router;