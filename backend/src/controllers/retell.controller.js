// backend/src/controllers/retell.controller.js

const RetellService = require('../services/retell.service');
const { getSessionManager } = require('../services/session.manager');

/**
 * Controlador Multi-tenant para Retell.ai - Compatible con arquitectura WhatsApp
 * Integra con SessionManager, Socket.IO namespaces y autenticación JWT
 */

// ✅ Instancia global del servicio Retell (se inicializará en el primer uso)
let retellServiceInstance = null;

/**
 * Obtiene o inicializa la instancia del servicio Retell
 * Compatible con la arquitectura del SessionManager
 */
function getRetellService(io = null) {
  if (!retellServiceInstance) {
    const sessionManager = getSessionManager();
    retellServiceInstance = new RetellService(io, sessionManager);
  }
  return retellServiceInstance;
}

/**
 * Logging estructurado consistente con whatsappController
 */
function _log(level = 'info', message, data = null) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level.toUpperCase()}] [RetellController]`;
  
  const logFunction = {
    'error': console.error,
    'warn': console.warn,
    'info': console.log,
    'debug': console.log
  }[level] || console.log;
  
  if (data) {
    logFunction(`${prefix} ${message}`, data);
  } else {
    logFunction(`${prefix} ${message}`);
  }
}

/**
 * Extrae tenantId desde la request (compatible con tu middleware de autenticación)
 */
function extractTenantId(req) {
  // Prioridad de extracción:
  // 1. Desde JWT payload (req.user.tenantId desde tu authenticateToken)
  // 2. Desde JWT payload alternativo (req.user.tenant_id)  
  // 3. Desde params para rutas tenant-specific
  // 4. Desde query params
  // 5. Desde headers
  // 6. Default temporal para desarrollo
  
  return req.user?.tenantId ||
         req.user?.tenant_id ||
         req.user?.id || // En caso de que el tenantId sea el mismo que el user id
         req.params.tenantId ||
         req.query.tenantId ||
         req.headers['x-tenant-id'] ||
         'default-tenant'; // ✅ Valor temporal para desarrollo
}

/**
 * Manejo estandardizado de errores compatible con tu arquitectura
 */
function handleControllerError(error, operation, req, res, tenantId = null) {
  const errorData = {
    operation,
    tenantId: tenantId || extractTenantId(req),
    url: req.originalUrl,
    method: req.method,
    userAgent: req.headers['user-agent'],
    timestamp: Date.now()
  };

  _log('error', `Error en ${operation}`, {
    ...errorData,
    error: error.message,
    stack: error.stack
  });

  // ✅ Códigos HTTP específicos basados en tipo de error
  let statusCode = 500;
  let errorCode = 'INTERNAL_ERROR';
  
  if (error.message.includes('API key') || error.message.includes('inválida') || error.message.includes('expirada')) {
    statusCode = 401;
    errorCode = 'INVALID_API_KEY';
  } else if (error.message.includes('Acceso denegado')) {
    statusCode = 403;
    errorCode = 'ACCESS_DENIED';
  } else if (error.message.includes('no encontrado')) {
    statusCode = 404;
    errorCode = 'NOT_FOUND';
  } else if (error.message.includes('rate limit')) {
    statusCode = 429;
    errorCode = 'RATE_LIMIT_EXCEEDED';
  } else if (error.message.includes('conexión') || error.message.includes('timeout')) {
    statusCode = 503;
    errorCode = 'SERVICE_UNAVAILABLE';
  } else if (error.message.includes('requerido') || error.message.includes('inválido')) {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
  }

  return res.status(statusCode).json({
    success: false,
    error: error.message,
    code: errorCode,
    operation,
    data: null,
    timestamp: Date.now()
  });
}

const retellController = {

  // =============================================================================
  // ENDPOINTS GLOBALES Y DE SALUD
  // =============================================================================

  /**
   * GET /retell/health - Verificación de salud del servicio Retell
   * Compatible con el patrón de healthcheck de WhatsApp
   */
  getHealth: async (req, res) => {
    const operation = 'getHealth';
    const tenantId = extractTenantId(req);
    
    try {
      _log('info', 'Verificando salud del servicio Retell', { tenantId });
      
      const retellService = getRetellService(req.io);
      const healthStatus = await retellService.checkHealth(tenantId);
      
      const isHealthy = healthStatus.hasApiKey && healthStatus.apiConnectivity;
      
      _log('info', 'Verificación de salud completada', { 
        tenantId, 
        isHealthy,
        hasApiKey: healthStatus.hasApiKey,
        apiConnectivity: healthStatus.apiConnectivity
      });
      
      return res.status(isHealthy ? 200 : 503).json({
        success: isHealthy,
        message: isHealthy ? 'Servicio Retell operativo' : 'Servicio Retell con problemas',
        data: {
          ...healthStatus,
          status: isHealthy ? 'healthy' : 'unhealthy'
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * GET /retell/status - Estado general del servicio (similar a getServerStatus de WhatsApp)
   */
  getServiceStatus: async (req, res) => {
    const operation = 'getServiceStatus';
    
    try {
      _log('info', 'Obteniendo estado general del servicio Retell');
      
      const retellService = getRetellService(req.io);
      
      // ✅ Información del servicio
      const serviceInfo = {
        serviceName: 'Retell.ai Integration',
        version: process.env.APP_VERSION || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        apiBase: process.env.RETELL_API_BASE || 'https://api.retellai.com',
        hasApiKey: !!process.env.RETELL_API_KEY && process.env.RETELL_API_KEY !== 'rtk_tu_clave_api_aqui',
        hasLlmId: !!process.env.RETELL_LLM_ID,
        timestamp: Date.now(),
        serverInfo: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          nodeVersion: process.version
        }
      };
      
      _log('info', 'Estado del servicio obtenido exitosamente', {
        hasApiKey: serviceInfo.hasApiKey,
        environment: serviceInfo.environment
      });
      
      return res.json({
        success: true,
        message: 'Estado del servicio Retell.ai',
        data: serviceInfo
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res);
    }
  },

  // =============================================================================
  // GESTIÓN DE AGENTES
  // =============================================================================

  /**
   * GET /retell/agents - Listar agentes de voz
   * Equivalente a getChats en WhatsApp controller
   */
  listAgents: async (req, res) => {
    const operation = 'listAgents';
    const tenantId = extractTenantId(req);
    
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 100);
      
      _log('info', `Obteniendo lista de agentes para tenant ${tenantId}`, { 
        limit,
        operation 
      });
      
      const retellService = getRetellService(req.io);
      const agents = await retellService.listAgents(tenantId, limit);
      
      _log('info', `Agentes obtenidos exitosamente para tenant ${tenantId}`, {
        count: Array.isArray(agents) ? agents.length : 'unknown',
        tenantId
      });
      
      return res.json({
        success: true,
        message: `${Array.isArray(agents) ? agents.length : 0} agentes obtenidos exitosamente`,
        data: agents,
        metadata: {
          tenantId,
          count: Array.isArray(agents) ? agents.length : 0,
          limit,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * POST /retell/agents - Crear nuevo agente
   * Equivalente a sendMessage en WhatsApp controller
   */
  createAgent: async (req, res) => {
    const operation = 'createAgent';
    const tenantId = extractTenantId(req);
    
    try {
      const agentData = req.body;
      
      _log('info', `Creando nuevo agente para tenant ${tenantId}`, {
        agentName: agentData.agent_name,
        voiceId: agentData.voice_id,
        tenantId,
        operation
      });
      
      // ✅ Validación de entrada (similar a sendMessage validation)
      if (!agentData.voice_id) {
        return res.status(400).json({
          success: false,
          error: 'Campos requeridos faltantes',
          message: 'El campo "voice_id" es obligatorio',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      if (agentData.agent_name && typeof agentData.agent_name !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Datos inválidos',
          message: 'El campo "agent_name" debe ser una cadena de texto',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      const retellService = getRetellService(req.io);
      const createdAgent = await retellService.createAgent(agentData, tenantId);
      
      _log('info', `Agente creado exitosamente para tenant ${tenantId}`, {
        agentId: createdAgent.agent_id,
        agentName: createdAgent.agent_name,
        tenantId
      });
      
      return res.status(201).json({
        success: true,
        message: 'Agente creado exitosamente',
        data: {
          agent: createdAgent,
          tenantId,
          operation: 'create',
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * DELETE /retell/agents/:agentId - Eliminar agente
   */
  deleteAgent: async (req, res) => {
    const operation = 'deleteAgent';
    const tenantId = extractTenantId(req);
    const { agentId } = req.params;
    
    try {
      if (!agentId || agentId.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'ID de agente requerido',
          message: 'El parámetro "agentId" es obligatorio',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      _log('info', `Eliminando agente ${agentId} para tenant ${tenantId}`, {
        agentId,
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      const result = await retellService.deleteAgent(agentId, tenantId);
      
      _log('info', `Agente ${agentId} eliminado exitosamente`, {
        agentId,
        tenantId
      });
      
      return res.json({
        success: true,
        message: 'Agente eliminado exitosamente',
        data: {
          agentId,
          tenantId,
          operation: 'delete',
          result,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  // =============================================================================
  // GESTIÓN DE LLAMADAS
  // =============================================================================

  /**
   * GET /retell/calls - Listar historial de llamadas
   */
  listCalls: async (req, res) => {
    const operation = 'listCalls';
    const tenantId = extractTenantId(req);
    
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 100);
      
      _log('info', `Obteniendo historial de llamadas para tenant ${tenantId}`, {
        limit,
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      const calls = await retellService.listCalls(tenantId, limit);
      
      _log('info', `Llamadas obtenidas exitosamente para tenant ${tenantId}`, {
        count: Array.isArray(calls) ? calls.length : 'unknown',
        tenantId
      });
      
      return res.json({
        success: true,
        message: `${Array.isArray(calls) ? calls.length : 0} llamadas obtenidas exitosamente`,
        data: calls,
        metadata: {
          tenantId,
          count: Array.isArray(calls) ? calls.length : 0,
          limit,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * GET /retell/calls/:callId - Obtener detalles de llamada específica
   */
  getCall: async (req, res) => {
    const operation = 'getCall';
    const tenantId = extractTenantId(req);
    const { callId } = req.params;
    
    try {
      if (!callId || callId.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'ID de llamada requerido',
          message: 'El parámetro "callId" es obligatorio',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      _log('info', `Obteniendo detalles de llamada ${callId} para tenant ${tenantId}`, {
        callId,
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      const callDetails = await retellService.getCall(callId, tenantId);
      
      _log('info', `Detalles de llamada ${callId} obtenidos exitosamente`, {
        callId,
        tenantId,
        duration: callDetails.duration
      });
      
      return res.json({
        success: true,
        message: 'Detalles de llamada obtenidos exitosamente',
        data: {
          call: callDetails,
          tenantId,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  // =============================================================================
  // GESTIÓN DE NÚMEROS TELEFÓNICOS
  // =============================================================================

  /**
   * GET /retell/phone-numbers - Listar números telefónicos
   */
  listPhoneNumbers: async (req, res) => {
    const operation = 'listPhoneNumbers';
    const tenantId = extractTenantId(req);
    
    try {
      _log('info', `Obteniendo números telefónicos para tenant ${tenantId}`, {
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      const phoneNumbers = await retellService.listPhoneNumbers(tenantId);
      
      _log('info', `Números telefónicos obtenidos exitosamente para tenant ${tenantId}`, {
        count: Array.isArray(phoneNumbers) ? phoneNumbers.length : 'unknown',
        tenantId
      });
      
      return res.json({
        success: true,
        message: `${Array.isArray(phoneNumbers) ? phoneNumbers.length : 0} números telefónicos obtenidos`,
        data: phoneNumbers,
        metadata: {
          tenantId,
          count: Array.isArray(phoneNumbers) ? phoneNumbers.length : 0,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * GET /retell/phone-numbers/:phoneNumber - Obtener detalles de número específico
   */
  getPhoneNumber: async (req, res) => {
    const operation = 'getPhoneNumber';
    const tenantId = extractTenantId(req);
    const { phoneNumber } = req.params;
    
    try {
      if (!phoneNumber || phoneNumber.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Número telefónico requerido',
          message: 'El parámetro "phoneNumber" es obligatorio',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      _log('info', `Obteniendo detalles de número ${phoneNumber} para tenant ${tenantId}`, {
        phoneNumber,
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      
      // ✅ Verificar si el método existe (similar a verificación de getChatMessages)
      if (typeof retellService.getPhoneNumber !== 'function') {
        _log('error', 'Método getPhoneNumber no disponible', { tenantId });
        return res.status(500).json({
          success: false,
          error: 'Método no disponible',
          message: 'getPhoneNumber no está implementado en el servicio',
          code: 'METHOD_NOT_AVAILABLE',
          data: null
        });
      }
      
      const phoneDetails = await retellService.getPhoneNumber(phoneNumber, tenantId);
      
      _log('info', `Detalles de número ${phoneNumber} obtenidos exitosamente`, {
        phoneNumber,
        tenantId
      });
      
      return res.json({
        success: true,
        message: 'Detalles de número telefónico obtenidos exitosamente',
        data: {
          phoneNumber: phoneDetails,
          tenantId,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * PATCH /retell/phone-numbers/:phoneNumber - Actualizar número telefónico
   */
  updatePhoneNumber: async (req, res) => {
    const operation = 'updatePhoneNumber';
    const tenantId = extractTenantId(req);
    const { phoneNumber } = req.params;
    const updateData = req.body;
    
    try {
      if (!phoneNumber || phoneNumber.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Número telefónico requerido',
          message: 'El parámetro "phoneNumber" es obligatorio',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      if (!updateData || Object.keys(updateData).length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Datos de actualización requeridos',
          message: 'Se requieren datos para actualizar el número telefónico',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      _log('info', `Actualizando número ${phoneNumber} para tenant ${tenantId}`, {
        phoneNumber,
        tenantId,
        updateFields: Object.keys(updateData),
        operation
      });
      
      const retellService = getRetellService(req.io);
      const updatedPhone = await retellService.updatePhoneNumber(phoneNumber, updateData, tenantId);
      
      _log('info', `Número ${phoneNumber} actualizado exitosamente`, {
        phoneNumber,
        tenantId
      });
      
      return res.json({
        success: true,
        message: 'Número telefónico actualizado exitosamente',
        data: {
          phoneNumber: updatedPhone,
          tenantId,
          operation: 'update',
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * DELETE /retell/phone-numbers/:phoneNumber - Eliminar número telefónico
   */
  deletePhoneNumber: async (req, res) => {
    const operation = 'deletePhoneNumber';
    const tenantId = extractTenantId(req);
    const { phoneNumber } = req.params;
    
    try {
      if (!phoneNumber || phoneNumber.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Número telefónico requerido',
          message: 'El parámetro "phoneNumber" es obligatorio',
          code: 'VALIDATION_ERROR',
          data: null
        });
      }
      
      _log('info', `Eliminando número ${phoneNumber} para tenant ${tenantId}`, {
        phoneNumber,
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      
      // ✅ Verificar si el método existe
      if (typeof retellService.deletePhoneNumber !== 'function') {
        return res.status(500).json({
          success: false,
          error: 'Método no disponible',
          message: 'deletePhoneNumber no está implementado en el servicio',
          code: 'METHOD_NOT_AVAILABLE',
          data: null
        });
      }
      
      const result = await retellService.deletePhoneNumber(phoneNumber, tenantId);
      
      _log('info', `Número ${phoneNumber} eliminado exitosamente`, {
        phoneNumber,
        tenantId
      });
      
      return res.json({
        success: true,
        message: 'Número telefónico eliminado exitosamente',
        data: {
          phoneNumber,
          tenantId,
          operation: 'delete',
          result,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  // =============================================================================
  // ENDPOINTS ESPECÍFICOS PARA MÉTRICAS Y DEBUGGING
  // =============================================================================

  /**
   * GET /retell/metrics - Métricas del servicio Retell (similar a getSessionMetrics)
   */
  getMetrics: async (req, res) => {
    const operation = 'getMetrics';
    const tenantId = extractTenantId(req);
    
    try {
      _log('info', `Obteniendo métricas de Retell para tenant ${tenantId}`, {
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      
      // ✅ Obtener datos para calcular métricas
      const [agents, calls] = await Promise.allSettled([
        retellService.listAgents(tenantId, 100),
        retellService.listCalls(tenantId, 100)
      ]);
      
      const agentsData = agents.status === 'fulfilled' ? agents.value : [];
      const callsData = calls.status === 'fulfilled' ? calls.value : [];
      
      const metrics = {
        totalAgents: Array.isArray(agentsData) ? agentsData.length : 0,
        totalCalls: Array.isArray(callsData) ? callsData.length : 0,
        // ✅ Métricas adicionales si los datos están disponibles
        callsToday: Array.isArray(callsData) ? 
          callsData.filter(call => {
            const today = new Date().toDateString();
            const callDate = new Date(call.created_at || call.timestamp).toDateString();
            return callDate === today;
          }).length : 0,
        activeAgents: Array.isArray(agentsData) ? 
          agentsData.filter(agent => agent.status === 'active' || !agent.status).length : 0
      };
      
      _log('info', `Métricas calculadas para tenant ${tenantId}`, {
        tenantId,
        metrics
      });
      
      return res.json({
        success: true,
        message: 'Métricas del servicio Retell obtenidas',
        data: {
          tenantId,
          metrics,
          serviceInfo: {
            hasApiKey: !!process.env.RETELL_API_KEY,
            hasLlmId: !!process.env.RETELL_LLM_ID,
            apiBase: process.env.RETELL_API_BASE || 'https://api.retellai.com'
          },
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  // =============================================================================
  // ENDPOINT PARA INICIALIZACIÓN DEL SERVICIO (equivalente a startSession)
  // =============================================================================

  /**
   * POST /retell/initialize - Inicializar servicio Retell para tenant
   */
  initializeService: async (req, res) => {
    const operation = 'initializeService';
    const tenantId = extractTenantId(req);
    
    try {
      _log('info', `Inicializando servicio Retell para tenant ${tenantId}`, {
        tenantId,
        operation
      });
      
      // ✅ Obtener/crear instancia del servicio
      const retellService = getRetellService(req.io);
      
      // ✅ Verificar que la configuración es válida
      const healthCheck = await retellService.checkHealth(tenantId);
      
      if (!healthCheck.hasApiKey) {
        return res.status(400).json({
          success: false,
          error: 'Configuración inválida',
          message: 'API key de Retell.ai no está configurada correctamente',
          code: 'INVALID_CONFIG',
          data: healthCheck
        });
      }
      
      _log('info', `Servicio Retell inicializado exitosamente para tenant ${tenantId}`, {
        tenantId,
        apiConnectivity: healthCheck.apiConnectivity
      });
      
      return res.json({
        success: true,
        message: `Servicio Retell inicializado para tenant ${tenantId}`,
        data: {
          tenantId,
          status: 'initialized',
          health: healthCheck,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  // ============================================================================
  // AÑADIR DENTRO DEL OBJETO retellController, DESPUÉS DE initializeService
  // ============================================================================

  /**
   * GET /retell/agent/:agentId - Obtener detalles de un agente específico
   * Formateado para mostrar en el dashboard admin
   */
  getAgentDetails: async (req, res) => {
    const operation = 'getAgentDetails';
    const tenantId = extractTenantId(req);
    const { agentId } = req.params;
    
    try {
      if (!agentId || agentId.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'agentId es requerido y no puede estar vacío',
          data: null
        });
      }

      _log('info', `Obteniendo detalles del agente ${agentId} para tenant ${tenantId}`, { 
        agentId,
        tenantId,
        operation 
      });
      
      const retellService = getRetellService(req.io);
      const agentDetails = await retellService.getAgentDetails(agentId, tenantId);
      
      // ✅ Filtrar datos técnicos según rol del usuario
      const userRole = req.user?.role || 'user';
      let responseData = { ...agentDetails };
      
      // Solo super-admin puede ver configuración técnica
      if (userRole !== 'superadmin') {
        delete responseData.technical;
        _log('debug', `Datos técnicos filtrados para usuario ${userRole}`, { 
          tenantId, 
          agentId,
          userRole 
        });
      }
      
      _log('info', `Detalles del agente ${agentId} obtenidos exitosamente`, {
        tenantId,
        agentId,
        agentName: agentDetails.basic?.name,
        userRole,
        hasTechnicalData: !!responseData.technical
      });
      
      return res.json({
        success: true,
        message: `Detalles del agente obtenidos exitosamente`,
        data: responseData,
        metadata: {
          tenantId,
          agentId,
          userRole,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * GET /retell/chat - Listar conversaciones de chat
   */
  listChat: async (req, res) => {
    const operation = 'listChat';
    const tenantId = extractTenantId(req);
    
    try {
      const limit = Math.min(parseInt(req.query.limit) || 50, 100);
      
      _log('info', `Obteniendo conversaciones de chat para tenant ${tenantId}`, {
        limit,
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      const chats = await retellService.listChat(tenantId, limit);
      
      _log('info', `Conversaciones de chat obtenidas exitosamente para tenant ${tenantId}`, {
        count: Array.isArray(chats) ? chats.length : 'unknown',
        tenantId
      });
      
      return res.json({
        success: true,
        message: `${Array.isArray(chats) ? chats.length : 0} conversaciones de chat obtenidas`,
        data: chats,
        metadata: {
          tenantId,
          count: Array.isArray(chats) ? chats.length : 0,
          limit,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },

  /**
   * GET /retell/concurrency - Obtener información de concurrencia
   */
  getConcurrency: async (req, res) => {
    const operation = 'getConcurrency';
    const tenantId = extractTenantId(req);
    
    try {
      _log('info', `Obteniendo información de concurrencia para tenant ${tenantId}`, {
        tenantId,
        operation
      });
      
      const retellService = getRetellService(req.io);
      const concurrencyData = await retellService.getConcurrency(tenantId);
      
      _log('info', `Información de concurrencia obtenida exitosamente para tenant ${tenantId}`, {
        currentConcurrency: concurrencyData.current_concurrency,
        concurrencyLimit: concurrencyData.concurrency_limit,
        tenantId
      });
      
      return res.json({
        success: true,
        message: 'Información de concurrencia obtenida exitosamente',
        data: concurrencyData,
        metadata: {
          tenantId,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return handleControllerError(error, operation, req, res, tenantId);
    }
  },
};

module.exports = retellController;