// backend/src/routes/retell.routes.js

const express = require('express');
const router = express.Router();
const retellController = require('../controllers/retell.controller');

// ✅ Importar middlewares existentes (nombres corregidos)
const { authenticateToken, requireAdmin, requireSuperAdmin } = require('../middleware/auth.middleware');
// TODO: Crear validaciones específicas para Retell si es necesario
// const validateMiddleware = require('../middleware/validate.middleware');

/**
 * @swagger
 * tags:
 *   name: Retell
 *   description: Gestión de agentes de voz de Retell.ai - Multi-tenant
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RetellAgent:
 *       type: object
 *       properties:
 *         agent_id:
 *           type: string
 *           description: ID único del agente
 *         agent_name:
 *           type: string
 *           description: Nombre del agente
 *         voice_id:
 *           type: string
 *           description: ID de la voz asignada
 *         language:
 *           type: string
 *           description: Idioma del agente
 *         response_engine:
 *           type: object
 *           description: Motor de respuesta configurado
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *     RetellCall:
 *       type: object
 *       properties:
 *         call_id:
 *           type: string
 *           description: ID único de la llamada
 *         agent_id:
 *           type: string
 *           description: ID del agente utilizado
 *         duration:
 *           type: number
 *           description: Duración en segundos
 *         status:
 *           type: string
 *           enum: [completed, failed, in_progress]
 *         created_at:
 *           type: string
 *           format: date-time
 *     CreateAgentRequest:
 *       type: object
 *       required:
 *         - voice_id
 *       properties:
 *         agent_name:
 *           type: string
 *           description: Nombre del agente (opcional)
 *         voice_id:
 *           type: string
 *           description: ID de la voz (requerido)
 *         language:
 *           type: string
 *           default: es-ES
 *           description: Idioma del agente
 *         enable_backchannel:
 *           type: boolean
 *           default: true
 *         ambient_sound:
 *           type: string
 *           default: office
 *         voice_temperature:
 *           type: number
 *           default: 1.0
 *         voice_speed:
 *           type: number
 *           default: 1.0
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: string
 *         message:
 *           type: string
 *         code:
 *           type: string
 *         timestamp:
 *           type: number
 */

// =============================================================================
// MIDDLEWARE GLOBAL PARA ROUTES RETELL
// =============================================================================

// ✅ Aplicar autenticación JWT a todas las rutas protegidas de Retell
// Nota: Algunos endpoints como /health pueden ser públicos

