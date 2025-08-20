/**
 * WhatsApp Chat Controller - Controlador específico para funcionalidades de chat
 * Usa whatsapp.chat.service.js para operaciones de chat
 * 
 * ARQUITECTURA:
 * - Recibe las respuestas del servicio de chat
 * - Maneja tanto casos exitosos como errores de conexión
 * - NO crea fallbacks, solo propaga el estado real del servicio
 */

const whatsappChatService = require('../services/whatsapp.chat.service');

const whatsappChatController = {
  /**
   * GET /api/whatsapp/chat/conversations
   * Obtener lista de conversaciones
   */
  getConversations: async (req, res) => {
    try {
      console.log('[WhatsAppChatController] Iniciando getConversations...');
      
      const {
        limit = 50,
        includeArchived = false,
        onlyUnread = false
      } = req.query;

      const options = {
        limit: parseInt(limit),
        includeArchived: includeArchived === 'true',
        onlyUnread: onlyUnread === 'true'
      };

      console.log('[WhatsAppChatController] Opciones:', options);

      const result = await whatsappChatService.getChats(options);

      console.log(`[WhatsAppChatController] Resultado del servicio:`, {
        success: result.success,
        isConnected: result.isConnected,
        chatsCount: result.chats ? result.chats.length : 0,
        error: result.error || 'ninguno'
      });

      // Respuesta unificada basada en el resultado del servicio
      res.json({
        success: result.success,
        data: result.chats || [],
        count: result.chats ? result.chats.length : 0,
        isConnected: result.isConnected,
        error: result.error || null,
        timestamp: new Date().toISOString(),
        metadata: {
          total: result.total || 0,
          processed: result.processed || 0,
          usingRealData: result.success && result.isConnected
        }
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en getConversations:', error);
      console.error('[WhatsAppChatController] Stack trace:', error.stack);
      
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        data: [],
        count: 0,
        isConnected: false,
        timestamp: new Date().toISOString(),
        metadata: {
          total: 0,
          processed: 0,
          usingRealData: false
        }
      });
    }
  },

  /**
   * GET /api/whatsapp/chat/messages/:chatId
   * Obtener mensajes de un chat específico
   */
  getChatMessages: async (req, res) => {
    try {
      const { chatId } = req.params;
      const { limit = 50 } = req.query;

      if (!chatId) {
        return res.status(400).json({
          success: false,
          error: 'chatId es requerido',
          isConnected: false
        });
      }

      const options = {
        limit: parseInt(limit)
      };

      const result = await whatsappChatService.getMessages(chatId, options);

      res.json({
        success: result.success,
        data: {
          chatId: result.chatId || chatId,
          messages: result.messages || [],
          count: result.messages ? result.messages.length : 0
        },
        isConnected: result.isConnected,
        error: result.error || null,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en getChatMessages:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        data: { chatId: req.params.chatId, messages: [], count: 0 },
        isConnected: false,
        timestamp: new Date().toISOString()
      });
    }
  },

  /**
   * POST /api/whatsapp/chat/send
   * Enviar mensaje a un chat
   */
  sendMessage: async (req, res) => {
    try {
      const { chatId, message, quotedMessageId, mentions } = req.body;

      if (!chatId || !message) {
        return res.status(400).json({
          success: false,
          error: 'chatId y message son requeridos',
          isConnected: false
        });
      }

      const options = {};
      if (quotedMessageId) options.quotedMessageId = quotedMessageId;
      if (mentions) options.mentions = mentions;

      const result = await whatsappChatService.sendMessage(chatId, message, options);

      res.json({
        success: result.success,
        data: result.message || null,
        isConnected: result.isConnected,
        error: result.error || null,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en sendMessage:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        data: null,
        isConnected: false,
        timestamp: new Date().toISOString()
      });
    }
  },

  /**
   * POST /api/whatsapp/chat/mark-read
   * Marcar chat como leído
   */
  markAsRead: async (req, res) => {
    try {
      const { chatId } = req.body;

      if (!chatId) {
        return res.status(400).json({
          success: false,
          error: 'chatId es requerido',
          isConnected: false
        });
      }

      const result = await whatsappChatService.markChatAsRead(chatId);

      res.json({
        success: result.success,
        data: { chatId, marked: result.success },
        isConnected: result.isConnected,
        error: result.error || null,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en markAsRead:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        data: { chatId: req.body.chatId, marked: false },
        isConnected: false,
        timestamp: new Date().toISOString()
      });
    }
  },

  /**
   * GET /api/whatsapp/chat/info/:chatId
   * Obtener información detallada de un chat
   */
  getChatInfo: async (req, res) => {
    try {
      const { chatId } = req.params;

      if (!chatId) {
        return res.status(400).json({
          success: false,
          error: 'chatId es requerido',
          isConnected: false
        });
      }

      const result = await whatsappChatService.getChatInfo(chatId);

      res.json({
        success: result.success,
        data: result.chatInfo || null,
        isConnected: result.isConnected,
        error: result.error || null,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en getChatInfo:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        data: null,
        isConnected: false,
        timestamp: new Date().toISOString()
      });
    }
  },

  /**
   * GET /api/whatsapp/chat/search
   * Buscar en chats por nombre o contenido
   */
  searchChats: async (req, res) => {
    try {
      // Aceptar tanto 'query' como 'q' para flexibilidad
      const query = req.query.query || req.query.q;
      const { limit = 20 } = req.query;

      if (!query || query.length < 2) {
        return res.status(400).json({
          success: false,
          error: 'Query de búsqueda debe tener al menos 2 caracteres',
          isConnected: false
        });
      }

      console.log(`[WhatsAppChatController] Búsqueda solicitada: "${query}"`);

      // Para búsqueda, primero obtenemos todos los chats y luego filtramos
      const result = await whatsappChatService.getChats({ limit: 100 });
      
      if (!result.success) {
        console.log('[WhatsAppChatController] Error obteniendo chats para búsqueda:', result.error);
        return res.json({
          success: false,
          error: result.error,
          data: [],
          count: 0,
          isConnected: result.isConnected,
          timestamp: new Date().toISOString()
        });
      }

      // Filtrar chats que coincidan con la búsqueda
      const filteredChats = result.chats.filter(chat => {
        const nameMatch = chat.name.toLowerCase().includes(query.toLowerCase());
        const messageMatch = chat.lastMessage?.body?.toLowerCase().includes(query.toLowerCase());
        return nameMatch || messageMatch;
      }).slice(0, parseInt(limit));

      console.log(`[WhatsAppChatController] Búsqueda completada: ${filteredChats.length} resultados para "${query}"`);

      res.json({
        success: true,
        data: filteredChats,
        count: filteredChats.length,
        isConnected: result.isConnected,
        query: query,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en searchChats:', error);
      res.status(500).json({
        success: false,
        error: 'Error interno del servidor',
        data: [],
        count: 0,
        isConnected: false,
        timestamp: new Date().toISOString()
      });
    }
  },

  /**
   * GET /api/whatsapp/chat/recent
   * Obtener lista de mensajes recientes para notificaciones
   */
  getRecentMessages: async (req, res) => {
    try {
      console.log('[WhatsAppChatController] Iniciando getRecentMessages...');
      
      const {
        limit = 20,
        includeMedia = true,
        onlyUnread = false
      } = req.query;

      const options = {
        limit: parseInt(limit),
        includeMedia: includeMedia === 'true',
        onlyUnread: onlyUnread === 'true'
      };

      console.log('[WhatsAppChatController] Opciones para mensajes recientes:', options);

      // Obtener mensajes recientes del servicio
      const result = await whatsappChatService.getRecentMessages(options);

      console.log(`[WhatsAppChatController] Resultado de mensajes recientes:`, {
        success: result.success,
        isConnected: result.isConnected,
        messagesCount: result.messages ? result.messages.length : 0,
        error: result.error || 'ninguno'
      });

      // Respuesta unificada basada en el resultado del servicio
      res.json({
        success: result.success,
        data: {
          messages: result.messages || [],
          count: result.messages ? result.messages.length : 0
        },
        isConnected: result.isConnected,
        error: result.error
      });

    } catch (error) {
      console.error('[WhatsAppChatController] Error en getRecentMessages:', error.message);
      
      res.status(500).json({
        success: false,
        error: 'Error obteniendo mensajes recientes: ' + error.message,
        data: {
          messages: [],
          count: 0
        },
        isConnected: false
      });
    }
  },
};

module.exports = whatsappChatController;