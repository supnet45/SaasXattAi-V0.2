/**
 * WhatsApp Service - Multi-tenant implementation REFACTORIZADO
 * Compatible con ChatInterface y con métodos faltantes agregados
 * Basado en la documentación oficial de whatsapp-web.js
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const path = require('path');
// Importar cacheManager al inicio del archivo
const cacheManager = require('../lib/cache.manager');

class WhatsAppService {
  constructor(sessionId, io) {
    this.sessionId = sessionId;
    this.io = io;
    this.client = null;
    this.isReady = false;
    this.isAuthenticated = false;
    this.sessionPath = path.join(process.cwd(), '.wwebjs_auth');
    this.logLevels = ['error', 'warn', 'info', 'debug'];
    this.currentLogLevel = 'debug';

    // Configuración de caché
    this.cache = cacheManager;
    this.cacheTimeout = 10000;

    this.log('Constructor inicializado', 'debug', {
      sessionId,
      sessionPath: this.sessionPath,
      hasIO: !!io,
    });
  }

  /**
   * Logs estructurados con identificador de sesión (mantenido igual)
   */
  log(message, level = 'info', data = null) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [WhatsApp:${this.sessionId}] [${level.toUpperCase()}]`;

    if (this.logLevels.indexOf(level) > this.logLevels.indexOf(this.currentLogLevel)) {
      return;
    }

    const logEntry = {
      timestamp,
      sessionId: this.sessionId,
      level,
      message,
      ...(data && { data }),
    };

    switch (level) {
      case 'error':
        console.error(`${prefix} ❌ ${message}`, data ? '\nData:' : '', data || '');
        break;
      case 'warn':
        console.warn(`${prefix} ⚠️ ${message}`, data ? '\nData:' : '', data || '');
        break;
      case 'success':
        console.log(`${prefix} ✅ ${message}`, data ? '\nData:' : '', data || '');
        break;
      case 'debug':
        console.debug(`${prefix} 🔍 ${message}`, data ? '\nData:' : '', data || '');
        break;
      default:
        console.log(`${prefix} ℹ️ ${message}`, data ? '\nData:' : '', data || '');
    }

    return logEntry;
  }

  /**
   * ✅ NUEVO: Convertir ACK de WhatsApp a estado legible para la UI
   * @param {number} ack - Código ACK de WhatsApp
   * @param {boolean} fromMe - Si el mensaje es nuestro
   * @returns {string} Estado del mensaje
   */
  getMessageStatus(ack, fromMe) {
    if (!fromMe) return 'received'; // Los mensajes que recibimos siempre están "received"
    
    switch (ack) {
      case 0: return 'pending';
      case 1: return 'sent';
      case 2: return 'delivered';
      case 3: return 'read';
      case 4: return 'played'; // Para mensajes de voz
      default: return 'unknown';
    }
  }

  /**
   * Inicialización multi-tenant con sessionId dinámico (mantenida igual)
   */
  async initialize() {
    this.log('Iniciando inicialización del cliente WhatsApp', 'debug', {
      hasExistingClient: !!this.client,
      isReady: this.isReady,
      isAuthenticated: this.isAuthenticated,
    });

    if (this.client) {
      this.log('Cliente ya inicializado, omitiendo nueva inicialización', 'warn');
      return this.client;
    }

    try {
      this.log('Creando nueva instancia de cliente WhatsApp', 'debug', {
        sessionId: this.sessionId,
        sessionPath: this.sessionPath,
      });

      this.client = new Client({
        authStrategy: new LocalAuth({
          clientId: this.sessionId,
          dataPath: this.sessionPath,
        }),
        puppeteer: {
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
          ],
        },
        webVersionCache: {
          type: 'remote',
          remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
        },
      });

      this.log('Configurando manejadores de eventos', 'debug');
      this.setupEventHandlers();
      this.setupChatEvents();

      this.log('Inicializando cliente WhatsApp...', 'info');
      await this.client.initialize();

      this.log('Cliente WhatsApp inicializado correctamente', 'success', {
        isReady: this.isReady,
        isAuthenticated: this.isAuthenticated,
        sessionPath: this.sessionPath,
      });

      return this.client;
    } catch (error) {
      const errorDetails = {
        message: error.message,
        stack: error.stack,
        code: error.code,
        sessionId: this.sessionId,
      };

      this.log('Error crítico al inicializar el cliente WhatsApp', 'error', errorDetails);
      this.client = null;
      this.isReady = false;
      this.isAuthenticated = false;

      throw error;
    }
  }

  /**
   * Eventos con emisión específica por sesión (mantenidos iguales)
   */
  setupEventHandlers() {
    if (!this.client) return;
    const whatsappNamespace = this.io.of('/whatsapp');

    this.client.on('qr', async (qr) => {
      this.log('Nuevo código QR generado', 'info');
      try {
        const qrDataUrl = await qrcode.toDataURL(qr, { width: 256 });
        whatsappNamespace.to(this.sessionId).emit('qr_code', {
          qrDataUrl,
          timestamp: Date.now(),
          sessionId: this.sessionId,
        });
      } catch (error) {
        this.log('Error generando o enviando QR', 'error', { message: error.message });
      }
    });

    this.client.on('ready', () => {
      this.isReady = true;
      this.isAuthenticated = true;
      this.log('Cliente WhatsApp listo y autenticado', 'success');
      whatsappNamespace.to(this.sessionId).emit('status_update', {
        state: 'ready',
        message: 'WhatsApp conectado y listo',
        timestamp: Date.now(),
        sessionId: this.sessionId,
      });
    });

    this.client.on('authenticated', () => {
      this.isAuthenticated = true;
      this.log('Cliente autenticado exitosamente', 'success');
      whatsappNamespace.to(this.sessionId).emit('authenticated', {
        state: 'authenticated',
        message: 'Autenticación exitosa',
        timestamp: Date.now(),
        sessionId: this.sessionId,
      });
    });

    this.client.on('auth_failure', (msg) => {
      this.isAuthenticated = false;
      this.log('Error de autenticación', 'error', { message: msg });
      whatsappNamespace.to(this.sessionId).emit('status_update', {
        state: 'auth_failure',
        message: 'Error de autenticación. Escanea el código QR nuevamente.',
        timestamp: Date.now(),
        sessionId: this.sessionId,
      });
    });

    this.client.on('disconnected', (reason) => {
      this.isReady = false;
      this.isAuthenticated = false;
      this.log('Cliente desconectado', 'warn', { reason: reason || 'Desconocido' });
      whatsappNamespace.to(this.sessionId).emit('status_update', {
        state: 'disconnected',
        message: reason === 'LOGOUT' ? 'Sesión cerrada correctamente' : 'Desconectado. Reintentando conexión...',
        timestamp: Date.now(),
        sessionId: this.sessionId,
        reason: reason || 'unknown',
      });
    });
  }

  /**
   * Configurar eventos de chat en tiempo real (mantenidos iguales)
   */
  setupChatEvents() {
    if (!this.client) return;
    const chatNamespace = this.io.of('/chat');

    chatNamespace.on('connection', (socket) => {
      console.log(`[WhatsAppService] Nuevo socket conectado al namespace /chat para sessionId=${this.sessionId}`);
      socket.on('message:send', async (data, ack) => {
        const { chatId, text, tempId } = data;
        console.log(`[WhatsAppService] Evento message:send recibido`, { chatId, text, tempId, sessionId: this.sessionId });
        if (!chatId || !text) {
          console.warn('[WhatsAppService] Faltan chatId o texto del mensaje.', { chatId, text });
          return ack({ error: 'Faltan chatId o texto del mensaje.' });
        }

        try {
          this.log(`Enviando mensaje a ${chatId}`, 'debug', { text });
          const sentMessage = await this.client.sendMessage(chatId, text);
          console.log(`[WhatsAppService] Mensaje enviado a WhatsApp`, { sentMessageId: sentMessage.id?._serialized, chatId, text });

          const messageData = {
            id: sentMessage.id._serialized,
            chatId: chatId,
            body: sentMessage.body,
            type: sentMessage.type,
            timestamp: sentMessage.timestamp * 1000,
            fromMe: true,
            tempId: tempId,
            sessionId: this.sessionId,
            status: this.getMessageStatus(sentMessage.ack, true)
          };

          chatNamespace.to(this.sessionId).emit('message:new', messageData);
          console.log(`[WhatsAppService] Emitido message:new a namespace /chat para sessionId=${this.sessionId}`, messageData);
          ack({ success: true, messageId: sentMessage.id._serialized, timestamp: messageData.timestamp });
        } catch (error) {
          this.log(`Error al enviar mensaje: ${error.message}`, 'error');
          console.error('[WhatsAppService] Error al enviar mensaje:', error);
          ack({ error: 'No se pudo enviar el mensaje a través de WhatsApp.' });
        }
      });
    });

    this.client.on('message', async (msg) => {
      try {
        if (msg.fromMe) return;
        if (!msg || !msg.id || !msg.id._serialized) return;
        const chat = await msg.getChat();
        const contact = await msg.getContact();

        const messageData = {
          id: msg.id._serialized,
          chatId: chat.id._serialized,
          body: msg.body,
          type: msg.type,
          timestamp: msg.timestamp * 1000,
          fromMe: msg.fromMe,
          from: msg.from,
          to: msg.to,
          hasMedia: msg.hasMedia,
          senderName: contact.pushname || contact.name || contact.number,
          sessionId: this.sessionId,
          status: this.getMessageStatus(msg.ack, msg.fromMe),
          isForwarded: !!msg.isForwarded,
          mentionedIds: msg.mentionedIds || []
        };

        chatNamespace.to(this.sessionId).emit('message:new', messageData);
        console.log(`[WhatsAppService] Emitido message:new (entrante) a namespace /chat para sessionId=${this.sessionId}`, messageData);
      } catch (error) {
        this.log(`Error procesando mensaje entrante: ${error.message}`, 'error');
      }
    });
  }

  /**
   * ✅ CRÍTICO: MÉTODO FALTANTE - Obtener mensajes de un chat específico
   * Este es el método que causaba el error "getChatMessages is not a function"
   */
  async getChatMessages(chatId, limit = 50) {
    this.log(`Obteniendo mensajes para chat: ${chatId}`, 'debug', { limit });

    // --- REDIS CACHE INTEGRATION ---
    // Intentar obtener mensajes desde cache Redis primero
    try {
      const cachedMessages = await cacheManager.getMessagesCache(chatId);
      if (Array.isArray(cachedMessages) && cachedMessages.length > 0) {
        this.log(`Mensajes obtenidos desde cache Redis para chat ${chatId}`, 'success', { count: cachedMessages.length });
        return cachedMessages.slice(-limit); // Últimos N mensajes
      }
    } catch (err) {
      this.log(`Error accediendo a cache Redis de mensajes: ${err.message}`, 'warn');
    }

    // ✅ MEJORADA: Verificación más flexible del estado del cliente
    if (!this.client) {
      this.log('getChatMessages llamado pero no hay cliente inicializado. Retornando array vacío.', 'warn');
      return [];
    }

    // ✅ NUEVA: Permitir obtener mensajes si está autenticado aunque no esté "ready"
    if (!this.isAuthenticated && !this.isReady) {
      this.log('getChatMessages llamado pero el cliente no está autenticado ni listo. Retornando array vacío.', 'warn', { 
        isReady: this.isReady, 
        hasClient: !!this.client,
        isAuthenticated: this.isAuthenticated
      });
      return [];
    }

    // ✅ NUEVA: Si está autenticado pero no "ready", esperar un poco
    if (this.isAuthenticated && !this.isReady) {
      this.log('Cliente autenticado pero no ready para mensajes, esperando...', 'info');
      
      // Esperar hasta 3 segundos a que esté ready
      for (let i = 0; i < 6; i++) {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (this.isReady) {
          this.log('Cliente ahora está ready, obteniendo mensajes...', 'success');
          break;
        }
      }
      
      // Si después de esperar aún no está ready, intentar de todos modos
      if (!this.isReady) {
        this.log('Cliente aún no está ready después de esperar, intentando obtener mensajes de todos modos...', 'warn');
      }
    }

    try {
      // Verificar que el cliente tenga el método necesario
      if (typeof this.client.getChatById !== 'function') {
        this.log('El cliente no tiene el método getChatById disponible', 'error');
        return [];
      }

      // Obtener el chat específico con timeout
      const chat = await Promise.race([
        this.client.getChatById(chatId),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout al obtener chat')), 10000)
        )
      ]).catch(error => {
        this.log(`Error al obtener chat ${chatId}: ${error.message}`, 'error');
        return null;
      });

      if (!chat) {
        this.log(`Chat no encontrado: ${chatId}`, 'warn');
        return [];
      }

      // Obtener mensajes del chat con timeout
      const rawMessages = await Promise.race([
        chat.fetchMessages({ limit }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout al obtener mensajes')), 15000)
        )
      ]).catch(error => {
        this.log(`Error al obtener mensajes del chat ${chatId}: ${error.message}`, 'error');
        return [];
      });

      if (!Array.isArray(rawMessages)) {
        this.log('Los mensajes recibidos no son un array válido', 'warn', { type: typeof rawMessages });
        return [];
      }

      // ✅ NUEVO: Procesar los mensajes con información completa para la UI
      const processedMessages = [];
      
      for (const msg of rawMessages) {
        try {
          if (!msg?.id?._serialized) continue;

          // Obtener información del contacto si es necesario
          let senderName = '';
          let senderProfilePic = null;
          
          if (!msg.fromMe && msg.from) {
            try {
              const contact = await msg.getContact();
              senderName = contact.pushname || contact.name || contact.number || 'Desconocido';
              
              // ✅ NUEVO: Intentar obtener foto de perfil (opcional, puede fallar)
              try {
                senderProfilePic = await contact.getProfilePicUrl();
              } catch (picError) {
                // Ignorar errores de foto de perfil
                this.log(`No se pudo obtener foto de perfil para ${contact.number}`, 'debug');
              }
            } catch (contactError) {
              this.log(`Error obteniendo información del contacto: ${contactError.message}`, 'debug');
              senderName = msg.from.split('@')[0]; // Fallback al número
            }
          }

          const processedMessage = {
            id: msg.id._serialized,
            chatId: chatId,
            body: msg.body || (msg.hasMedia ? '[Media]' : '[Sin texto]'),
            type: msg.type,
            timestamp: (msg.timestamp || Math.floor(Date.now() / 1000)) * 1000, // Asegurar timestamp en ms
            fromMe: !!msg.fromMe,
            from: msg.from,
            to: msg.to,
            hasMedia: !!msg.hasMedia,
            senderName: senderName,
            senderProfilePic: senderProfilePic,
            // ✅ NUEVOS: Información adicional útil para la UI
            isForwarded: !!msg.isForwarded,
            isStarred: !!msg.isStarred,
            mentionedIds: msg.mentionedIds || [],
            // Estado del mensaje para mostrar checks ✓✓
            ack: msg.ack, // 0: pending, 1: sent, 2: received, 3: read, 4: played
            status: this.getMessageStatus(msg.ack, msg.fromMe)
          };

          processedMessages.push(processedMessage);
          
        } catch (msgError) {
          this.log(`Error procesando mensaje: ${msgError.message}`, 'debug');
          continue;
        }
      }

      // Ordenar por timestamp (más antiguo primero para mostrar cronológicamente)
      const sortedMessages = processedMessages.sort((a, b) => a.timestamp - b.timestamp);

      // Guardar en cache Redis
      try {
        await cacheManager.setMessagesCache(chatId, sortedMessages);
        this.log(`Mensajes guardados en cache Redis para chat ${chatId}`, 'debug', { count: sortedMessages.length });
      } catch (err) {
        this.log(`Error guardando mensajes en cache Redis: ${err.message}`, 'warn');
      }

      this.log(`Mensajes procesados exitosamente para chat ${chatId}`, 'success', {
        totalMessages: sortedMessages.length,
        chatId: chatId
      });

      return sortedMessages;

    } catch (error) {
      this.log(`Error crítico obteniendo mensajes del chat ${chatId}: ${error.message}`, 'error', {
        stack: error.stack,
        isReady: this.isReady,
        hasClient: !!this.client,
        chatId: chatId
      });
      return [];
    }
  }

  /**
   * ✅ MEJORADO: Método getChats con mejor verificación y campos adicionales para UI
   */
  async getChats(limit = 50) {
    // --- REDIS CACHE INTEGRATION ---
    // Intentar obtener chats desde cache Redis primero
    try {
      const cachedChats = await cacheManager.getChatsCache(this.sessionId);
      if (Array.isArray(cachedChats) && cachedChats.length > 0) {
        this.log(`Chats obtenidos desde cache Redis para session ${this.sessionId}`, 'success', { count: cachedChats.length });
        return cachedChats.slice(0, limit);
      }
    } catch (err) {
      this.log(`Error accediendo a cache Redis de chats: ${err.message}`, 'warn');
    }

    // ✅ MEJORADA: Verificación más flexible del estado del cliente
    if (!this.client) {
      this.log('getChats llamado pero no hay cliente inicializado. Retornando array vacío.', 'warn');
      return [];
    }

    // ✅ NUEVA: Verificación más flexible - permitir si está autenticado aunque no esté "ready"
    if (!this.isAuthenticated && !this.isReady) {
      this.log('getChats llamado pero el cliente no está autenticado ni listo. Retornando array vacío.', 'warn', { 
        isReady: this.isReady, 
        hasClient: !!this.client,
        isAuthenticated: this.isAuthenticated
      });
      return [];
    }

    // ✅ NUEVA: Si está autenticado pero no "ready", esperar un poco
    if (this.isAuthenticated && !this.isReady) {
      this.log('Cliente autenticado pero no ready, esperando...', 'info');
      
      // Esperar hasta 5 segundos a que esté ready
      for (let i = 0; i < 10; i++) {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (this.isReady) {
          this.log('Cliente ahora está ready, continuando...', 'success');
          break;
        }
      }
      
      // Si después de esperar aún no está ready, intentar de todos modos
      if (!this.isReady) {
        this.log('Cliente aún no está ready después de esperar, intentando de todos modos...', 'warn');
      }
    }

    try {
      // Verificación adicional de que el cliente tenga el método getChats
      if (typeof this.client.getChats !== 'function') {
        this.log('El cliente no tiene el método getChats disponible', 'error');
        return [];
      }

      // Obtener los chats con manejo de timeout
      const rawChats = await Promise.race([
        this.client.getChats(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout al obtener chats')), 15000)
        )
      ]).catch(error => {
        this.log(`Error al obtener chats: ${error.message}`, 'error');
        return [];
      });

      if (!Array.isArray(rawChats)) {
        this.log('Los chats recibidos no son un array válido', 'warn', { type: typeof rawChats });
        return [];
      }
      
      // ✅ MEJORADO: Procesar los chats con campos adicionales para la UI
      const processedChats = [];
      
      for (const chat of rawChats) {
        try {
          if (!chat?.id?._serialized) continue;
          
          let lastMessage = null;
          if (chat.lastMessage) {
            try {
              lastMessage = {
                id: chat.lastMessage.id?._serialized || `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                body: chat.lastMessage.body || (chat.lastMessage.hasMedia ? '[Media]' : '[Sin texto]'),
                timestamp: (chat.lastMessage.timestamp || Math.floor(Date.now() / 1000)) * 1000,
                fromMe: !!chat.lastMessage.fromMe,
                // ✅ NUEVO: Estado del último mensaje para mostrar checks
                status: this.getMessageStatus(chat.lastMessage.ack, chat.lastMessage.fromMe)
              };
            } catch (msgError) {
              this.log(`Error procesando último mensaje del chat: ${msgError.message}`, 'debug');
            }
          }

          // ✅ NUEVO: Intentar obtener foto de perfil del chat
          let profilePic = null;
          try {
            profilePic = await chat.getProfilePicUrl();
          } catch (picError) {
            // Ignorar errores de foto de perfil, es opcional
            this.log(`No se pudo obtener foto de perfil para chat ${chat.id._serialized}`, 'debug');
          }
          
          processedChats.push({
            chatId: chat.id._serialized,
            name: chat.name || chat.pushname || chat.id.user || 'Sin nombre',
            isGroup: !!chat.isGroup,
            unreadCount: Number.isInteger(chat.unreadCount) ? chat.unreadCount : 0,
            lastMessage,
            timestamp: chat.timestamp || Date.now(),
            // ✅ NUEVOS: Campos adicionales para UI mejorada
            profilePic: profilePic,
            avatar: profilePic, // Alternativa para compatibilidad
            isOnline: false, // WhatsApp web no proporciona estado en línea confiable
            participantsCount: chat.isGroup ? (chat.participants?.length || 0) : undefined,
            description: chat.description || null,
            isArchived: !!chat.archived,
            isPinned: !!chat.pinned,
            isMuted: !!chat.isMuted
          });
        } catch (chatError) {
          this.log(`Error procesando chat: ${chatError.message}`, 'debug');
          continue;
        }
      }
      
      // Ordenar por timestamp del último mensaje o del chat
      const sortedChats = processedChats
        .sort((a, b) => (b.lastMessage?.timestamp || b.timestamp || 0) - (a.lastMessage?.timestamp || a.timestamp || 0))
        .slice(0, limit);

      // Guardar en cache Redis
      try {
        await cacheManager.setChatsCache(this.sessionId, sortedChats);
        this.log(`Chats guardados en cache Redis para session ${this.sessionId}`, 'debug', { count: sortedChats.length });
      } catch (err) {
        this.log(`Error guardando chats en cache Redis: ${err.message}`, 'warn');
      }

      this.log(`Chats obtenidos exitosamente`, 'success', {
        totalChats: sortedChats.length,
        isReady: this.isReady,
        isAuthenticated: this.isAuthenticated
      });

      return sortedChats;

    } catch (error) {
      this.log(`Error crítico obteniendo chats: ${error.message}`, 'error', {
        stack: error.stack,
        isReady: this.isReady,
        hasClient: !!this.client,
        clientMethods: this.client ? Object.keys(this.client) : []
      });
      return [];
    }
  }

  /**
   * ✅ MÉTODO DE LOGOUT REFORZADO (mantenido igual)
   */
  async logout() {
    if (!this.client) {
      this.log('No hay cliente activo para cerrar sesión.', 'warn');
      return;
    }
    this.log('Iniciando proceso de cierre de sesión y destrucción del cliente...');
    try {
      if (this.isConnected()) {
        await this.client.logout();
        this.log('Logout de cliente exitoso.', 'info');
      } else {
        await this.client.destroy();
        this.log('Cliente destruido exitosamente.', 'info');
      }
    } catch (error) {
      if (error.message && error.message.includes('EBUSY')) {
        this.log('Error EBUSY durante la destrucción. Es un error común en Windows y se puede ignorar. La sesión se considera cerrada.', 'warn');
      } else {
        this.log(`Error inesperado durante client.destroy(): ${error.message}`, 'error');
      }
    } finally {
      this.isReady = false;
      this.isAuthenticated = false;
      this.client = null;
      this.log('Estado interno de la sesión limpiado.', 'info');
    }
  }

  // --- Otros métodos del servicio (mantenidos iguales) ---

  isConnected() {
    return this.isReady && this.isAuthenticated && !!this.client;
  }

  getClient() {
    return this.client;
  }

  /**
   * Obtiene la información del perfil (mantenido igual)
   */
  async getProfile() {
    this.log('Solicitando información del perfil...', 'debug');
    if (!this.isReady || !this.client || !this.client.info) {
      this.log('Cliente no listo o sin información de perfil.', 'warn');
      throw new Error('La sesión de WhatsApp no está lista o autenticada.');
    }

    const { pushname, wid, platform } = this.client.info;

    const chats = await this.getChats();
    const stats = {
      totalChats: chats.length,
      groups: chats.filter(c => c.isGroup).length,
      directChats: chats.filter(c => !c.isGroup).length,
      unreadChats: chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    };

    let profilePicUrl = null;
    try {
      profilePicUrl = await this.client.getProfilePicUrl(wid._serialized);
    } catch (e) {
      this.log('No se pudo obtener la foto de perfil.', 'warn');
    }

    return {
      pushname,
      phoneNumber: wid.user,
      platform,
      profilePicUrl,
      stats,
    };
  }

  /**
   * Enviar un mensaje a un chat específico
   * @param {string} chatId - ID del chat (ej. 56978079490@c.us)
   * @param {string} message - Texto del mensaje
   * @returns {Object} - Detalles del mensaje enviado
   */
  async sendMessage(chatId, message) {
    if (!this.client || !this.isConnected()) {
      this.log('No se puede enviar mensaje: cliente no inicializado o no conectado', 'error', { chatId });
      throw new Error('Cliente no conectado');
    }
    try {
      this.log(`Enviando mensaje a ${chatId}`, 'debug', { message });
      const sentMessage = await this.client.sendMessage(chatId, message);
      const messageData = {
        id: sentMessage.id._serialized,
        chatId,
        body: sentMessage.body,
        type: sentMessage.type,
        timestamp: sentMessage.timestamp * 1000,
        fromMe: true,
        status: this.getMessageStatus(sentMessage.ack, true)
      };
      this.log(`Mensaje enviado exitosamente a ${chatId}`, 'success', { messageId: sentMessage.id._serialized });
      // Emitir evento WebSocket para consistencia con el frontend
      this.io.of('/chat').to(this.sessionId).emit('message:new', messageData);
      return messageData;
    } catch (error) {
      this.log(`Error al enviar mensaje a ${chatId}: ${error.message}`, 'error', { stack: error.stack });
      throw error;
    }
  }

  /**
   * Obtener foto de perfil con cache Redis
   */
  async getProfilePic(chatId) {
    let cached = await cacheManager.getProfilePicCache(chatId);
    if (cached) {
      return cached;
    }
    // Obtener la foto real usando el cliente
    let url = null;
    try {
      if (this.client && typeof this.client.getProfilePicUrl === 'function') {
        url = await this.client.getProfilePicUrl(chatId);
      }
    } catch (err) {
      this.log(`Error obteniendo foto de perfil real: ${err.message}`, 'warn');
    }
    if (url) {
      await cacheManager.setProfilePicCache(chatId, url);
    }
    return url;
  }
}

module.exports = WhatsAppService;