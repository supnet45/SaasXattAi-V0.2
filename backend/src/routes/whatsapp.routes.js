const express = require('express');
const router = express.Router();
const whatsappController = require('../controllers/whatsapp.controller');
const sessionMiddleware = require('../middleware/session.middleware');
const { authenticateToken } = require('../middleware/auth.middleware');
// ✅ PASO 1: Importar el nuevo middleware de autorización
const { authorizeSessionAccess } = require('../middleware/authorizeSessionAccess');

/**
 * @module WhatsAppRoutes - REFACTORIZADO Y ASEGURADO
 * @description Rutas Multi-tenant para WhatsApp con autorización implementada.
 */

// =============================================================================
// MIDDLEWARE DE VALIDACIÓN
// =============================================================================

/**
 * ✅ NUEVO: Middleware para validar sessionId
 */
const validateSessionId = (req, res, next) => {
  const { sessionId } = req.params;
  
  if (!sessionId || sessionId.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'SessionId es requerido y no puede estar vacío',
      data: null
    });
  }
  
  // Validar formato de sessionId (solo números, letras, guiones, guiones bajos)
  if (!/^[a-zA-Z0-9_-]+$/.test(sessionId)) {
    return res.status(400).json({
      success: false,
      error: 'SessionId contiene caracteres inválidos. Solo se permiten letras, números, guiones y guiones bajos.',
      data: null
    });
  }
  
  next();
};

/**
 * ✅ NUEVO: Middleware para validar chatId
 */
const validateChatId = (req, res, next) => {
  const { chatId } = req.params;
  
  if (!chatId || chatId.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'ChatId es requerido',
      data: null
    });
  }
  
  // Validar formato básico de chatId de WhatsApp
  if (!chatId.includes('@')) {
    return res.status(400).json({
      success: false,
      error: 'ChatId debe tener formato válido de WhatsApp (debe contener @)',
      data: null
    });
  }
  
  next();
};

/**
 * ✅ NUEVO: Middleware para logging de requests
 */
const logRequest = (req, res, next) => {
  const { sessionId, chatId } = req.params;
  const { method, originalUrl } = req;
  const timestamp = new Date().toISOString();
  
  console.log(`[${timestamp}] [WhatsAppRoutes] ${method} ${originalUrl}`, {
    sessionId,
    chatId,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });
  
  next();
};

// =============================================================================
// ENDPOINTS GLOBALES (No requieren autorización de sesión específica)
// =============================================================================

/**
 * GET /status - Estado general del SessionManager
 */
router.get('/status', logRequest, whatsappController.getServerStatus);

/**
 * ✅ NUEVO: GET /health - Health check específico para WhatsApp
 */
router.get('/health', logRequest, whatsappController.getHealthStatus);

// =============================================================================
// ENDPOINTS MULTI-TENANT (/sessions/:sessionId/*)
// =============================================================================

// ✅ PASO 2: Aplicar el nuevo middleware de AUTORIZACIÓN a todas las rutas de sesión.
// El orden es crucial: 1. Autenticar, 2. Autorizar, 3. Validar.
router.use('/sessions/:sessionId', 
  logRequest, 
  authenticateToken, 
  authorizeSessionAccess, // <-- ¡AQUÍ ESTÁ LA MAGIA!
  validateSessionId
);


/**
 * POST /sessions/:sessionId/start - Iniciar sesión de WhatsApp
 * ✅ MEJORADO: Con validación de estado previo
 */
router.post('/sessions/:sessionId/start', whatsappController.startSession);

/**
 * ✅ NUEVO: POST /sessions/:sessionId/restart - Reiniciar sesión forzadamente
 */
router.post('/sessions/:sessionId/restart', whatsappController.restartSession);

/**
 * GET /sessions/:sessionId/status - Estado de sesión específica
 * ✅ MEJORADO: Con información detallada de estado
 */
router.get('/sessions/:sessionId/status', whatsappController.getSessionStatus);

/**
 * ✅ NUEVO: GET /sessions/:sessionId/quick-status - Estado rápido sin detalles
 */
router.get('/sessions/:sessionId/quick-status', whatsappController.getQuickStatus);

/**
 * POST /sessions/:sessionId/qr - Generar QR para sesión
 */
router.post('/sessions/:sessionId/qr', sessionMiddleware, whatsappController.requestQr);

/**
 * GET /sessions/:sessionId/profile - Perfil de sesión
 * ✅ MEJORADO: Con estadísticas adicionales
 */
