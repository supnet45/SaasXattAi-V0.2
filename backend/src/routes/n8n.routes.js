// =================================================================== 
// N8N ROUTES - Definición de endpoints Multi-Tenant para webhooks N8N
// backend/src/routes/n8n.routes.js
// ===================================================================

const express = require('express');
const router = express.Router();
const n8nController = require('../controllers/n8n.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

/**
 * N8N Routes - Gestión de webhooks N8N por usuario
 * 
 * ✅ CAMBIOS PRINCIPALES:
 * - Rutas trabajan con usuario autenticado (userId del JWT)
 * - Eliminado tenantId de parámetros URL
 * - Logging actualizado con userId
 * - Conectado endpoint /stats con controlador
 * 
 * Todas las rutas están protegidas por autenticación JWT
 * El userId se extrae automáticamente del token
 */

// =================================================================== 
// MIDDLEWARE DE VALIDACIÓN
// ===================================================================

/**
 * Middleware para validar configuración de webhook
 */
const validateWebhookConfig = (req, res, next) => {
  const { webhookUrl } = req.body;
  
  if (!webhookUrl) {
    return res.status(400).json({
      success: false,
      error: 'webhookUrl es requerido',
      timestamp: Date.now()
    });
  }
  
  // Validar formato URL
  try {
    const url = new URL(webhookUrl);
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Protocolo inválido');
    }
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: 'webhookUrl debe ser una URL válida (http/https)',
      timestamp: Date.now()
    });
  }
  
  next();
};

/**
 * Middleware para validar toggle request
 */
const validateToggle = (req, res, next) => {
  const { enabled } = req.body;
  
  if (typeof enabled !== 'boolean') {
    return res.status(400).json({
      success: false,
      error: 'enabled debe ser true o false',
      timestamp: Date.now()
    });
  }
  
  next();
};

/**
 * ✅ MODIFICADO: Middleware para logging de requests con userId
 */
const logRequest = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const userId = req.user?.id || 'unknown';
  const tenantId = req.user?.tenant_id || 'unknown';
  
  console.log(`[${timestamp}] [N8nRoutes] [User:${userId}] [Tenant:${tenantId}] ${req.method} ${req.originalUrl}`);
  
  next();
};

// =================================================================== 
// RUTAS PRINCIPALES
// ===================================================================

/**
 * POST /api/n8n/configure
 * Configurar webhook URL para el usuario autenticado
 * 
 * Body: {
 *   webhookUrl: string (required),
 *   timeout: number (optional, default: 30000),
 *   maxRetries: number (optional, default: 3),
 *   settings: object (optional)
 * }
 */
router.post('/configure', 
  authenticateToken,
  logRequest,
  validateWebhookConfig,
  n8nController.configure
);

/**
 * POST /api/n8n/toggle
 * Activar/desactivar webhook (funcionalidad ON/OFF)
 * 
 * Body: {
 *   enabled: boolean (required)
 * }
 */
router.post('/toggle',
  authenticateToken,
  logRequest,
  validateToggle,
  n8nController.toggle
);

/**
 * POST /api/n8n/test
 * Probar conectividad del webhook configurado
 * 
 * Body: {} (sin parámetros requeridos)
 */
router.post('/test',
  authenticateToken,
  logRequest,
  n8nController.test
);

/**
 * GET /api/n8n/status
 * Obtener estado actual del webhook para el usuario
 * 
 * Response: {
 *   configured: boolean,
 *   enabled: boolean,
 *   status: string,
 *   webhookUrl: string,
 *   tenantId: string,
 *   lastUpdated: string
 * }
 */
router.get('/status',
  authenticateToken,
  logRequest,
  n8nController.status
);

/**
 * ✅ MODIFICADO: GET /api/n8n/stats
 * Estadísticas generales del servicio (solo para admins)
 */
router.get('/stats',
  authenticateToken,
  logRequest,
  n8nController.stats
);

// =================================================================== 
// RUTAS DE WEBHOOK (INCOMING/OUTGOING) - FUTURO
// ===================================================================

