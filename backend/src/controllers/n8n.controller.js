// =================================================================== 
// N8N CONTROLLER - API Endpoints Multi-Tenant para gestión de webhooks
// backend/src/controllers/n8n.controller.js
// ===================================================================

const N8nService = require('../services/n8n.service');

/**
 * N8N Controller - Gestión de endpoints para webhooks N8N por usuario
 * 
 * ✅ CAMBIOS PRINCIPALES:
 * - Eliminado singleton global
 * - Usa userId del usuario autenticado
 * - Elimina dependencias de tablas n8n_configurations/n8n_activity_logs
 * - Trabaja directamente con users.webhook_url
 * 
 * Endpoints:
 * - POST /configure - Configurar webhook URL
 * - POST /toggle - Activar/desactivar webhook  
 * - POST /test - Probar conectividad
 * - GET /status - Estado actual
 */

/**
 * ✅ NUEVO: Extraer userId desde la request (del JWT)
 */
function extractUserId(req) {
  return req.user?.id || req.user?.userId;
}

/**
 * ✅ MODIFICADO: Logging consistente con userId
 */
function log(level, message, data = null, userId = null) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}] [N8nController]`;
  const userPrefix = userId ? `[User:${userId}]` : '';
  
  const logFunction = {
    'error': console.error,
    'warn': console.warn,
    'info': console.log,
    'debug': console.log,
    'success': console.log
  }[level] || console.log;
  
  if (data) {
    logFunction(`${prefix}${userPrefix} ${message}`, data);
  } else {
    logFunction(`${prefix}${userPrefix} ${message}`);
  }
}

/**
 * ✅ MODIFICADO: Manejo de errores estándar con userId
 */
function handleError(error, operation, req, res, userId = null) {
  const errorData = {
    operation,
    userId: userId || extractUserId(req),
    url: req.originalUrl,
    method: req.method,
    timestamp: Date.now()
  };

  log('error', `Error en ${operation}`, {
    ...errorData,
    error: error.message,
    stack: error.stack
  }, userId);

  // Determinar código de error HTTP
  let statusCode = 500;
  if (error.message.includes('no encontrad')) statusCode = 404;
  if (error.message.includes('no autorizado')) statusCode = 403;
  if (error.message.includes('inválido')) statusCode = 400;

  return res.status(statusCode).json({
    success: false,
    error: error.message,
    operation,
    timestamp: Date.now()
  });
}

/**
 * ✅ NUEVO: Crear instancia de N8nService por request
 */
function createN8nService(io = null) {
  return new N8nService(io);
}

const n8nController = {

  /**
   * ✅ MODIFICADO: POST /api/n8n/configure - Configurar webhook URL para un usuario
   */
  configure: async (req, res) => {
    const operation = 'configure';
    const userId = extractUserId(req);
    
    try {
      const { webhookUrl, timeout, maxRetries, settings } = req.body;
      
      log('info', 'Configurando webhook N8N', { 
        userId, 
        webhookUrl: webhookUrl ? '***provided***' : null,
        timeout,
        maxRetries 
      }, userId);

      // Validaciones
      if (!webhookUrl) {
        throw new Error('webhookUrl es requerido');
      }
      
      if (!webhookUrl.startsWith('http')) {
        throw new Error('webhookUrl debe ser una URL válida');
      }

      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Crear instancia del servicio
      const n8nService = createN8nService(req.io);

      // Configurar en el servicio (actualiza directamente users.webhook_url)
      const result = await n8nService.initializeUser(userId, webhookUrl, {
        timeout: timeout || 30000,
        retries: maxRetries || 3,
        ...settings
      });

      log('success', 'Webhook configurado exitosamente', { userId }, userId);

      res.json({
        success: true,
        message: 'Webhook configurado exitosamente',
        data: {
          userId,
          tenantId: result.tenantId,
          enabled: result.enabled,
          configured: result.configured,
          configuredAt: new Date().toISOString()
        },
        timestamp: Date.now()
      });

    } catch (error) {
      return handleError(error, operation, req, res, userId);
    }
  },

  /**
   * ✅ MODIFICADO: POST /api/n8n/toggle - Activar/desactivar webhook (ON/OFF)
   */
  toggle: async (req, res) => {
    const operation = 'toggle';
    const userId = extractUserId(req);
    
    try {
      const { enabled } = req.body;
      
      log('info', `${enabled ? 'Activando' : 'Desactivando'} webhook`, { userId, enabled }, userId);

      if (typeof enabled !== 'boolean') {
        throw new Error('enabled debe ser true o false');
      }

      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Crear instancia del servicio
      const n8nService = createN8nService(req.io);

      // Toggle en el servicio
      const toggleResult = await n8nService.toggleWebhook(userId, enabled);

      log('success', `Webhook ${enabled ? 'activado' : 'desactivado'} exitosamente`, toggleResult, userId);

      res.json({
        success: toggleResult.success,
        message: toggleResult.success 
          ? `Webhook ${enabled ? 'activado' : 'desactivado'} exitosamente`
          : `Error: ${toggleResult.error}`,
        data: {
          userId,
          enabled: toggleResult.enabled,
          status: toggleResult.status,
          lastUpdated: toggleResult.lastUpdated,
          error: toggleResult.error
        },
        timestamp: Date.now()
      });

    } catch (error) {
      return handleError(error, operation, req, res, userId);
    }
  },

  /**
   * ✅ MODIFICADO: POST /api/n8n/test - Probar conectividad del webhook
   */
  test: async (req, res) => {
    const operation = 'test';
    const userId = extractUserId(req);
    
    try {
      log('info', 'Probando conectividad del webhook', { userId }, userId);

      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Crear instancia del servicio
      const n8nService = createN8nService(req.io);

      // Probar conexión
      const testResult = await n8nService.testConnection(userId);

      log(testResult.success ? 'success' : 'error', 'Test de conectividad completado', testResult, userId);

      res.json({
        success: testResult.success,
        message: testResult.success ? 'Webhook conectado correctamente' : 'Error de conectividad',
        data: {
          userId,
          responseTime: testResult.responseTime,
          status: testResult.success ? 'connected' : 'error',
          error: testResult.error,
          timestamp: testResult.timestamp
        },
        timestamp: Date.now()
      });

    } catch (error) {
      return handleError(error, operation, req, res, userId);
    }
  },

  /**
   * ✅ MODIFICADO: GET /api/n8n/status - Obtener estado actual del webhook
   */
  status: async (req, res) => {
    const operation = 'status';
    const userId = extractUserId(req);
    
    try {
      log('info', 'Obteniendo estado del webhook', { userId }, userId);

      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Crear instancia del servicio
      const n8nService = createN8nService(req.io);

      // Obtener estado del servicio
      const status = await n8nService.getStatus(userId);

      log('success', 'Estado obtenido exitosamente', status, userId);

      res.json({
        success: true,
        data: {
          userId,
          configured: status.configured,
          enabled: status.enabled,
          status: status.status,
          webhookUrl: status.webhookUrl ? '***configured***' : null,
          tenantId: status.tenantId,
          lastUpdated: status.lastUpdated,
          error: status.error
        },
        timestamp: Date.now()
      });

    } catch (error) {
      return handleError(error, operation, req, res, userId);
    }
  },

  /**
   * ✅ NUEVO: GET /api/n8n/stats - Obtener estadísticas generales (solo para admins)
   */
  stats: async (req, res) => {
    const operation = 'stats';
    const userId = extractUserId(req);
    
    try {
      log('info', 'Obteniendo estadísticas N8N', { userId }, userId);

      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      // Verificar que el usuario tenga permisos (admin o superadmin)
      if (!req.user?.role || !['admin', 'superadmin'].includes(req.user.role)) {
        throw new Error('Permisos insuficientes para ver estadísticas');
      }

      // Crear instancia del servicio
      const n8nService = createN8nService(req.io);

      // Obtener estadísticas
      const stats = await n8nService.getStats();

      log('success', 'Estadísticas obtenidas exitosamente', stats, userId);

      res.json({
        success: true,
        data: stats,
        timestamp: Date.now()
      });

    } catch (error) {
      return handleError(error, operation, req, res, userId);
    }
  }
};

module.exports = n8nController;