router.get('/sessions/:sessionId/profile', sessionMiddleware, whatsappController.getProfile);

/**
 * POST /sessions/:sessionId/message - Enviar mensaje (legacy)
 * ✅ MEJORADO: Con validación de contenido
 */
router.post('/sessions/:sessionId/message', sessionMiddleware, whatsappController.sendMessage);

/**
 * GET /sessions/:sessionId/chats - Obtener chats
 * ✅ MEJORADO: Con filtros y paginación
 */
router.get('/sessions/:sessionId/chats', sessionMiddleware, whatsappController.getChats);

/**
 * ✅ CRÍTICO: GET /sessions/:sessionId/chats/:chatId/messages - Mensajes de chat
 * Este endpoint causaba el error "getChatMessages is not a function"
 */
router.get('/sessions/:sessionId/chats/:chatId/messages', 
  validateChatId,
  sessionMiddleware, 
  whatsappController.getChatMessages
);

/**
 * POST /sessions/:sessionId/chats/:chatId/message - Enviar a chat específico
 * ✅ MEJORADO: Con soporte para diferentes tipos de mensaje
 */
router.post('/sessions/:sessionId/chats/:chatId/message', 
  validateChatId,
  sessionMiddleware, 
  whatsappController.sendChatMessage
);

/**
 * ✅ NUEVO: POST /sessions/:sessionId/chats/:chatId/media - Enviar media
 */
router.post('/sessions/:sessionId/chats/:chatId/media', 
  validateChatId,
  sessionMiddleware, 
  whatsappController.sendMediaMessage
);

/**
 * PUT /sessions/:sessionId/chats/:chatId/read - Marcar como leído
 */
router.put('/sessions/:sessionId/chats/:chatId/read', 
  validateChatId,
  sessionMiddleware, 
  whatsappController.markChatAsRead
);

/**
 * ✅ NUEVO: GET /sessions/:sessionId/chats/:chatId/info - Información del chat
 */
router.get('/sessions/:sessionId/chats/:chatId/info', 
  validateChatId,
  sessionMiddleware, 
  whatsappController.getChatInfo
);

/**
 * POST /sessions/:sessionId/stop - Cerrar sesión (renombrado de logout)
 * ✅ MEJORADO: Con limpieza completa de recursos
 */
router.post('/sessions/:sessionId/stop', sessionMiddleware, whatsappController.stopSession);

/**
 * POST /sessions/:sessionId/logout - Alias para compatibilidad
 */
router.post('/sessions/:sessionId/logout', sessionMiddleware, whatsappController.stopSession);

/**
 * GET /sessions/:sessionId/recent-messages - Obtener últimos mensajes
 * ✅ MEJORADO: Con filtros por fecha y tipo
 */
router.get('/sessions/:sessionId/recent-messages', sessionMiddleware, whatsappController.getRecentMessages);

/**
 * ✅ NUEVO: GET /sessions/:sessionId/contacts - Obtener contactos
 * (migrada a la posición correcta y con middlewares de sesión)
 */
router.get('/sessions/:sessionId/contacts', sessionMiddleware, whatsappController.getContacts);



/**
 * ✅ NUEVO: GET /sessions/:sessionId/contacts/:contactId - Obtener detalle de contacto
 */
router.get('/sessions/:sessionId/contacts/:contactId', 
  logRequest,
  authenticateToken,
  authorizeSessionAccess,
  validateSessionId,
  whatsappController.getContactDetail
);

/**
 * PUT /api/whatsapp/sessions/:sessionId/contacts/:contactId
 * Actualizar información de un contacto
 */
router.put('/sessions/:sessionId/contacts/:contactId',
  logRequest,
  authenticateToken,
  authorizeSessionAccess,
  validateSessionId,
  whatsappController.updateContact
);

/**
 * GET /api/whatsapp/sessions/:sessionId/tags
 * Obtener todos los tags del tenant
 */
router.get('/sessions/:sessionId/tags',
  authenticateToken,
  authorizeSessionAccess,
  logRequest,
  whatsappController.getTags
);

/**
 * POST /api/whatsapp/sessions/:sessionId/contacts/:contactId/tags
 * Agregar tag a un contacto
 */
router.post('/sessions/:sessionId/contacts/:contactId/tags',
  authenticateToken,
  authorizeSessionAccess,
  logRequest,
  whatsappController.addTagToContact
);

/**
 * ✅ NUEVO: GET /sessions/:sessionId/groups - Obtener solo grupos
 */
