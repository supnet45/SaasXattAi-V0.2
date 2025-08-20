/**
 * WhatsApp Chat Service - Funcionalidades específicas de chat
 * Basado en whatsapp-web.js para manejo de conversaciones y mensajes
 * 
 * ARQUITECTURA:
 * - NO crea ni replica estado de conexión
 * - Usa EXCLUSIVAMENTE el estado de whatsapp.service.js (fuente única de verdad)
 * - NO tiene fallbacks ni datos simulados
 * - Solo funciona cuando WhatsApp está realmente conectado
 */

const { getClient, isConnected, getConnectionStatus } = require('./whatsapp.service');

class WhatsAppChatService {
  constructor() {
    this.log('Servicio de Chat WhatsApp inicializado');
  }

  /**
   * Logs estructurados para chat
   */
  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [WhatsApp-Chat-${level.toUpperCase()}]`;
    
    switch (level) {
      case 'error':
        console.error(`${prefix} ❌ ${message}`);
        break;
      case 'warn':
        console.warn(`${prefix} ⚠️ ${message}`);
        break;
      case 'success':
        console.log(`${prefix} ✅ ${message}`);
        break;
      default:
        console.log(`${prefix} 💬 ${message}`);
    }
  }

  /**
   * Verificar estado antes de cualquier operación
   * @returns {Object} Estado de verificación
   */
  _verifyConnection() {
    if (!isConnected()) {
      return {
        success: false,
        error: 'WhatsApp no está conectado',
        isConnected: false
      };
    }

    const client = getClient();
    if (!client) {
      return {
        success: false,
        error: 'Cliente WhatsApp no disponible',
        isConnected: false
      };
    }

    return {
      success: true,
      client,
      isConnected: true
    };
  }

  /**
   * Obtener todas las conversaciones (chats)
   * @param {Object} options - Opciones de filtrado
   * @returns {Object} Respuesta con chats o error
   */
  async getChats(options = {}) {
    try {
      const verification = this._verifyConnection();
      if (!verification.success) {
        this.log(verification.error, 'warn');
        return {
          success: false,
          error: verification.error,
          chats: [],
          isConnected: verification.isConnected
        };
      }

      const { client } = verification;
      this.log('Obteniendo lista de chats desde whatsapp.service.js (fuente de verdad)...');
      
      // Obtener chats desde la fuente de verdad (whatsapp.service.js)
      // Esto garantiza reciprocidad sin alterar la fuente
      const { getChats } = require('./whatsapp.service');
      const chats = await getChats();

      if (!Array.isArray(chats)) {
        this.log('El cliente no devolvió un array de chats válido', 'error');
        return {
          success: false,
          error: 'Respuesta inválida del cliente',
          chats: [],
          isConnected: true
        };
      }

      this.log(`Cliente devolvió ${chats.length} chats para procesar`);
      
      // Filtrar y formatear chats
      const formattedChats = [];
      const limit = options.limit || 50;
      
      for (let i = 0; i < chats.length && formattedChats.length < limit; i++) {
        const chat = chats[i];
        
        try {
          if (!chat || !chat.id) {
            this.log(`Chat en índice ${i} es inválido, saltando...`, 'warn');
            continue;
          }

          // Obtener ID del chat de forma segura
          let chatId;
          if (typeof chat.id === 'string') {
            chatId = chat.id;
          } else if (chat.id && chat.id._serialized) {
            chatId = chat.id._serialized;
          } else {
            this.log(`Chat en índice ${i} tiene ID inválido`, 'warn');
            continue;
          }

          // Aplicar filtros básicos
          if (options.includeArchived === false && chat.archived) continue;
          if (options.onlyUnread && (!chat.unreadCount || chat.unreadCount === 0)) continue;

          // Formatear chat básico
          const formattedChat = {
            chatId: chatId,
            name: chat.name || 'Sin nombre',
            isGroup: Boolean(chat.isGroup),
            unreadCount: Number(chat.unreadCount) || 0,
            archived: Boolean(chat.archived),
            pinned: Boolean(chat.pinned),
            muteExpiration: Number(chat.muteExpiration) || 0,
            lastMessage: null
          };

          // Intentar obtener último mensaje
          try {
            const messages = await chat.fetchMessages({ limit: 1 });
            if (messages && messages.length > 0) {
              const lastMessage = messages[0];
              if (lastMessage) {
                let messageId;
                if (typeof lastMessage.id === 'string') {
                  messageId = lastMessage.id;
                } else if (lastMessage.id && lastMessage.id._serialized) {
                  messageId = lastMessage.id._serialized;
                } else {
                  messageId = `msg_${Date.now()}_${i}`;
                }

                formattedChat.lastMessage = {
                  id: messageId,
                  body: String(lastMessage.body || ''),
                  timestamp: Number(lastMessage.timestamp) || Date.now(),
                  fromMe: Boolean(lastMessage.fromMe),
                  type: String(lastMessage.type || 'chat')
                };
              }
            }
          } catch (msgError) {
            this.log(`Error obteniendo último mensaje del chat ${chatId}: ${msgError.message}`, 'warn');
          }

          // Información adicional para grupos
          if (formattedChat.isGroup) {
            try {
              formattedChat.participants = Number(chat.participants?.length) || 0;
              formattedChat.description = String(chat.description || '');
            } catch (groupError) {
              this.log(`Error obteniendo info de grupo ${chatId}: ${groupError.message}`, 'warn');
              formattedChat.participants = 0;
              formattedChat.description = '';
            }
          }

          formattedChats.push(formattedChat);

        } catch (chatError) {
          this.log(`Error procesando chat en índice ${i}: ${chatError.message}`, 'warn');
          continue;
        }
      }

      this.log(`Procesados exitosamente ${formattedChats.length} chats de ${chats.length} totales`, 'success');
      
      return {
        success: true,
        chats: formattedChats,
        isConnected: true,
        total: chats.length,
        processed: formattedChats.length
      };

    } catch (error) {
      this.log(`Error obteniendo chats: ${error.message}`, 'error');
      console.error('Stack trace completo:', error.stack);
      
      return {
        success: false,
        error: `Error del cliente WhatsApp: ${error.message}`,
        chats: [],
        isConnected: isConnected() // Usar estado real del servicio principal
      };
    }
  }

  /**
   * Obtener mensajes de un chat específico
   * @param {string} chatId - ID del chat
   * @param {Object} options - Opciones como limit, desde cuándo, etc.
   * @returns {Object} Objeto con mensajes y metadata
   */
  async getMessages(chatId, options = {}) {
    try {
      const verification = this._verifyConnection();
      if (!verification.success) {
        this.log(verification.error, 'warn');
        return {
          success: false,
          error: verification.error,
          messages: [],
          isConnected: verification.isConnected
        };
      }

      if (!chatId) {
        return {
          success: false,
          error: 'ID de chat requerido',
          messages: [],
          isConnected: true
        };
      }

      const { client } = verification;
      this.log(`Obteniendo mensajes del chat: ${chatId}`);

      // Obtener el chat
      const chat = await client.getChatById(chatId);
      if (!chat) {
        return {
          success: false,
          error: 'Chat no encontrado',
          messages: [],
          isConnected: true
        };
      }

      // Obtener mensajes
      const limit = Math.min(options.limit || 50, 100);
      const messages = await chat.fetchMessages({ limit });

      const formattedMessages = messages.map((msg, index) => {
        let messageId;
        if (typeof msg.id === 'string') {
          messageId = msg.id;
        } else if (msg.id && msg.id._serialized) {
          messageId = msg.id._serialized;
        } else {
          messageId = `msg_${Date.now()}_${index}`;
        }

        return {
          id: messageId,
          body: String(msg.body || ''),
          timestamp: Number(msg.timestamp) || Date.now(),
          fromMe: Boolean(msg.fromMe),
          type: String(msg.type || 'chat'),
          author: msg.author || null,
          quotedMsgId: msg.quotedMsgId || null,
          hasMedia: Boolean(msg.hasMedia)
        };
      });

      this.log(`Obtenidos ${formattedMessages.length} mensajes del chat ${chatId}`, 'success');

      return {
        success: true,
        messages: formattedMessages,
        isConnected: true,
        chatId,
        total: formattedMessages.length
      };

    } catch (error) {
      this.log(`Error obteniendo mensajes del chat ${chatId}: ${error.message}`, 'error');
      return {
        success: false,
        error: `Error del cliente: ${error.message}`,
        messages: [],
        isConnected: isConnected()
      };
    }
  }

  /**
   * Enviar mensaje a un chat
   * @param {string} chatId - ID del chat
   * @param {string} message - Contenido del mensaje
   * @param {Object} options - Opciones adicionales
   * @returns {Object} Resultado del envío
   */
  async sendMessage(chatId, message, options = {}) {
    try {
      const verification = this._verifyConnection();
      if (!verification.success) {
        return {
          success: false,
          error: verification.error,
          isConnected: verification.isConnected
        };
      }

      if (!chatId || !message) {
        return {
          success: false,
          error: 'ChatId y mensaje son requeridos',
          isConnected: true
        };
      }

      const { client } = verification;
      this.log(`Enviando mensaje a chat: ${chatId}`);

      // Enviar mensaje
      const sentMessage = await client.sendMessage(chatId, message, options);

      const formattedMessage = {
        id: sentMessage.id._serialized || sentMessage.id,
        chatId: chatId,
        body: sentMessage.body,
        timestamp: sentMessage.timestamp,
        fromMe: true,
        type: sentMessage.type
      };

      this.log(`Mensaje enviado exitosamente a ${chatId}`, 'success');
      
      return {
        success: true,
        message: formattedMessage,
        isConnected: true
      };

    } catch (error) {
      this.log(`Error enviando mensaje a ${chatId}: ${error.message}`, 'error');
      return {
        success: false,
        error: `Error enviando mensaje: ${error.message}`,
        isConnected: isConnected()
      };
    }
  }

  /**
   * Marcar chat como leído
   * @param {string} chatId - ID del chat
   * @returns {Object} Resultado de la operación
   */
  async markChatAsRead(chatId) {
    try {
      const verification = this._verifyConnection();
      if (!verification.success) {
        return {
          success: false,
          error: verification.error,
          isConnected: verification.isConnected
        };
      }

      if (!chatId) {
        return {
          success: false,
          error: 'ID de chat requerido',
          isConnected: true
        };
      }

      const { client } = verification;
      this.log(`Marcando chat como leído: ${chatId}`);

      const chat = await client.getChatById(chatId);
      if (!chat) {
        return {
          success: false,
          error: 'Chat no encontrado',
          isConnected: true
        };
      }

      await chat.sendSeen();
      
      this.log(`Chat ${chatId} marcado como leído`, 'success');
      
      return {
        success: true,
        isConnected: true
      };

    } catch (error) {
      this.log(`Error marcando chat como leído ${chatId}: ${error.message}`, 'error');
      return {
        success: false,
        error: `Error: ${error.message}`,
        isConnected: isConnected()
      };
    }
  }

  /**
   * Obtener información detallada de un chat
   * @param {string} chatId - ID del chat
   * @returns {Object} Información del chat
   */
  async getChatInfo(chatId) {
    try {
      const verification = this._verifyConnection();
      if (!verification.success) {
        return {
          success: false,
          error: verification.error,
          isConnected: verification.isConnected
        };
      }

      if (!chatId) {
        return {
          success: false,
          error: 'ID de chat requerido',
          isConnected: true
        };
      }

      const { client } = verification;
      this.log(`Obteniendo información del chat: ${chatId}`);

      const chat = await client.getChatById(chatId);
      if (!chat) {
        return {
          success: false,
          error: 'Chat no encontrado',
          isConnected: true
        };
      }

      const chatInfo = {
        chatId: chat.id._serialized || chat.id,
        name: chat.name || 'Sin nombre',
        isGroup: chat.isGroup,
        unreadCount: chat.unreadCount || 0,
        archived: chat.archived || false,
        pinned: chat.pinned || false,
        muteExpiration: chat.muteExpiration || 0,
        timestamp: chat.timestamp
      };

      // Información específica de grupos
      if (chat.isGroup) {
        chatInfo.participants = chat.participants || [];
        chatInfo.groupMetadata = {
          creation: chat.groupMetadata?.creation,
          owner: chat.groupMetadata?.owner,
          description: chat.groupMetadata?.desc || ''
        };
      } else {
        // Información de contacto individual
        chatInfo.contact = {
          number: chat.id.user,
          isMyContact: chat.contact?.isMyContact || false,
          name: chat.contact?.name || '',
          pushname: chat.contact?.pushname || ''
        };
      }

      this.log(`Información del chat ${chatId} obtenida`, 'success');
      
      return {
        success: true,
        chatInfo,
        isConnected: true
      };

    } catch (error) {
      this.log(`Error obteniendo información del chat ${chatId}: ${error.message}`, 'error');
      return {
        success: false,
        error: `Error: ${error.message}`,
        isConnected: isConnected()
      };
    }
  }

  /**
   * Obtener mensajes recientes de todas las conversaciones
   * @param {Object} options - Opciones de filtrado
   * @returns {Promise<Object>} Lista de mensajes recientes
   */
  async getRecentMessages(options = {}) {
    const { 
      limit = 20, 
      includeMedia = true,
      onlyUnread = false
    } = options;

    // Verificar conexión
    const verifyResult = this._verifyConnection();
    if (!verifyResult.success) return verifyResult;

    try {
      this.log(`Obteniendo mensajes recientes (límite: ${limit}, includeMedia: ${includeMedia}, onlyUnread: ${onlyUnread})`);
      
      const client = getClient();
      
      // Paso 1: Obtener chats recientes
      const chats = await client.getChats();
      
      if (!chats || chats.length === 0) {
        this.log('No se encontraron chats', 'warn');
        return {
          success: true,
          messages: [],
          isConnected: true
        };
      }
      
      // Paso 2: Obtener los mensajes más recientes de cada chat
      let allMessages = [];
      
      for (const chat of chats) {
        try {
          // Solo buscar en chats normales (no grupos si no se requiere)
          const messagesInChat = await chat.fetchMessages({ limit: 5 });
          
          if (messagesInChat && messagesInChat.length > 0) {
            // Formatear los mensajes para la UI
            const formattedMessages = messagesInChat.map(msg => this._formatMessageForUI(msg, chat));
            allMessages = [...allMessages, ...formattedMessages];
          }
        } catch (chatError) {
          this.log(`Error obteniendo mensajes del chat ${chat.name}: ${chatError.message}`, 'warn');
          // Continuar con el siguiente chat
        }
      }
      
      // Filtrar solo los mensajes no leídos si se requiere
      if (onlyUnread) {
        allMessages = allMessages.filter(msg => !msg.isRead);
      }
      
      // Ordenar por fecha (más recientes primero)
      allMessages.sort((a, b) => b.timestamp - a.timestamp);
      
      // Limitar a la cantidad solicitada
      const recentMessages = allMessages.slice(0, limit);
      
      this.log(`Se encontraron ${recentMessages.length} mensajes recientes`, 'success');
      
      return {
        success: true,
        messages: recentMessages,
        isConnected: true
      };
      
    } catch (error) {
      this.log(`Error obteniendo mensajes recientes: ${error.message}`, 'error');
      return {
        success: false,
        error: `Error obteniendo mensajes recientes: ${error.message}`,
        isConnected: isConnected()
      };
    }
  }
  
  /**
   * Formatea un mensaje para la UI
   * @private
   */
  _formatMessageForUI(message, chat) {
    const contact = message.from ? message._getChatById(message.from) : null;
    
    return {
      id: message.id._serialized,
      from: message.from,
      to: message.to,
      body: message.body,
      timestamp: message.timestamp * 1000, // Convertir a milisegundos
      hasMedia: message.hasMedia,
      mediaType: message.type,
      isForwarded: message.isForwarded,
      isStatus: message.isStatus,
      isRead: message.isRead || false,
      isNew: !message.isRead && message.fromMe === false,
      fromMe: message.fromMe,
      senderName: chat.name || contact?.name || message.from,
      chatName: chat.name,
      chatIsGroup: chat.isGroup,
      profilePic: null // Se llenará después si está disponible
    };
  }
}

// Exportar instancia del servicio
const whatsappChatService = new WhatsAppChatService();
module.exports = whatsappChatService;