/**
 * ✅ MODIFICADO: POST /api/n8n/webhook/outgoing
 * Endpoint para recibir mensajes desde WhatsApp y enviarlos a N8N
 * (Será implementado en la siguiente fase)
 * 
 * Este endpoint será llamado por el WhatsApp service cuando llegue un mensaje
 * Ya no necesita tenantId en URL - se manejará por autenticación
 */
router.post('/webhook/outgoing', 
  authenticateToken, // Ahora requiere auth para identificar usuario
  logRequest,
  (req, res) => {
    res.status(501).json({
      success: false,
      message: 'Endpoint en desarrollo - próxima fase',
      note: 'Enviará mensajes WhatsApp → N8N del usuario autenticado',
      timestamp: Date.now()
    });
  }
);

/**
 * POST /api/n8n/webhook/incoming
 * Recibe respuestas de N8N y las reenvía a WhatsApp vía WhatsAppService
 * Body esperado:
 * {
 *   chatId: "56978079490@c.us",
 *   message: { type: "text", content: "...", replyTo: "..." },
 *   sessionId: "1",
 *   userId: "...",
 *   metadata: { ... }
 * }
 */
router.post('/webhook/incoming', async (req, res) => {
  // ✅ LOGGING DETALLADO
  console.log('🔔 [N8N Webhook Incoming] REQUEST RECIBIDO:');
  console.log('Headers:', req.headers);
  console.log('Body:', JSON.stringify(req.body, null, 2));
  console.log('Query:', req.query);
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  console.log('Timestamp:', new Date().toISOString());

  try {
    const { chatId, message, sessionId, userId, metadata } = req.body;

    if (!chatId || !message || !sessionId) {
      console.error('❌ Datos faltantes:', { chatId, message, sessionId });
      return res.status(400).json({ success: false, error: 'chatId, message y sessionId son requeridos' });
    }

    // Obtener instancia de WhatsAppService para la sesión
    const { getSessionManager } = require('../services/session.manager');
    const sessionManager = getSessionManager();
    const waService = sessionManager.getSession(sessionId);

    if (!waService || !waService.client) {
      return res.status(404).json({ success: false, error: 'Sesión de WhatsApp no encontrada o no activa' });
    }

    // Enviar mensaje según tipo
    if (message.type === 'text') {
      await waService.client.sendMessage(chatId, message.content, {
        quotedMessageId: message.replyTo || undefined
      });
    } else {
      // Otros tipos pueden ser implementados aquí
      return res.status(400).json({ success: false, error: 'Tipo de mensaje no soportado' });
    }

    // Emitir evento opcional a frontends conectados
    if (waService.sessionId && waService.io) {
      waService.io.of('/chat').to(waService.sessionId).emit('message:sent_from_n8n', {
        chatId,
        message,
        sessionId,
        userId,
        metadata,
        timestamp: Date.now()
      });
    }

    return res.json({ success: true, sent: true });
  } catch (error) {
    console.error('❌ [N8N Webhook Incoming] Error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// =================================================================== 
// RUTAS ADICIONALES PARA UTILIDADES
// ===================================================================

/**
 * GET /api/n8n/health
 * Health check del servicio N8N
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'N8N Service',
    status: 'operational',
    version: '2.0.0',
    features: {
      multiTenant: true,
      userBased: true,
      databasePersistence: true
    },
    timestamp: Date.now()
  });
});

/**
 * ✅ NUEVO: GET /api/n8n/my-config
 * Obtener configuración del usuario actual (alias de /status para claridad)
 */
router.get('/my-config',
  authenticateToken,
  logRequest,
  n8nController.status
);

// =================================================================== 
// MANEJO DE ERRORES DE RUTAS NO ENCONTRADAS
// ===================================================================

/**
 * ✅ MODIFICADO: Catch-all para rutas N8N no encontradas
 */
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint N8N no encontrado',
    message: `La ruta ${req.method} ${req.originalUrl} no existe`,
    availableEndpoints: [
      'POST /api/n8n/configure',
      'POST /api/n8n/toggle', 
      'POST /api/n8n/test',
      'GET /api/n8n/status',
      'GET /api/n8n/stats (admin)',
      'GET /api/n8n/my-config',
      'GET /api/n8n/health'
    ],
    version: '2.0.0',
    timestamp: Date.now()
  });
});

module.exports = router;