router.get('/sessions/:sessionId/groups', sessionMiddleware, whatsappController.getGroups);

/**
 * ✅ NUEVO: POST /sessions/:sessionId/contacts/:contactId/chat - Crear chat con contacto
 */
router.post('/sessions/:sessionId/contacts/:contactId/chat', sessionMiddleware, whatsappController.createChatWithContact);

/**
 * ✅ NUEVO: GET /sessions/:sessionId/metrics - Métricas de la sesión
 */
router.get('/sessions/:sessionId/metrics', sessionMiddleware, whatsappController.getSessionMetrics);

/**
 * ✅ NUEVO: GET /sessions/:sessionId/chats/optimized - Chats con fotos optimizadas
 */
router.get(
  '/sessions/:sessionId/chats/optimized',
  sessionMiddleware,
  whatsappController.getChatsOptimized
);

// =============================================================================
// RUTAS DE COMPATIBILIDAD (Redirigen a tenant del usuario)
// =============================================================================

// Middleware de autenticación para rutas de compatibilidad
router.use(logRequest, authenticateToken);

/**
 * ✅ MEJORADO: Helper para obtener sessionId del usuario autenticado
 */
function getUserSessionId(req) {
  const sessionId = req.user?.tenant_id?.toString();
  
  if (!sessionId) {
    throw new Error('Usuario no tiene tenant_id válido para determinar sessionId');
  }
  
  return sessionId;
}

/**
 * ✅ NUEVO: Middleware para manejar errores en rutas de compatibilidad
 */
const handleCompatibilityError = (req, res, next) => {
  try {
    const sessionId = getUserSessionId(req);
    req.autoSessionId = sessionId;
    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      error: 'No se pudo determinar la sesión del usuario',
      message: error.message,
      data: null
    });
  }
};

/**
 * Rutas de compatibilidad que redirigen a multi-tenant
 * ✅ MEJORADAS: Con mejor manejo de errores
 */

// GET /ready -> redirige a estado de sesión del usuario
router.get('/ready', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/status`);
});

// POST /start -> redirige a iniciar sesión del usuario
router.post('/start', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/start`);
});

// POST /qr -> redirige a QR de sesión del usuario
router.post('/qr', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/qr`);
});

// GET /profile -> redirige a perfil de sesión del usuario
router.get('/profile', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/profile`);
});

// POST /message -> redirige a mensaje de sesión del usuario
router.post('/message', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/message`);
});

// GET /chats -> redirige a chats de sesión del usuario
router.get('/chats', handleCompatibilityError, (req, res) => {
  const queryString = req.url.includes('?') ? req.url.split('?')[1] : '';
  const redirectUrl = `/api/whatsapp/sessions/${req.autoSessionId}/chats${queryString ? `?${queryString}` : ''}`;
  res.redirect(307, redirectUrl);
});

// POST /logout -> redirige a logout de sesión del usuario
router.post('/logout', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/stop`);
});

// POST /stop -> redirige a stop de sesión del usuario
router.post('/stop', handleCompatibilityError, (req, res) => {
  res.redirect(307, `/api/whatsapp/sessions/${req.autoSessionId}/stop`);
});

// =============================================================================
// MANEJO DE ERRORES
// =============================================================================

/**
 * ✅ NUEVO: Middleware de manejo de errores para rutas no encontradas
 */
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint de WhatsApp no encontrado',
    message: `La ruta ${req.method} ${req.originalUrl} no existe`,
    availableEndpoints: [
      'GET /api/whatsapp/status',
      'GET /api/whatsapp/sessions/:sessionId/status',
      'POST /api/whatsapp/sessions/:sessionId/start',
      'GET /api/whatsapp/sessions/:sessionId/chats',
      'GET /api/whatsapp/sessions/:sessionId/chats/:chatId/messages',
      'POST /api/whatsapp/sessions/:sessionId/chats/:chatId/message',
      'POST /api/whatsapp/sessions/:sessionId/stop'
    ],
    data: null
  });
});

/**
 * ✅ NUEVO: Middleware de manejo de errores de validación
 */
router.use((error, req, res, next) => {
  console.error(`[WhatsAppRoutes] Error en ${req.method} ${req.originalUrl}:`, error);
  
  // Error de validación
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Error de validación',
      message: error.message,
      data: null
    });
  }
  
  // Error de autenticación
  if (error.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: 'No autorizado',
      message: 'Token de autenticación inválido o expirado',
      data: null
    });
  }
  
  // Error genérico
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Error interno',
    data: null
  });
});

module.exports = router;
