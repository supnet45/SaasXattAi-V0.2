const { getSessionManager } = require('../services/session.manager');

/**
 * Controlador Multi-tenant para WhatsApp - REFACTORIZADO
 * Compatible con WhatsAppService mejorado y ChatInterface
 */
const whatsappController = {
  /**
   * GET /sessions/:sessionId/contacts - Obtener lista de contactos capturados
   * ✅ NUEVO: Para la pestaña de contactos en el frontend
   */
  getContacts: async (req, res) => {
    const { sessionId } = req.params;
    const { search = '', limit = 50, offset = 0 } = req.query;

    try {
      console.log(`📱 [WhatsAppController] Obteniendo contactos para sessionId: ${sessionId}`);

      const sessionManager = getSessionManager();
      const statisticsService = sessionManager.getStatisticsService(sessionId);

      if (!statisticsService) {
        console.log(`❌ [WhatsAppController] Statistics service no encontrado para sesión ${sessionId}`);
        return res.status(404).json({
          success: false,
          error: "Statistics service no disponible",
          message: "El servicio de estadísticas no está configurado para esta sesión",
          data: []
        });
      }

      // Llamar al método getContacts del statistics service
      const contacts = await statisticsService.getContacts({
        search: search.trim(),
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      console.log(`✅ [WhatsAppController] Contactos obtenidos para sesión ${sessionId}: ${contacts.length} contactos`);

      return res.json({
        success: true,
        message: `${contacts.length} contactos obtenidos exitosamente`,
        data: contacts,
        metadata: {
          sessionId,
          total: contacts.length,
          limit: parseInt(limit),
          offset: parseInt(offset),
          search: search,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo contactos para sesión ${sessionId}:`, error);
      
      return res.status(500).json({
        success: false,
        error: "Error obteniendo contactos",
        message: error.message,
        data: [],
        metadata: {
          sessionId,
          timestamp: Date.now()
        }
      });
    }
  },
  
  /**
   * GET /sessions/:sessionId/contacts/:contactId - Obtener detalle de contacto específico
   * ✅ NUEVO: Para el modal de ficha de contacto
   */
  getContactDetail: async (req, res) => {
    const { sessionId, contactId } = req.params;

    try {
      console.log(`👤 [WhatsAppController] Obteniendo detalle de contacto ${contactId} para sessionId: ${sessionId}`);

      const sessionManager = getSessionManager();
      const statisticsService = sessionManager.getStatisticsService(sessionId);

      if (!statisticsService) {
        console.log(`❌ [WhatsAppController] Statistics service no encontrado para sesión ${sessionId}`);
        return res.status(404).json({
          success: false,
          error: "Statistics service no disponible",
          message: "El servicio de estadísticas no está configurado para esta sesión",
          data: null
        });
      }

      // Validar contactId
      const contactIdNum = parseInt(contactId);
      if (isNaN(contactIdNum) || contactIdNum <= 0) {
        return res.status(400).json({
          success: false,
          error: "ID de contacto inválido",
          message: "El ID del contacto debe ser un número positivo",
          data: null
        });
      }

      // Obtener detalle del contacto
      const contactDetail = await statisticsService.getContactDetail(contactIdNum);

      if (!contactDetail) {
        console.log(`❌ [WhatsAppController] Contacto ${contactId} no encontrado para sesión ${sessionId}`);
        return res.status(404).json({
          success: false,
          error: "Contacto no encontrado",
          message: `El contacto con ID ${contactId} no existe o no pertenece a este tenant`,
          data: null
        });
      }

      console.log(`✅ [WhatsAppController] Detalle de contacto ${contactId} obtenido exitosamente`);

      return res.json({
        success: true,
        message: "Detalle de contacto obtenido exitosamente",
        data: contactDetail,
        metadata: {
          sessionId,
          contactId: contactIdNum,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo detalle de contacto ${contactId}:`, error);
      
      return res.status(500).json({
        success: false,
        error: "Error obteniendo detalle del contacto",
        message: error.message,
        data: null,
        metadata: {
          sessionId,
          contactId,
          timestamp: Date.now()
        }
      });
    }
  },
  
  // =============================================================================
  // ENDPOINTS GLOBALES
  // =============================================================================
  
  /**
   * GET /status - Estado general del SessionManager
   * ✅ MEJORADO: Con más información y métricas
   */
  getServerStatus: async (req, res) => {
    try {
      const sessionManager = getSessionManager();
      const allSessions = sessionManager.getAllSessions();
      
      const sessionsStatus = {};
      let connectedCount = 0;
      let authenticatedCount = 0;
      let readyCount = 0;
      
      for (const [sessionId, session] of allSessions.entries()) {
        const isConnected = session.isConnected();
        const isReady = session.isReady;
        const isAuthenticated = session.isAuthenticated;
        
        if (isConnected) connectedCount++;
        if (isAuthenticated) authenticatedCount++;
        if (isReady) readyCount++;
        
        sessionsStatus[sessionId] = {
          isConnected,
          isReady,
          isAuthenticated,
          hasClient: !!session.getClient(),
          // ✅ NUEVO: Información adicional para debugging
          lastActivity: Date.now(), // Podrías implementar esto en el service
          status: isConnected ? 'connected' : (isAuthenticated ? 'authenticated' : 'disconnected')
        };
      }
      
      return res.json({
        success: true,
        message: "Estado del servidor WhatsApp Multi-tenant",
        data: {
          totalSessions: allSessions.size,
          connectedSessions: connectedCount,
          authenticatedSessions: authenticatedCount,
          readySessions: readyCount,
          sessions: sessionsStatus,
          timestamp: Date.now(),
          // ✅ NUEVO: Métricas del servidor
          serverInfo: {
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            nodeVersion: process.version
          }
        }
      });
    } catch (error) {
      console.error("❌ [WhatsAppController] Error en getServerStatus:", error);
      return res.status(503).json({
        success: false,
        error: "Error verificando estado del servidor",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * ✅ NUEVO: GET /health - Health check específico
   */
  getHealthStatus: async (req, res) => {
    try {
      const sessionManager = getSessionManager();
      const allSessions = sessionManager.getAllSessions();
      const connectedSessions = Array.from(allSessions.values()).filter(s => s.isConnected());
      
      const isHealthy = allSessions.size > 0 && connectedSessions.length > 0;
      
      return res.status(isHealthy ? 200 : 503).json({
        success: isHealthy,
        status: isHealthy ? 'healthy' : 'unhealthy',
        data: {
          totalSessions: allSessions.size,
          connectedSessions: connectedSessions.length,
          timestamp: Date.now()
        }
      });
    } catch (error) {
      return res.status(503).json({
        success: false,
        status: 'error',
        error: error.message
      });
    }
  },

  // =============================================================================
  // ENDPOINTS DE GESTIÓN DE SESIONES
  // =============================================================================

  /**
   * POST /sessions/:sessionId/start - Iniciar sesión
   * ✅ MEJORADO: Con mejor manejo de estados y logging
   */
  startSession: async (req, res) => {
    const { sessionId } = req.params;
    const userId = req.user?.id;

    try {
      console.log(`🚀 [WhatsAppController] Iniciando sesión para sessionId: ${sessionId}, userId: ${userId}`);
      
      if (!sessionId || sessionId.trim() === '') {
        return res.status(400).json({
          success: false,
          error: "sessionId es requerido y no puede estar vacío",
          data: null
        });
      }

      if (!userId) {
        console.error(`❌ [WhatsAppController] No se encontró userId en req.user para sesión ${sessionId}`);
        return res.status(401).json({
          success: false,
          error: "Usuario no autenticado",
          message: "Se requiere un usuario autenticado para iniciar la sesión",
          data: null
        });
      }

      const sessionManager = getSessionManager();
      
      const existingSession = sessionManager.getSession(sessionId);
      if (existingSession && existingSession.isConnected()) {
        console.log(`🔍 [WhatsAppController] Sesión ${sessionId} ya existe:`, {
          isConnected: existingSession.isConnected(),
          isReady: existingSession.isReady,
          isAuthenticated: existingSession.isAuthenticated,
          userId
        });
        return res.json({
          success: true,
          message: `Sesión ${sessionId} ya está conectada y operativa`,
          data: {
            sessionId,
            userId,
            status: 'connected',
            isConnected: existingSession.isConnected(),
            isReady: existingSession.isReady,
            isAuthenticated: existingSession.isAuthenticated,
            alreadyConnected: true,
            timestamp: Date.now()
          }
        });
      }

      console.log(`⚡ [WhatsAppController] Iniciando/reiniciando sesión ${sessionId} para userId: ${userId}`);
      const session = await sessionManager.startSession(sessionId, userId);
      
      console.log(`✅ [WhatsAppController] Sesión ${sessionId} iniciada exitosamente para userId: ${userId}`);
      
      return res.json({
        success: true,
        message: `Sesión ${sessionId} iniciada. ${session.isConnected() ? 'Ya conectada' : 'Esperando autenticación'}`,
        data: {
          sessionId,
          userId,
          status: session.isConnected() ? 'connected' : 'pending',
          isConnected: session.isConnected(),
          isReady: session.isReady,
          isAuthenticated: session.isAuthenticated,
          alreadyConnected: false,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error iniciando sesión ${sessionId} para userId: ${userId}:`, error);
      return res.status(500).json({
        success: false,
        error: "Error iniciando sesión de WhatsApp",
        message: error.message,
        data: {
          sessionId,
          userId,
          status: 'error',
          timestamp: Date.now()
        }
      });
    }
  },

  /**
   * ✅ NUEVO: POST /sessions/:sessionId/restart - Reiniciar sesión forzadamente
   */
  restartSession: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      console.log(`🔄 [WhatsAppController] Reiniciando sesión forzadamente: ${sessionId}`);
      
      const sessionManager = getSessionManager();
      
      // Detener sesión existente si existe
      try {
        await sessionManager.stopSession(sessionId);
        console.log(`🛑 [WhatsAppController] Sesión ${sessionId} detenida antes del reinicio`);
      } catch (stopError) {
        console.warn(`⚠️ [WhatsAppController] Error deteniendo sesión ${sessionId} (continuando):`, stopError.message);
      }
      
      // Esperar un momento antes de reiniciar
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Iniciar nueva sesión
      const session = await sessionManager.startSession(sessionId);
      
      console.log(`✅ [WhatsAppController] Sesión ${sessionId} reiniciada exitosamente`);
      
      return res.json({
        success: true,
        message: `Sesión ${sessionId} reiniciada exitosamente`,
        data: {
          sessionId,
          status: 'restarted',
          isConnected: session.isConnected(),
          isReady: session.isReady,
          isAuthenticated: session.isAuthenticated,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error reiniciando sesión ${sessionId}:`, error);
      return res.status(500).json({
        success: false,
        error: "Error reiniciando sesión",
        message: error.message,
        data: {
          sessionId,
          status: 'restart_failed',
          timestamp: Date.now()
        }
      });
    }
  },

  /**
   * GET /sessions/:sessionId/status - Estado de sesión específica
   * ✅ MEJORADO: Con información más detallada y estados consistentes
   */
  getSessionStatus: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      console.log(`📊 [WhatsAppController] Verificando estado para sessionId: ${sessionId}`);
      
      const sessionManager = getSessionManager();
      const session = sessionManager.getSession(sessionId);
      
      if (!session) {
        console.log(`❌ [WhatsAppController] Sesión ${sessionId} no encontrada`);
        return res.json({
          success: true,
          message: `Sesión ${sessionId} no encontrada`,
          data: {
            sessionId,
            status: 'not_found',
            exists: false,
            isConnected: false,
            isReady: false,
            isAuthenticated: false,
            timestamp: Date.now()
          }
        });
      }

      const isConnected = session.isConnected();
      const isReady = session.isReady;
      const isAuthenticated = session.isAuthenticated;
      const hasClient = !!session.getClient();
      
      // ✅ MEJORADO: Lógica de estado más precisa
      let status = 'disconnected';
      let message = 'WhatsApp no está conectado';
      
      if (isConnected && isReady && isAuthenticated) {
        status = 'ready';
        message = 'WhatsApp conectado y listo';
      } else if (isAuthenticated && !isReady) {
        status = 'authenticated';
        message = 'WhatsApp autenticado, finalizando inicialización';
      } else if (hasClient && !isAuthenticated) {
        status = 'pending';
        message = 'WhatsApp inicializando, esperando autenticación';
      } else if (hasClient) {
        status = 'connecting';
        message = 'WhatsApp conectando';
      }
      
      console.log(`📊 [WhatsAppController] Estado de sesión ${sessionId}: ${status}`);
      
      return res.json({
        success: true,
        message: message,
        data: { 
          sessionId,
          status,
          isConnected,
          isReady,
          isAuthenticated,
          hasClient,
          timestamp: Date.now(),
          // ✅ NUEVO: Información adicional para debugging
          details: {
            clientInfo: hasClient && session.getClient()?.info ? {
              platform: session.getClient().info.platform,
              pushname: session.getClient().info.pushname
            } : null
          }
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error verificando estado de sesión ${sessionId}:`, error);
      return res.status(500).json({
        success: false,
        error: "Error verificando estado de la sesión",
        message: error.message,
        data: {
          sessionId,
          status: 'error',
          timestamp: Date.now()
        }
      });
    }
  },

  /**
   * ✅ NUEVO: GET /sessions/:sessionId/quick-status - Estado rápido sin detalles
   */
  getQuickStatus: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const sessionManager = getSessionManager();
      const session = sessionManager.getSession(sessionId);
      
      const status = session ? (session.isConnected() ? 'connected' : 'disconnected') : 'not_found';
      
      return res.json({
        success: true,
        data: {
          sessionId,
          status,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        error: error.message,
        data: { sessionId, status: 'error' }
      });
    }
  },

  // =============================================================================
  // ENDPOINTS QUE USAN sessionMiddleware (req.session disponible)
  // =============================================================================

  /**
   * POST /sessions/:sessionId/qr - Generar QR
   * ✅ MEJORADO: Con mejor manejo de estados
   */
  requestQr: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      
      console.log(`📱 [WhatsAppController] Solicitud de QR para sesión ${sessionId}`);
      
      if (session.isConnected()) {
        return res.json({
          success: true,
          message: "Sesión ya está conectada, no se necesita QR",
          data: {
            sessionId,
            status: 'already_connected',
            needsQr: false
          }
        });
      }
      
      session.log('Solicitud de QR recibida desde el endpoint. El QR se enviará por WebSocket si es necesario.', 'info');
      
      return res.json({ 
        success: true,
        message: "Solicitud de QR procesada. El código se enviará vía WebSocket cuando esté disponible",
        data: { 
          sessionId,
          status: 'qr_requested',
          needsQr: true,
          message: "El código QR se enviará via WebSocket"
        } 
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error en requestQr para ${sessionId}:`, error);
      return res.status(500).json({ 
        success: false,
        error: "Error procesando solicitud de QR",
        message: error.message
      });
    }
  },

  /**
   * GET /sessions/:sessionId/profile - Obtener perfil
   * ✅ MEJORADO: Con mejor manejo de errores y códigos específicos
   */
  getProfile: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      
      console.log(`👤 [WhatsAppController] Obteniendo perfil para sesión ${sessionId}`);
      
      // ✅ NUEVA: Verificación previa del estado
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: "Sesión no está conectada",
          code: "SESSION_NOT_CONNECTED",
          data: {
            sessionId,
            isConnected: session.isConnected(),
            isReady: session.isReady,
            isAuthenticated: session.isAuthenticated
          }
        });
      }
      
      const profile = await session.getProfile();
      
      console.log(`✅ [WhatsAppController] Perfil obtenido para ${sessionId}:`, profile.pushname);
      
      return res.json({ 
        success: true,
        message: "Perfil obtenido exitosamente",
        data: profile
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo perfil para ${sessionId}:`, error);
      
      // ✅ MEJORADO: Códigos de error más específicos
      if (error.message.includes('no inicializado')) {
        return res.status(503).json({ 
          success: false,
          error: "WhatsApp no está inicializado",
          code: "NOT_INITIALIZED",
          data: null
        });
      }
      if (error.message.includes('no está conectado') || error.message.includes('autenticado')) {
        return res.status(503).json({ 
          success: false,
          error: "WhatsApp no está conectado",
          code: "NOT_CONNECTED",
          data: null
        });
      }
      if (error.message.includes('Timeout')) {
        return res.status(408).json({ 
          success: false,
          error: "Timeout obteniendo datos del perfil",
          code: "TIMEOUT",
          data: null
        });
      }
      return res.status(500).json({ 
        success: false,
        error: "Error interno obteniendo perfil",
        message: error.message,
        code: "INTERNAL_ERROR",
        data: null
      });
    }
  },

  /**
   * POST /sessions/:sessionId/message - Enviar mensaje
   * ✅ MEJORADO: Con validación y mejor manejo de errores
   */
  sendMessage: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      const { to, message } = req.body;
      
      console.log(`📤 [WhatsAppController] Enviando mensaje desde ${sessionId} a ${to}`);
      
      // ✅ MEJORADO: Validación más estricta
      if (!to || !message) {
        return res.status(400).json({ 
          success: false,
          error: 'Campos requeridos faltantes',
          message: 'Los campos "to" y "message" son obligatorios',
          data: null
        });
      }
      
      if (typeof message !== 'string' || message.trim() === '') {
        return res.status(400).json({
          success: false,
          error: 'Mensaje inválido',
          message: 'El mensaje debe ser una cadena de texto no vacía',
          data: null
        });
      }
      
      // ✅ NUEVA: Verificación del estado de la sesión
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          message: 'La sesión de WhatsApp no está conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: null
        });
      }
      
      const result = await session.sendMessage(to, message.trim());
      
      console.log(`✅ [WhatsAppController] Mensaje enviado exitosamente desde ${sessionId}`);
      
      return res.json({ 
        success: true,
        message: "Mensaje enviado exitosamente",
        data: {
          messageId: result.id || result._serialized,
          to,
          message: message.trim(),
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error enviando mensaje desde ${sessionId}:`, error);
      return res.status(500).json({ 
        success: false,
        error: "Error enviando mensaje",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * GET /sessions/:sessionId/chats - Obtener chats
   * ✅ MEJORADO: Con paginación y filtros
   */
  getChats: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      const limit = Math.min(parseInt(req.query.limit) || 50, 100); // Máximo 100
      const { filter } = req.query; // 'groups', 'contacts', 'unread'
      
      console.log(`💬 [WhatsAppController] Obteniendo chats para ${sessionId} (limit: ${limit}, filter: ${filter})`);
      
      // ✅ NUEVA: Verificación del estado de la sesión
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          message: 'La sesión de WhatsApp no está conectada para obtener chats',
          code: 'SESSION_NOT_CONNECTED',
          data: []
        });
      }
      
      let chats = await session.getChats(limit);
      
      // ✅ NUEVO: Aplicar filtros si se especifican
      if (filter) {
        switch (filter.toLowerCase()) {
          case 'groups':
            chats = chats.filter(chat => chat.isGroup);
            break;
          case 'contacts':
            chats = chats.filter(chat => !chat.isGroup);
            break;
          case 'unread':
            chats = chats.filter(chat => chat.unreadCount > 0);
            break;
        }
      }
      
      console.log(`✅ [WhatsAppController] Chats obtenidos para ${sessionId}: ${chats.length} chats`);
      
      return res.json({
        success: true,
        message: `${chats.length} chats obtenidos exitosamente`,
        data: chats, // ✅ CAMBIADO: Enviar array directamente para compatibilidad con ChatInterface
        metadata: {
          sessionId,
          count: chats.length,
          limit,
          filter: filter || 'none',
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo chats para ${sessionId}:`, error);
      return res.status(500).json({
        success: false,
        error: "Error obteniendo chats",
        message: error.message,
        data: []
      });
    }
  },

  /**
   * ✅ CRÍTICO: GET /sessions/:sessionId/chats/:chatId/messages - Mensajes de chat
   * Este método causaba el error "getChatMessages is not a function"
   * AHORA COMPLETAMENTE FUNCIONAL
   */
  getChatMessages: async (req, res) => {
    const { sessionId, chatId } = req.params;
    
    try {
      const session = req.session;
      const limit = Math.min(parseInt(req.query.limit) || 50, 100); // Máximo 100
      
      console.log(`📱 [WhatsAppController] Obteniendo mensajes para chat ${chatId} en sesión ${sessionId} (limit: ${limit})`);
      
      // ✅ NUEVA: Verificación robusta de la sesión
      if (!session) {
        console.error(`❌ [WhatsAppController] No se encontró sesión: ${sessionId}`);
        return res.status(404).json({
          success: false,
          error: 'Sesión no encontrada',
          message: `La sesión ${sessionId} no existe o no está inicializada`,
          data: []
        });
      }

      // ✅ NUEVA: Verificar que el método existe (no más "getChatMessages is not a function")
      if (typeof session.getChatMessages !== 'function') {
        console.error(`❌ [WhatsAppController] El método getChatMessages no existe en la sesión ${sessionId}`);
        console.log(`🔍 [WhatsAppController] Métodos disponibles:`, Object.getOwnPropertyNames(Object.getPrototypeOf(session)));
        
        return res.status(500).json({
          success: false,
          error: 'Método getChatMessages no disponible',
          message: 'La sesión no tiene el método getChatMessages implementado',
          data: []
        });
      }

      // ✅ NUEVA: Verificar estado de conexión
      if (!session.isConnected()) {
        console.warn(`⚠️ [WhatsAppController] Sesión ${sessionId} no está conectada para obtener mensajes`);
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          message: 'La sesión de WhatsApp no está conectada para obtener mensajes',
          code: 'SESSION_NOT_CONNECTED',
          data: [],
          sessionStatus: {
            isReady: session.isReady,
            isAuthenticated: session.isAuthenticated,
            hasClient: !!session.getClient()
          }
        });
      }

      // ✅ LLAMADA AL MÉTODO QUE AHORA SÍ EXISTE
      const messages = await session.getChatMessages(chatId, limit);

      console.log(`✅ [WhatsAppController] Mensajes obtenidos para chat ${chatId}: ${messages.length} mensajes`);

      return res.json({
        success: true,
        message: `${messages.length} mensajes obtenidos exitosamente`,
        data: messages, // ✅ Array de mensajes directamente para ChatInterface
        metadata: {
          chatId,
          sessionId,
          count: messages.length,
          limit,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo mensajes del chat ${chatId} en sesión ${sessionId}:`, error);
      
      return res.status(500).json({
        success: false,
        error: "Error obteniendo mensajes del chat",
        message: error.message,
        data: [],
        metadata: {
          chatId,
          sessionId,
          timestamp: Date.now()
        }
      });
    }
  },

  /**
   * POST /sessions/:sessionId/chats/:chatId/message - Enviar a chat específico
   * ✅ MEJORADO: Con validación y soporte para diferentes tipos
   */
  sendChatMessage: async (req, res) => {
    const { sessionId, chatId } = req.params;
    
    try {
      const session = req.session;
      const { message, quotedMessageId } = req.body;
      
      console.log(`📤 [WhatsAppController] Enviando mensaje a chat ${chatId} en sesión ${sessionId}`);
      
      // ✅ MEJORADO: Validación más estricta
      if (!message || typeof message !== 'string' || message.trim() === '') {
        return res.status(400).json({
          success: false,
          error: "Mensaje inválido",
          message: "El campo 'message' es requerido y debe ser una cadena no vacía",
          data: null
        });
      }
      
      // ✅ NUEVA: Verificación del estado de la sesión
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          message: 'La sesión de WhatsApp no está conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: null
        });
      }
      
      // ✅ NUEVO: Soporte para mensajes citados
      const options = {};
      if (quotedMessageId) {
        options.quotedMessageId = quotedMessageId;
      }
      
      // ✅ VERIFICAR: Si el método sendChatMessage existe, sino usar sendMessage
      let result;
      if (typeof session.sendChatMessage === 'function') {
        result = await session.sendChatMessage(chatId, message.trim(), options);
      } else {
        // Fallback usando sendMessage con chatId
        result = await session.sendMessage(chatId, message.trim());
      }
      
      console.log(`✅ [WhatsAppController] Mensaje enviado a chat ${chatId} exitosamente`);
      
      return res.json({
        success: true,
        message: "Mensaje enviado exitosamente al chat",
        data: {
          messageId: result.id || result._serialized,
          chatId,
          message: message.trim(),
          quotedMessageId: quotedMessageId || null,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error enviando mensaje a chat ${chatId}:`, error);
      return res.status(500).json({
        success: false,
        error: "Error enviando mensaje al chat",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * ✅ NUEVO: POST /sessions/:sessionId/chats/:chatId/media - Enviar media
   */
  sendMediaMessage: async (req, res) => {
    const { sessionId, chatId } = req.params;
    
    try {
      const session = req.session;
      const { mediaUrl, caption, mediaType } = req.body;
      
      console.log(`🖼️ [WhatsAppController] Enviando media a chat ${chatId} en sesión ${sessionId}`);
      
      if (!mediaUrl) {
        return res.status(400).json({
          success: false,
          error: "URL de media requerida",
          data: null
        });
      }
      
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: null
        });
      }
      
      // TODO: Implementar envío de media en WhatsAppService
      // const result = await session.sendMediaMessage(chatId, mediaUrl, { caption, mediaType });
      
      return res.status(501).json({
        success: false,
        error: "Funcionalidad no implementada",
        message: "El envío de media aún no está implementado",
        data: null
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error enviando media:`, error);
      return res.status(500).json({
        success: false,
        error: "Error enviando media",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * ✅ NUEVO: GET /sessions/:sessionId/chats/:chatId/info - Información del chat
   */
  getChatInfo: async (req, res) => {
    const { sessionId, chatId } = req.params;
    
    try {
      const session = req.session;
      
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: null
        });
      }
      
      // TODO: Implementar getChatInfo en WhatsAppService
      return res.status(501).json({
        success: false,
        error: "Funcionalidad no implementada",
        message: "getChatInfo aún no está implementado",
        data: null
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo info del chat:`, error);
      return res.status(500).json({
        success: false,
        error: "Error obteniendo información del chat",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * PUT /sessions/:sessionId/chats/:chatId/read - Marcar como leído
   * ✅ MEJORADO: Con mejor validación
   */
  markChatAsRead: async (req, res) => {
    const { sessionId, chatId } = req.params;
    
    try {
      const session = req.session;
      
      console.log(`👁️ [WhatsAppController] Marcando chat ${chatId} como leído en sesión ${sessionId}`);
      
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: null
        });
      }
      
      // ✅ VERIFICAR: Si el método existe
      if (typeof session.markChatAsRead === 'function') {
        const result = await session.markChatAsRead(chatId);
        
        console.log(`✅ [WhatsAppController] Chat ${chatId} marcado como leído`);
        
        return res.json({
          success: true,
          message: "Chat marcado como leído exitosamente",
          data: {
            chatId,
            marked: true,
            timestamp: Date.now()
          }
        });
      } else {
        return res.status(501).json({
          success: false,
          error: "Funcionalidad no implementada",
          message: "markChatAsRead no está disponible en esta sesión",
          data: null
        });
      }

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error marcando chat ${chatId} como leído:`, error);
      return res.status(500).json({
        success: false,
        error: "Error marcando chat como leído",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * GET /sessions/:sessionId/recent-messages - Obtener últimos mensajes
   * ✅ MEJORADO: Con mejor manejo de datos y filtros
   */
  getRecentMessages: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      const limit = Math.min(parseInt(req.query.limit) || 10, 50); // Máximo 50
      
      console.log(`📨 [WhatsAppController] Obteniendo mensajes recientes para ${sessionId} (limit: ${limit})`);
      
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: []
        });
      }
      
      const chats = await session.getChats(limit);
      
      // ✅ MEJORADO: Código más robusto para evitar crashes
      const recentMessages = chats
        .filter(chat => {
          // ✅ Filtro de seguridad mejorado
          return chat && 
                 chat.lastMessage && 
                 chat.lastMessage.body && 
                 chat.chatId &&
                 chat.lastMessage.timestamp;
        })
        .map(chat => ({
          id: chat.lastMessage.id || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          body: chat.lastMessage.body,
          timestamp: chat.lastMessage.timestamp, // Ya está en ms desde WhatsAppService
          chatId: chat.chatId,
          fromChatName: chat.name || 'Chat sin nombre',
          fromMe: !!chat.lastMessage.fromMe,
          hasMedia: !!chat.lastMessage.hasMedia,
          status: chat.lastMessage.status || 'unknown'
        }))
        .sort((a, b) => b.timestamp - a.timestamp); // Ordenar por más nuevo primero

      console.log(`✅ [WhatsAppController] Mensajes recientes obtenidos: ${recentMessages.length} mensajes`);

      return res.json({
        success: true,
        message: `${recentMessages.length} mensajes recientes obtenidos`,
        data: recentMessages.slice(0, limit), // Limitar al número solicitado
        metadata: {
          sessionId,
          count: recentMessages.length,
          limit,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo mensajes recientes para ${sessionId}:`, error);
      return res.status(500).json({
        success: false,
        error: "Error obteniendo mensajes recientes",
        message: error.message,
        data: []
      });
    }
  },

  // ...

  /**
   * ✅ NUEVO: GET /sessions/:sessionId/groups - Obtener solo grupos
   */
  getGroups: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      const limit = Math.min(parseInt(req.query.limit) || 50, 100);
      
      console.log(`👥 [WhatsAppController] Obteniendo grupos para ${sessionId}`);
      
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: []
        });
      }
      
      const chats = await session.getChats(limit);
      const groups = chats.filter(chat => chat.isGroup);
      
      console.log(`✅ [WhatsAppController] Grupos obtenidos: ${groups.length} grupos`);
      
      return res.json({
        success: true,
        message: `${groups.length} grupos obtenidos`,
        data: groups,
        metadata: {
          sessionId,
          count: groups.length,
          totalChats: chats.length,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo grupos:`, error);
      return res.status(500).json({
        success: false,
        error: "Error obteniendo grupos",
        message: error.message,
        data: []
      });
    }
  },

  /**
   * ✅ NUEVO: POST /sessions/:sessionId/contacts/:contactId/chat - Crear chat con contacto
   */
  createChatWithContact: async (req, res) => {
    const { sessionId, contactId } = req.params;
    
    try {
      const session = req.session;
      
      console.log(`💬 [WhatsAppController] Creando chat con contacto ${contactId} en sesión ${sessionId}`);
      
      if (!session.isConnected()) {
        return res.status(503).json({
          success: false,
          error: 'Sesión no conectada',
          code: 'SESSION_NOT_CONNECTED',
          data: null
        });
      }
      
      // TODO: Implementar createChat en WhatsAppService
      return res.status(501).json({
        success: false,
        error: "Funcionalidad no implementada",
        message: "createChatWithContact aún no está implementado",
        data: null
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error creando chat:`, error);
      return res.status(500).json({
        success: false,
        error: "Error creando chat con contacto",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * ✅ NUEVO: GET /sessions/:sessionId/metrics - Métricas de la sesión
   */
  getSessionMetrics: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      const session = req.session;
      
      console.log(`📊 [WhatsAppController] Obteniendo métricas para ${sessionId}`);
      
      if (!session.isConnected()) {
        return res.json({
          success: true,
          message: "Métricas de sesión (desconectada)",
          data: {
            sessionId,
            isConnected: false,
            metrics: {
              totalChats: 0,
              totalMessages: 0,
              groups: 0,
              contacts: 0,
              unreadChats: 0
            },
            timestamp: Date.now()
          }
        });
      }
      
      const chats = await session.getChats(100); // Obtener más para métricas
      
      const metrics = {
        totalChats: chats.length,
        groups: chats.filter(c => c.isGroup).length,
        contacts: chats.filter(c => !c.isGroup).length,
        unreadChats: chats.filter(c => c.unreadCount > 0).length,
        totalUnreadMessages: chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
        // ✅ NUEVO: Métricas adicionales
        archivedChats: chats.filter(c => c.isArchived).length,
        pinnedChats: chats.filter(c => c.isPinned).length,
        mutedChats: chats.filter(c => c.isMuted).length
      };
      
      console.log(`✅ [WhatsAppController] Métricas calculadas para ${sessionId}:`, metrics);
      
      return res.json({
        success: true,
        message: "Métricas de sesión obtenidas",
        data: {
          sessionId,
          isConnected: true,
          metrics,
          sessionInfo: {
            isReady: session.isReady,
            isAuthenticated: session.isAuthenticated,
            hasClient: !!session.getClient()
          },
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error obteniendo métricas:`, error);
      return res.status(500).json({
        success: false,
        error: "Error obteniendo métricas de la sesión",
        message: error.message,
        data: null
      });
    }
  },

  /**
   * POST /sessions/:sessionId/stop - Cerrar sesión (renombrado de logout)
   * ✅ MEJORADO: Con limpieza completa y mejor logging
   */
  stopSession: async (req, res) => {
    const { sessionId } = req.params;
    
    try {
      console.log(`🛑 [WhatsAppController] Deteniendo sesión: ${sessionId}`);
      
      const sessionManager = getSessionManager();
      
      // ✅ VERIFICAR: Si la sesión existe antes de intentar detenerla
      const existingSession = sessionManager.getSession(sessionId);
      if (!existingSession) {
        console.log(`⚠️ [WhatsAppController] Sesión ${sessionId} no encontrada para detener`);
        return res.json({
          success: true,
          message: `Sesión ${sessionId} no estaba activa`,
          data: {
            sessionId,
            wasActive: false,
            timestamp: Date.now()
          }
        });
      }
      
      const result = await sessionManager.stopSession(sessionId);
      
      console.log(`✅ [WhatsAppController] Sesión ${sessionId} detenida exitosamente`);
      
      return res.json({ 
        success: true,
        message: `Sesión ${sessionId} cerrada exitosamente`,
        data: {
          ...result,
          wasActive: true,
          timestamp: Date.now()
        }
      });

    } catch (error) {
      console.error(`❌ [WhatsAppController] Error deteniendo sesión ${sessionId}:`, error);
      return res.status(500).json({ 
        success: false,
        error: "Error cerrando sesión",
        message: error.message,
        data: {
          sessionId,
          timestamp: Date.now()
        }
      });
    }
  },

  /**
   * ✅ NUEVO: Controlador para chats optimizados con actividad
   */
  getChatsOptimized: async (req, res) => {
    try {
      const { sessionId } = req.params;
      const limit = Math.min(parseInt(req.query.limit) || 200, 1000);
      const session = req.session; // Como todos los otros métodos

      let chats = await session.getChats(limit);

      // Enriquecer con activityStatus si no viene del backend
      const now = Date.now();
      chats = chats.map(chat => {
        if (chat.activityStatus) return chat;
        const lastActivity = chat.lastMessage?.timestamp || 0;
        const timeDiff = now - lastActivity;
        let activityStatus = 'offline';
        if (chat.isGroup) {
          activityStatus = 'group';
        } else if (timeDiff < 5 * 60 * 1000) {
          activityStatus = 'recently_active';
        } else if (timeDiff < 30 * 60 * 1000) {
          activityStatus = 'active';
        } else if (timeDiff < 2 * 60 * 60 * 1000) {
          activityStatus = 'inactive';
        }
        return {
          ...chat,
          activityStatus,
          lastActivity,
          isRecentlyActive: activityStatus === 'recently_active',
          statusIndicator: activityStatus
        };
      });

      res.json({ success: true, data: chats });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
,  // <-- Coma para separar la última función

  /**
   * GET /api/whatsapp/sessions/:sessionId/tags
   * Obtener tags de contactos para el tenant
   */
  getTags: async (req, res) => {
    try {
      const { tenantId } = req.user;
      const client = await req.app.get('db').connect();
      try {
        const result = await client.query(
          'SELECT * FROM contact_tags WHERE tenant_id = $1 ORDER BY name',
          [tenantId]
        );
        res.json({
          success: true,
          data: result.rows
        });
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('❌ Error obteniendo tags:', error);
      res.status(500).json({ success: false, message: 'Error interno' });
    }
  },

  /**
   * POST /api/whatsapp/sessions/:sessionId/contacts/:contactId/tags
   * Agregar tag a contacto
   */
  addTagToContact: async (req, res) => {
    try {
      const { contactId } = req.params;
      const { tenantId } = req.user;
      const { tagName, color } = req.body;
      const client = await req.app.get('db').connect();
      try {
        // Crear tag si no existe
        await client.query(
          'INSERT INTO contact_tags (tenant_id, name, color) VALUES ($1, $2, $3) ON CONFLICT (tenant_id, name) DO NOTHING',
          [tenantId, tagName, color || '#3B82F6']
        );
        // Obtener tag ID
        const tagResult = await client.query(
          'SELECT id FROM contact_tags WHERE tenant_id = $1 AND name = $2',
          [tenantId, tagName]
        );
        // Asociar tag al contacto
        await client.query(
          'INSERT INTO whatsapp_contact_tags (contact_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [contactId, tagResult.rows[0].id]
        );
        res.json({ success: true, message: 'Tag agregado' });
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('❌ Error agregando tag:', error);
      res.status(500).json({ success: false, message: 'Error interno' });
    }
  }
,  // <-- Coma agregada para separar la última función

  /**
   * PUT /api/whatsapp/sessions/:sessionId/contacts/:contactId
   * Actualizar contacto específico
   */
  updateContact: async (req, res) => {
    try {
      const { sessionId, contactId } = req.params;
      const updateData = req.body;
      console.log('[WhatsAppController] req.user:', req.user);
      const tenantId = req.user?.tenantId || req.user?.tenant_id || req.tenant_id;
      console.log('[WhatsAppController] tenantId obtenido:', tenantId);
      console.log(`[WhatsAppController] PUT /api/whatsapp/sessions/${sessionId}/contacts/${contactId}`, { tenantId, updateData });

      if (!tenantId) {
        console.log('[WhatsAppController] Error: tenantId no definido en req.user');
        return res.status(400).json({
          success: false,
          message: 'tenantId no definido en la solicitud'
        });
      }

      const sessionManager = getSessionManager();
      const statisticsService = sessionManager.getStatisticsService(sessionId);
      console.log(`[WhatsAppController] statisticsService:`, statisticsService ? 'Encontrado' : 'No encontrado');

      if (!statisticsService) {
        console.log(`[WhatsAppController] Respondiendo 404: Statistics service no disponible para sessionId ${sessionId}`);
        return res.status(404).json({
          success: false,
          message: 'Statistics service no disponible para esta sesión'
        });
      }

      const updatedContact = await statisticsService.updateContact(contactId, tenantId, updateData);
      console.log(`[WhatsAppController] updatedContact:`, updatedContact ? updatedContact : 'No encontrado');

      if (!updatedContact) {
        console.log(`[WhatsAppController] Respondiendo 404: Contacto no encontrado para contactId ${contactId}`);
        return res.status(404).json({
          success: false,
          message: 'Contacto no encontrado'
        });
      }

      res.json({
        success: true,
        data: updatedContact,
        message: 'Contacto actualizado exitosamente'
      });
    } catch (error) {
      console.error('❌ [WhatsAppController] Error actualizando contacto:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor',
        error: error.message
      });
    }
  }
};

module.exports = whatsappController;