// ✅ Middleware temporal para logging (estilo WhatsApp routes)
router.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] [RetellRoutes] ${req.method} ${req.originalUrl}`);
  
  // ✅ Inyectar io en req para que el controller pueda accederlo
  if (req.app.locals.io) {
    req.io = req.app.locals.io;
  }
  
  next();
});

// =============================================================================
// ENDPOINTS DE SALUD Y ESTADO
// =============================================================================

/**
 * @swagger
 * /api/retell/health:
 *   get:
 *     summary: Verificación de salud del servicio Retell.ai
 *     tags: [Retell]
 *     responses:
 *       200:
 *         description: Servicio operativo
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *       503:
 *         description: Servicio no disponible
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/health', retellController.getHealth); // ✅ ESTE FUNCIONA

/**
 * @swagger
 * /api/retell/status:
 *   get:
 *     summary: Estado general del servicio Retell
 *     tags: [Retell]
 *     responses:
 *       200:
 *         description: Estado del servicio obtenido
 */
router.get('/status', retellController.getServiceStatus); // ✅ ESTE FUNCIONA

/**
 * @swagger
 * /api/retell/metrics:
 *   get:
 *     summary: Métricas del servicio Retell para el tenant
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Métricas obtenidas exitosamente
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 */
router.get('/metrics', 
  authenticateToken, // ✅ Aplicar autenticación JWT
  // retellController.getMetrics
);

/**
 * @swagger
 * /api/retell/initialize:
 *   post:
 *     summary: Inicializar servicio Retell para el tenant actual
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Servicio inicializado correctamente
 *       400:
 *         description: Configuración inválida
 *       401:
 *         description: Token requerido
 */
router.post('/initialize',
  authenticateToken, // ✅ Aplicar autenticación JWT
  // retellController.initializeService
);

// =============================================================================
// GESTIÓN DE AGENTES
// =============================================================================

/**
 * @swagger
 * /api/retell/agents:
 *   get:
 *     summary: Obtiene la lista de agentes de Retell.ai para el tenant
 *     tags: [Retell]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Número máximo de agentes a retornar
 *     responses:
 *       200:
 *         description: Lista de agentes obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/RetellAgent'
 *                 metadata:
 *                   type: object
 *       503:
 *         description: Servicio no disponible
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/agents', 
  authenticateToken, // ✅ Autenticación JWT requerida
  retellController.listAgents
);

/**
 * @swagger
 * /api/retell/agents:
 *   post:
 *     summary: Crea un nuevo agente en Retell.ai para el tenant
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateAgentRequest'
 *           examples:
 *             basic_agent:
 *               summary: Agente básico en español
 *               value:
 *                 agent_name: "Asistente Virtual"
 *                 voice_id: "11labs-voice-id"
 *                 language: "es-ES"
 *             advanced_agent:
 *               summary: Agente con configuración avanzada
 *               value:
 *                 agent_name: "Agente Comercial"
 *                 voice_id: "11labs-voice-id"
 *                 language: "es-ES"
 *                 enable_backchannel: true
 *                 ambient_sound: "office"
 *                 voice_temperature: 1.2
 *                 voice_speed: 0.9
 *     responses:
 *       201:
 *         description: Agente creado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     agent:
 *                       $ref: '#/components/schemas/RetellAgent'
 *                     tenantId:
 *                       type: string
 *                     operation:
 *                       type: string
 *                     timestamp:
 *                       type: number
 *       400:
 *         description: Datos de entrada inválidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       500:
 *         description: Error al crear el agente
 */
router.post('/agents',
  // authenticateToken, // ← Comentada
  // requireAdmin,      // ← Comentada
  // retellController.createAgent
);

/**
 * @swagger
 * /api/retell/agents/{agentId}:
 *   delete:
 *     summary: Elimina un agente de Retell.ai
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID del agente a eliminar
 *         example: "agent_123abc"
 *     responses:
 *       200:
 *         description: Agente eliminado correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *       400:
 *         description: ID de agente no proporcionado
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       404:
 *         description: Agente no encontrado
 *       500:
 *         description: Error al eliminar el agente
 */
router.delete('/agents/:agentId',
  authenticateToken, // ✅ Autenticación JWT requerida
  requireAdmin, // ✅ Solo admins pueden eliminar agentes
  // retellController.deleteAgent
);

/**
 * @swagger
 * /api/retell/agent/{agentId}:
 *   get:
 *     summary: Obtiene detalles de un agente específico
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: agentId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID único del agente
 *         example: "agent_123abc"
 *     responses:
 *       200:
 *         description: Detalles del agente obtenidos exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/RetellAgent'
 *                 metadata:
 *                   type: object
 *       400:
 *         description: agentId inválido o faltante
 *       401:
 *         description: Token de autenticación requerido
 *       404:
 *         description: Agente no encontrado
 *       500:
 *         description: Error interno del servidor
 */
router.get('/agent/:agentId', 
  authenticateToken, // ✅ Autenticación JWT requerida
  retellController.getAgentDetails
);

// =============================================================================
// GESTIÓN DE LLAMADAS
// =============================================================================

/**
 * @swagger
 * /api/retell/calls:
 *   get:
 *     summary: Obtiene el historial de llamadas del tenant
 *     tags: [Retell]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Número máximo de llamadas a retornar
 *     responses:
 *       200:
 *         description: Lista de llamadas obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/RetellCall'
 *                 metadata:
 *                   type: object
 *       500:
 *         description: Error al obtener las llamadas
 */
router.get('/calls', 
  authenticateToken, // ✅ Esta línea debe estar SIN comentarios
  retellController.listCalls
);

/**
 * @swagger
 * /api/retell/calls/{callId}:
 *   get:
 *     summary: Obtiene los detalles de una llamada específica
 *     tags: [Retell]
 *     parameters:
 *       - in: path
 *         name: callId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la llamada
 *         example: "call_123abc"
 *     responses:
 *       200:
 *         description: Detalles de la llamada obtenidos correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     call:
 *                       $ref: '#/components/schemas/RetellCall'
 *       404:
 *         description: Llamada no encontrada
 *       500:
 *         description: Error al obtener la llamada
 */
router.get('/calls/:callId', 
  authenticateToken, // ✅ Descomentar esta línea
  // retellController.getCall
);

// =============================================================================
// GESTIÓN DE NÚMEROS TELEFÓNICOS
// =============================================================================

/**
 * @swagger
 * /api/retell/phone-numbers:
 *   get:
 *     summary: Obtiene la lista de números telefónicos del tenant
 *     tags: [Retell]
 *     responses:
 *       200:
 *         description: Lista de números telefónicos obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 metadata:
 *                   type: object
 *       500:
 *         description: Error al obtener los números telefónicos
 */
router.get('/phone-numbers', 
  authenticateToken, // ✅ Autenticación JWT requerida
  retellController.listPhoneNumbers
);

/**
 * @swagger
 * /api/retell/phone-numbers/{phoneNumber}:
 *   get:
 *     summary: Obtiene los detalles de un número telefónico específico
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: phoneNumber
 *         required: true
 *         schema:
 *           type: string
 *         description: Número telefónico
 *         example: "+1234567890"
 *     responses:
 *       200:
 *         description: Detalles del número telefónico obtenidos correctamente
 *       401:
 *         description: Token requerido
 *       404:
 *         description: Número telefónico no encontrado
 *       500:
 *         description: Error al obtener el número telefónico
 */
router.get('/phone-numbers/:phoneNumber', 
  authenticateToken, // ✅ Autenticación JWT requerida
  // retellController.getPhoneNumber
);

/**
 * @swagger
 * /api/retell/phone-numbers/{phoneNumber}:
 *   patch:
 *     summary: Actualiza un número telefónico
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: phoneNumber
 *         required: true
 *         schema:
 *           type: string
 *         description: Número telefónico a actualizar
 *         example: "+1234567890"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               inbound_agent_id:
 *                 type: string
 *                 description: ID del agente para llamadas entrantes
 *               outbound_agent_id:
 *                 type: string
 *                 description: ID del agente para llamadas salientes
 *               nickname:
 *                 type: string
 *                 description: Apodo del número telefónico
 *           examples:
 *             update_agents:
 *               summary: Actualizar agentes asignados
 *               value:
 *                 inbound_agent_id: "agent_123abc"
 *                 outbound_agent_id: "agent_456def"
 *             update_nickname:
 *               summary: Actualizar solo el nickname
 *               value:
 *                 nickname: "Línea de Soporte"
 *     responses:
 *       200:
 *         description: Número telefónico actualizado correctamente
 *       400:
 *         description: Datos de entrada inválidos
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       404:
 *         description: Número telefónico no encontrado
 *       500:
 *         description: Error al actualizar el número telefónico
 */
router.patch('/phone-numbers/:phoneNumber', 
  authenticateToken, // ✅ Autenticación JWT requerida
  requireAdmin, // ✅ Solo admins pueden actualizar números
  // validateMiddleware.validateUpdatePhoneNumber, // TODO: Implementar
  // retellController.updatePhoneNumber
);

/**
 * @swagger
 * /api/retell/phone-numbers/{phoneNumber}:
 *   delete:
 *     summary: Elimina un número telefónico
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: phoneNumber
 *         required: true
 *         schema:
 *           type: string
 *         description: Número telefónico a eliminar
 *         example: "+1234567890"
 *     responses:
 *       200:
 *         description: Número telefónico eliminado correctamente
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       404:
 *         description: Número telefónico no encontrado
 *       500:
 *         description: Error al eliminar el número telefónico
 */
router.delete('/phone-numbers/:phoneNumber', 
  authenticateToken, // ✅ Autenticación JWT requerida
  requireSuperAdmin, // ✅ Solo superadmins pueden eliminar números
  // retellController.deletePhoneNumber
);

// =============================================================================
// RUTAS ESPECÍFICAS PARA DESARROLLO/TESTING
// =============================================================================

// ✅ Solo en desarrollo (similar a whatsapp.chat.test.routes)
if (process.env.NODE_ENV === 'development') {
  
  /**
   * @swagger
   * /api/retell/test/ping:
   *   get:
   *     summary: Endpoint de prueba para verificar conectividad
   *     tags: [Retell]
   *     responses:
   *       200:
   *         description: Servicio respondiendo correctamente
   */
  router.get('/test/ping', (req, res) => {
    res.json({
      success: true,
      message: 'Retell service is responding',
      timestamp: Date.now(),
      environment: 'development'
    });
  });

  /**
   * @swagger
   * /api/retell/test/config:
   *   get:
   *     summary: Verificar configuración de Retell (solo desarrollo)
   *     tags: [Retell]
   */
  router.get('/test/config', (req, res) => {
    res.json({
      success: true,
      message: 'Configuración de Retell (desarrollo)',
      data: {
        hasApiKey: !!process.env.RETELL_API_KEY && process.env.RETELL_API_KEY !== 'rtk_tu_clave_api_aqui',
        hasLlmId: !!process.env.RETELL_LLM_ID,
        apiBase: process.env.RETELL_API_BASE || 'https://api.retellai.com',
        environment: process.env.NODE_ENV
      },
      timestamp: Date.now()
    });
  });

  console.log('⚠️ [DEV] Rutas de prueba Retell habilitadas');
}

// =============================================================================
// MANEJO DE ERRORES GLOBAL PARA RUTAS RETELL
// =============================================================================

// ✅ Error handler específico para rutas Retell (opcional)
router.use((err, req, res, next) => {
  console.error(`❌ [RetellRoutes] Error en ${req.method} ${req.originalUrl}:`, err);
  
  // Si ya se envió una respuesta, delegar al handler global
  if (res.headersSent) {
    return next(err);
  }
  
  // Errores específicos de Retell
  const isRetellError = err.message.includes('Retell') || err.message.includes('retell');
  
  if (isRetellError) {
    return res.status(503).json({
      success: false,
      error: 'Servicio Retell no disponible',
      message: err.message,
      code: 'RETELL_SERVICE_ERROR',
      timestamp: Date.now()
    });
  }
  
  // Delegar otros errores al handler global
  next(err);
});

module.exports = router;

// =============================================================================
// GESTIÓN DE CONVERSACIONES DE CHAT
// =============================================================================

/**
 * @swagger
 * /api/retell/chat:
 *   get:
 *     summary: Obtiene la lista de conversaciones de chat del tenant
 *     tags: [Retell]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Número máximo de conversaciones a retornar
 *     responses:
 *       200:
 *         description: Lista de conversaciones obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 metadata:
 *                   type: object
 *       500:
 *         description: Error al obtener las conversaciones
 */
router.get('/chat', 
  authenticateToken, // ✅ Autenticación JWT requerida
  retellController.listChat
);

/**
 * @swagger
 * /api/retell/chat/{conversationId}:
 *   get:
 *     summary: Obtiene los detalles de una conversación de chat específica
 *     tags: [Retell]
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la conversación de chat
 *         example: "conv_123abc"
 *     responses:
 *       200:
 *         description: Detalles de la conversación obtenidos correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     conversation:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         agent_id:
 *                           type: string
 *                         user_id:
 *                           type: string
 *                         messages:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               sender:
 *                                 type: string
 *                               content:
 *                                 type: string
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *       404:
 *         description: Conversación no encontrada
 *       500:
 *         description: Error al obtener la conversación
 */
// router.get('/chat/:conversationId', 
//   authenticateToken, // ✅ Autenticación JWT requerida
//   retellController.getChatConversation
// );

/**
 * @swagger
 * /api/retell/chat:
 *   post:
 *     summary: Crea una nueva conversación de chat
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               agent_id:
 *                 type: string
 *                 description: ID del agente a utilizar en la conversación
 *               user_id:
 *                 type: string
 *                 description: ID del usuario que inicia la conversación
 *               messages:
 *                 type: array
 *                 description: Mensajes iniciales de la conversación
 *                 items:
 *                   type: object
 *                   properties:
 *                     sender:
 *                       type: string
 *                       enum: [user, agent]
 *                     content:
 *                       type: string
 *             required:
 *               - agent_id
 *               - user_id
 *     responses:
 *       201:
 *         description: Conversación creada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     conversation:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         agent_id:
 *                           type: string
 *                         user_id:
 *                           type: string
 *                         messages:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               sender:
 *                                 type: string
 *                               content:
 *                                 type: string
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *       400:
 *         description: Datos de entrada inválidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       500:
 *         description: Error al crear la conversación
 */
// router.post('/chat',
//   authenticateToken, // ✅ Autenticación JWT requerida
//   retellController.createChatConversation
// );

/**
 * @swagger
 * /api/retell/chat/{conversationId}:
 *   patch:
 *     summary: Actualiza una conversación de chat
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la conversación a actualizar
 *         example: "conv_123abc"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               messages:
 *                 type: array
 *                 description: Mensajes actualizados de la conversación
 *                 items:
 *                   type: object
 *                   properties:
 *                     sender:
 *                       type: string
 *                       enum: [user, agent]
 *                     content:
 *                       type: string
 *             required:
 *               - messages
 *     responses:
 *       200:
 *         description: Conversación actualizada exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     conversation:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         agent_id:
 *                           type: string
 *                         user_id:
 *                           type: string
 *                         messages:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               sender:
 *                                 type: string
 *                               content:
 *                                 type: string
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *       400:
 *         description: Datos de entrada inválidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       404:
 *         description: Conversación no encontrada
 *       500:
 *         description: Error al actualizar la conversación
 */
router.patch('/chat/:conversationId', 
  authenticateToken, // ✅ Autenticación JWT requerida
  // retellController.updateChatConversation
);

/**
 * @swagger
 * /api/retell/chat/{conversationId}:
 *   delete:
 *     summary: Elimina una conversación de chat
 *     tags: [Retell]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de la conversación a eliminar
 *         example: "conv_123abc"
 *     responses:
 *       200:
 *         description: Conversación eliminada correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *       401:
 *         description: Token requerido
 *       403:
 *         description: Acceso denegado
 *       404:
 *         description: Conversación no encontrada
 *       500:
 *         description: Error al eliminar la conversación
 */
router.delete('/chat/:conversationId', 
  authenticateToken, // ✅ Autenticación JWT requerida
  // retellController.deleteChatConversation
);

/**
 * @swagger
 * /api/retell/concurrency:
 *   get:
 *     summary: Obtiene información de concurrencia del tenant
 *     tags: [Retell]
 *     responses:
 *       200:
 *         description: Información de concurrencia obtenida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     current_concurrency:
 *                       type: integer
 *                     concurrency_limit:
 *                       type: integer
 *                     base_concurrency:
 *                       type: integer
 *                     purchased_concurrency:
 *                       type: integer
 *                 metadata:
 *                   type: object
 *       500:
 *         description: Error al obtener información de concurrencia
 */
router.get('/concurrency', 
  authenticateToken, // ✅ Autenticación JWT requerida
  retellController.getConcurrency
);