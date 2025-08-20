/**
 * WhatsApp Service - Multi-tenant implementation REFACTORIZADO
 * Compatible con ChatInterface y con métodos faltantes agregados
 * Basado en la documentación oficial de whatsapp-web.js
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const { EventEmitter } = require('events');
const qrcode = require('qrcode');
const path = require('path');
const cacheManager = require('../lib/cache.manager');

class WhatsAppService {
  constructor(sessionId, io, userId = null) {
    this.sessionId = sessionId;
    this.io = io;
    this.userId = userId;
    this.client = null;
    this.isReady = false;
    this.isAuthenticated = false;
    this.sessionPath = path.join(process.cwd(), '.wwebjs_auth');
    this.logLevels = ['error', 'warn', 'info', 'debug'];
    this.currentLogLevel = 'debug';
    this.cache = cacheManager;
    this.cacheTimeout = 10000;
    this.heartbeatInterval = null; // Para el heartbeat
    this.recoveryAttempts = 0; // Contador de intentos de reconexión
    this.lastError = null; // Último error registrado
    this.lastActivity = Date.now(); // Última actividad de la sesión

    // ✅ NUEVO: EventBus para comunicación con otros services
    this.eventBus = new EventEmitter();
    this.eventBus.setMaxListeners(20); // Evitar warnings

    this.log('Constructor inicializado', 'debug', {
      sessionId,
      userId,
      sessionPath: this.sessionPath,
      hasIO: !!io,
      hasEventBus: !!this.eventBus // ✅ NUEVO
    });
  }

  /**
   * Logs estructurados con identificador de sesión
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
   * Nuevo: Verificar estado de la sesión
   */
  checkSessionHealth() {
    const now = Date.now();
    const inactivityThreshold = 5 * 60 * 1000; // 5 minutos
    const isClientActive = this.client && this.isReady && this.isAuthenticated;
    const isInactive = (now - this.lastActivity) > inactivityThreshold;

    if (!this.client) {
      return { status: 'disconnected', reason: 'No client initialized' };
    }
    if (this.lastError) {
      return { status: 'error', reason: this.lastError.message };
    }
    if (isClientActive && !isInactive) {
      return { status: 'connected', reason: 'Session active' };
    }
    if (isClientActive && isInactive) {
      return { status: 'zombie', reason: 'Session inactive for too long' };
    }
    if (!this.isAuthenticated) {
      return { status: 'qr_pending', reason: 'Awaiting QR authentication' };
    }
    return { status: 'disconnected', reason: 'Unknown disconnection' };
  }

  /**
   * Nuevo: Iniciar heartbeat para actualizar estado en Redis
   */
  startHeartbeat() {
    if (this.heartbeatInterval) {
      this.log('Heartbeat ya está activo, omitiendo nuevo inicio', 'warn');
      return;
    }

    this.log('Iniciando heartbeat para sesión', 'info', { interval: '60s' });
    this.heartbeatInterval = setInterval(async () => {
      try {
        const health = this.checkSessionHealth();
        this.lastActivity = Date.now();

        const sessionData = {
          last_seen: new Date().toISOString(),
          status: health.status,
          recovery_attempts: this.recoveryAttempts,
          last_error: this.lastError ? this.lastError.message : null,
        };

        await this.cache.set(`session:activity:${this.sessionId}`, sessionData, 90);
        this.log('Heartbeat: Estado de sesión actualizado en Redis', 'debug', sessionData);

        // Intentar reconexión automática si es zombie o error
        if (['zombie', 'error'].includes(health.status) && this.recoveryAttempts < 3) {
          this.log('Detectado estado anormal, intentando reconexión', 'warn', {
            status: health.status,
            reason: health.reason,
            attempts: this.recoveryAttempts + 1,
          });
          this.recoveryAttempts += 1;
          try {
            await this.initialize();
            this.recoveryAttempts = 0; // Resetear intentos tras éxito
            this.lastError = null;
            this.log('Reconexión exitosa', 'success');
          } catch (error) {
            this.lastError = error;
            this.log('Error en reconexión automática', 'error', {
              message: error.message,
              attempts: this.recoveryAttempts,
            });
          }
        }

        // Notificar al frontend si hay cambios
        if (this.io) {
          this.io.of('/whatsapp').to(this.sessionId).emit('status_update', {
            state: health.status,
            message: health.reason,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            recovery_attempts: this.recoveryAttempts,
          });
        }
      } catch (error) {
        this.log('Error en heartbeat', 'error', { message: error.message });
        this.lastError = error;
      }
    }, 60 * 1000); // 60 segundos
  }

  /**
   * Nuevo: Detener heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
      this.log('Heartbeat detenido', 'info');
    }
  }

  /**
   * Convertir ACK de WhatsApp a estado legible para la UI
   */
  getMessageStatus(ack, fromMe) {
    if (!fromMe) return 'received';
    switch (ack) {
      case 0: return 'pending';
      case 1: return 'sent';
      case 2: return 'delivered';
      case 3: return 'read';
      case 4: return 'played';
      default: return 'unknown';
    }
  }

  /**
   * Inicialización multi-tenant con sessionId dinámico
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

      // Iniciar heartbeat tras inicialización
      this.startHeartbeat();

      return this.client;
    } catch (error) {
      const errorDetails = {
        message: error.message,
        stack: error.stack,
        code: error.code,
        sessionId: this.sessionId,
      };
      this.lastError = error;
      this.log('Error crítico al inicializar el cliente WhatsApp', 'error', errorDetails);
      this.client = null;
      this.isReady = false;
      this.isAuthenticated = false;
      throw error;
    }
  }

  /**
   * Eventos con emisión específica por sesión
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
        // Actualizar estado en Redis
        await this.cache.set(`session:activity:${this.sessionId}`, {
          last_seen: new Date().toISOString(),
          status: 'qr_pending',
          recovery_attempts: this.recoveryAttempts,
          last_error: null,
        }, 90);
      } catch (error) {
        this.lastError = error;
        this.log('Error generando o enviando QR', 'error', { message: error.message });
      }
    });

    this.client.on('ready', () => {
      this.isReady = true;
      this.isAuthenticated = true;
      this.lastActivity = Date.now();
      this.recoveryAttempts = 0;
      this.lastError = null;
      this.log('Cliente WhatsApp listo y autenticado', 'success');
      whatsappNamespace.to(this.sessionId).emit('status_update', {
        state: 'ready',
        message: 'WhatsApp conectado y listo',
        timestamp: Date.now(),
        sessionId: this.sessionId,
      });
      // Actualizar estado en Redis
      this.cache.set(`session:activity:${this.sessionId}`, {
        last_seen: new Date().toISOString(),
        status: 'ready',
        recovery_attempts: 0,
        last_error: null,
      }, 90);
    });

    this.client.on('authenticated', () => {
      this.isAuthenticated = true;
      this.lastActivity = Date.now();
      this.recoveryAttempts = 0;
      this.lastError = null;
      this.log('Cliente autenticado exitosamente', 'success');
      whatsappNamespace.to(this.sessionId).emit('authenticated', {
        state: 'authenticated',
        message: 'Autenticación exitosa',
        timestamp: Date.now(),
        sessionId: this.sessionId,
      });
      // Actualizar estado en Redis
      this.cache.set(`session:activity:${this.sessionId}`, {
        last_seen: new Date().toISOString(),
        status: 'authenticated',
        recovery_attempts: 0,
        last_error: null,
      }, 90);
    });

    this.client.on('auth_failure', (msg) => {
      this.isAuthenticated = false;
      this.isReady = false;
      this.lastError = new Error(msg);
      this.log('Error de autenticación', 'error', { message: msg });
      whatsappNamespace.to(this.sessionId).emit('status_update', {
        state: 'auth_failure',
        message: 'Error de autenticación. Escanea el código QR nuevamente.',
        timestamp: Date.now(),
        sessionId: this.sessionId,
      });
      // Actualizar estado en Redis
      this.cache.set(`session:activity:${this.sessionId}`, {
        last_seen: new Date().toISOString(),
        status: 'auth_failure',
        recovery_attempts: this.recoveryAttempts,
        last_error: msg,
      }, 90);
    });

    this.client.on('disconnected', (reason) => {
      this.isReady = false;
      this.isAuthenticated = false;
      this.lastError = new Error(reason || 'Unknown');
      this.log('Cliente desconectado', 'warn', { reason: reason || 'Desconocido' });
      whatsappNamespace.to(this.sessionId).emit('status_update', {
        state: 'disconnected',
        message: reason === 'LOGOUT' ? 'Sesión cerrada correctamente' : 'Desconectado. Reintentando conexión...',
        timestamp: Date.now(),
        sessionId: this.sessionId,
        reason: reason || 'unknown',
      });
      // Actualizar estado en Redis
      this.cache.set(`session:activity:${this.sessionId}`, {
        last_seen: new Date().toISOString(),
        status: 'disconnected',
        recovery_attempts: this.recoveryAttempts,
        last_error: reason || 'unknown',
      }, 90);
    });
  }

  /**
   * Configurar eventos de chat en tiempo real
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
            status: this.getMessageStatus(sentMessage.ack, true),
          };

          chatNamespace.to(this.sessionId).emit('message:new', messageData);
          console.log(`[WhatsAppService] Emitido message:new a namespace /chat para sessionId=${this.sessionId}`, messageData);
          ack({ success: true, messageId: sentMessage.id._serialized, timestamp: messageData.timestamp });
          this.lastActivity = Date.now(); // Actualizar actividad
        } catch (error) {
          this.lastError = error;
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
          isForwarded: msg.isForwarded || false,
        };

        chatNamespace.to(this.sessionId).emit('message:new', messageData);
        this.lastActivity = Date.now(); // Actualizar actividad

        this.log('Nuevo mensaje recibido y emitido', 'debug', {
          from: messageData.from,
          chatId: messageData.chatId,
          body: messageData.body.substring(0, 50) + '...',
          type: messageData.type,
        });

        await this.sendToN8nWorkflow(messageData);

        // ✅ NUEVO: Emitir eventos para statistics service
        this.eventBus.emit('message:captured', {
          sessionId: this.sessionId,
          tenantId: this.getTenantId(), // Necesitaremos este método
          messageData: messageData,
          timestamp: Date.now()
        });

        // ✅ NUEVO: Emitir evento de contacto actualizado
        this.eventBus.emit('contact:activity', {
          sessionId: this.sessionId,
          tenantId: this.getTenantId(),
          chatId: messageData.chatId,
          contactName: messageData.senderName,
          lastActivity: messageData.timestamp,
          messageCount: 1,
          isIncoming: !messageData.fromMe
        });

      } catch (error) {
        this.lastError = error;
        this.log('Error procesando mensaje recibido', 'error', {
          error: error.message,
          stack: error.stack,
        });
      }
    });
  }

  /**
   * ✅ NUEVO: Obtener tenantId desde sessionId
   */
  getTenantId() {
    // Convertir sessionId a tenantId (asumiendo que sessionId = tenantId)
    return parseInt(this.sessionId) || 1;
  }

  /**
   * ✅ NUEVO: Método para que otros services puedan suscribirse
   */
  onDataEvent(event, callback) {
    this.eventBus.on(event, callback);
  }

  /**
   * ✅ NUEVO: Método para desuscribirse (cleanup)
   */
  offDataEvent(event, callback) {
    this.eventBus.off(event, callback);
  }

  /**
   * Obtener mensajes de un chat específico
   */
  async getChatMessages(chatId, limit = 50) {
    this.log(`Obteniendo mensajes para chat: ${chatId}`, 'debug', { limit });

    try {
      const cachedMessages = await this.cache.getMessagesCache(chatId);
      if (Array.isArray(cachedMessages) && cachedMessages.length > 0) {
        this.log(`Mensajes obtenidos desde cache Redis para chat ${chatId}`, 'success', { count: cachedMessages.length });
        return cachedMessages.slice(-limit);
      }
    } catch (err) {
      this.log(`Error accediendo a cache Redis de mensajes: ${err.message}`, 'warn');
    }

    if (!this.client) {
      this.log('getChatMessages llamado pero no hay cliente inicializado. Retornando array vacío.', 'warn');
      return [];
    }

    if (!this.isAuthenticated && !this.isReady) {
      this.log('getChatMessages llamado pero el cliente no está autenticado ni listo. Retornando array vacío.', 'warn', {
        isReady: this.isReady,
        hasClient: !!this.client,
        isAuthenticated: this.isAuthenticated,
      });
      return [];
    }

    if (this.isAuthenticated && !this.isReady) {
      this.log('Cliente autenticado pero no ready para mensajes, esperando...', 'info');
      for (let i = 0; i < 6; i++) {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (this.isReady) {
          this.log('Cliente ahora está ready, obteniendo mensajes...', 'success');
          break;
        }
      }
      if (!this.isReady) {
        this.log('Cliente aún no está ready después de esperar, intentando obtener mensajes de todos modos...', 'warn');
      }
    }

    try {
      if (typeof this.client.getChatById !== 'function') {
        this.log('El cliente no tiene el método getChatById disponible', 'error');
        return [];
      }

      const chat = await Promise.race([
        this.client.getChatById(chatId),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout al obtener chat')), 10000)),
      ]).catch(error => {
        this.lastError = error;
        this.log(`Error al obtener chat ${chatId}: ${error.message}`, 'error');
        return null;
      });

      if (!chat) {
        this.log(`Chat no encontrado: ${chatId}`, 'warn');
        return [];
      }

      const rawMessages = await Promise.race([
        chat.fetchMessages({ limit }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout al obtener mensajes')), 15000)),
      ]).catch(error => {
        this.lastError = error;
        this.log(`Error al obtener mensajes del chat ${chatId}: ${error.message}`, 'error');
        return [];
      });

      if (!Array.isArray(rawMessages)) {
        this.log('Los mensajes recibidos no son un array válido', 'warn', { type: typeof rawMessages });
        return [];
      }

      const processedMessages = [];
      for (const msg of rawMessages) {
        try {
          if (!msg?.id?._serialized) continue;

          let senderName = '';
          let senderProfilePic = null;
          if (!msg.fromMe && msg.from) {
            try {
              const contact = await msg.getContact();
              senderName = contact.pushname || contact.name || contact.number || 'Desconocido';
              try {
                senderProfilePic = await contact.getProfilePicUrl();
              } catch (picError) {
                this.log(`No se pudo obtener foto de perfil para ${contact.number}`, 'debug');
              }
            } catch (contactError) {
              this.log(`Error obteniendo información del contacto: ${contactError.message}`, 'debug');
              senderName = msg.from.split('@')[0];
            }
          }

          const processedMessage = {
            id: msg.id._serialized,
            chatId: chatId,
            body: msg.body || (msg.hasMedia ? '[Media]' : '[Sin texto]'),
            type: msg.type,
            timestamp: (msg.timestamp || Math.floor(Date.now() / 1000)) * 1000,
            fromMe: !!msg.fromMe,
            from: msg.from,
            to: msg.to,
            hasMedia: !!msg.hasMedia,
            senderName: senderName,
            senderProfilePic: senderProfilePic,
            isForwarded: !!msg.isForwarded,
            isStarred: !!msg.isStarred,
            mentionedIds: msg.mentionedIds || [],
            ack: msg.ack,
            status: this.getMessageStatus(msg.ack, msg.fromMe),
          };

          processedMessages.push(processedMessage);
        } catch (msgError) {
          this.log(`Error procesando mensaje: ${msgError.message}`, 'debug');
          continue;
        }
      }

      const sortedMessages = processedMessages.sort((a, b) => a.timestamp - b.timestamp);

      try {
        await this.cache.setMessagesCache(chatId, sortedMessages);
        this.log(`Mensajes guardados en cache Redis para chat ${chatId}`, 'debug', { count: sortedMessages.length });
      } catch (err) {
        this.log(`Error guardando mensajes en cache Redis: ${err.message}`, 'warn');
      }

      this.log(`Mensajes procesados exitosamente para chat ${chatId}`, 'success', {
        totalMessages: sortedMessages.length,
        chatId: chatId,
      });
      this.lastActivity = Date.now(); // Actualizar actividad

      return sortedMessages;
    } catch (error) {
      this.lastError = error;
      this.log(`Error crítico obteniendo mensajes del chat ${chatId}: ${error.message}`, 'error', {
        stack: error.stack,
        isReady: this.isReady,
        hasClient: !!this.client,
        chatId: chatId,
      });
      return [];
    }
  }

  /**
   * Obtener chats
   */
  async getChats(limit = 50) {
    try {
      const cachedChats = await this.cache.getChatsCache(this.sessionId);
      if (Array.isArray(cachedChats) && cachedChats.length > 0) {
        this.log(`Chats obtenidos desde cache Redis para session ${this.sessionId}`, 'success', { count: cachedChats.length });
        return cachedChats.slice(0, limit);
      }
    } catch (err) {
      this.log(`Error accediendo a cache Redis de chats: ${err.message}`, 'warn');
    }

    if (!this.client) {
      this.log('getChats llamado pero no hay cliente inicializado. Retornando array vacío.', 'warn');
      return [];
    }

    if (!this.isAuthenticated && !this.isReady) {
      this.log('getChats llamado pero el cliente no está autenticado ni listo. Retornando array vacío.', 'warn', {
        isReady: this.isReady,
        hasClient: !!this.client,
        isAuthenticated: this.isAuthenticated,
      });
      return [];
    }

    if (this.isAuthenticated && !this.isReady) {
      this.log('Cliente autenticado pero no ready, esperando...', 'info');
      for (let i = 0; i < 10; i++) {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (this.isReady) {
          this.log('Cliente ahora está ready, continuando...', 'success');
          break;
        }
      }
      if (!this.isReady) {
        this.log('Cliente aún no está ready después de esperar, intentando de todos modos...', 'warn');
      }
    }

    try {
      if (typeof this.client.getChats !== 'function') {
        this.log('El cliente no tiene el método getChats disponible', 'error');
        return [];
      }

      const rawChats = await Promise.race([
        this.client.getChats(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout al obtener chats')), 15000)),
      ]).catch(error => {
        this.lastError = error;
        this.log(`Error al obtener chats: ${error.message}`, 'error');
        return [];
      });

      if (!Array.isArray(rawChats)) {
        this.log('Los chats recibidos no son un array válido', 'warn', { type: typeof rawChats });
        return [];
      }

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
                status: this.getMessageStatus(chat.lastMessage.ack, chat.lastMessage.fromMe),
              };
            } catch (msgError) {
              this.log(`Error procesando último mensaje del chat: ${msgError.message}`, 'debug');
            }
          }

          let profilePic = null;
          try {
            profilePic = await chat.getProfilePicUrl();
          } catch (picError) {
            this.log(`No se pudo obtener foto de perfil para chat ${chat.id._serialized}`, 'debug');
          }

          processedChats.push({
            chatId: chat.id._serialized,
            name: chat.name || chat.pushname || chat.id.user || 'Sin nombre',
            isGroup: !!chat.isGroup,
            unreadCount: Number.isInteger(chat.unreadCount) ? chat.unreadCount : 0,
            lastMessage,
            timestamp: chat.timestamp || Date.now(),
            profilePic: profilePic,
            avatar: profilePic,
            isOnline: false,
            participantsCount: chat.isGroup ? (chat.participants?.length || 0) : undefined,
            description: chat.description || null,
            isArchived: !!chat.archived,
            isPinned: !!chat.pinned,
            isMuted: !!chat.isMuted,
          });
        } catch (chatError) {
          this.log(`Error procesando chat: ${chatError.message}`, 'debug');
          continue;
        }
      }

      const sortedChats = processedChats
        .sort((a, b) => (b.lastMessage?.timestamp || b.timestamp || 0) - (a.lastMessage?.timestamp || a.timestamp || 0))
        .slice(0, limit);

      try {
        await this.cache.setChatsCache(this.sessionId, sortedChats);
        this.log(`Chats guardados en cache Redis para session ${this.sessionId}`, 'debug', { count: sortedChats.length });
      } catch (err) {
        this.log(`Error guardando chats en cache Redis: ${err.message}`, 'warn');
      }

      this.log(`Chats obtenidos exitosamente`, 'success', {
        totalChats: sortedChats.length,
        isReady: this.isReady,
        isAuthenticated: this.isAuthenticated,
      });
      this.lastActivity = Date.now(); // Actualizar actividad

      return sortedChats;
    } catch (error) {
      this.lastError = error;
      this.log(`Error crítico obteniendo chats: ${error.message}`, 'error', {
        stack: error.stack,
        isReady: this.isReady,
        hasClient: !!this.client,
        clientMethods: this.client ? Object.keys(this.client) : [],
      });
      return [];
    }
  }

  /**
   * Logout reforzado
   */
  async logout() {
    if (!this.client) {
      this.log('No hay cliente activo para cerrar sesión.', 'warn');
      return;
    }
    this.log('Iniciando proceso de cierre de sesión y destrucción del cliente...', 'info');
    try {
      this.stopHeartbeat(); // Detener heartbeat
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
        this.lastError = error;
        this.log(`Error inesperado durante client.destroy(): ${error.message}`, 'error');
      }
    } finally {
      this.isReady = false;
      this.isAuthenticated = false;
      this.client = null;
      this.recoveryAttempts = 0;
      this.lastError = null;
      this.log('Estado interno de la sesión limpiado.', 'info');
      // Actualizar estado en Redis
      await this.cache.set(`session:activity:${this.sessionId}`, {
        last_seen: new Date().toISOString(),
        status: 'stopped',
        recovery_attempts: 0,
        last_error: null,
      }, 90);
    }
  }

  /**
   * Métodos auxiliares
   */
  isConnected() {
    return this.isReady && this.isAuthenticated && !!this.client;
  }

  getClient() {
    return this.client;
  }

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
        status: this.getMessageStatus(sentMessage.ack, true),
      };
      this.log(`Mensaje enviado exitosamente a ${chatId}`, 'success', { messageId: sentMessage.id._serialized });
      this.io.of('/chat').to(this.sessionId).emit('message:new', messageData);
      this.lastActivity = Date.now(); // Actualizar actividad
      return messageData;
    } catch (error) {
      this.lastError = error;
      this.log(`Error al enviar mensaje a ${chatId}: ${error.message}`, 'error', { stack: error.stack });
      throw error;
    }
  }

  async getProfilePic(chatId) {
    let cached = await this.cache.getProfilePicCache(chatId);
    if (cached) {
      return cached;
    }
    let url = null;
    try {
      if (this.client && typeof this.client.getProfilePicUrl === 'function') {
        url = await this.client.getProfilePicUrl(chatId);
      }
    } catch (err) {
      this.lastError = err;
      this.log(`Error obteniendo foto de perfil real: ${err.message}`, 'warn');
    }
    if (url) {
      await this.cache.setProfilePicCache(chatId, url);
    }
    return url;
  }

  async processMessageWithN8n(message) {
    try {
      if (message.type !== 'chat' || !message.body?.trim()) {
        return;
      }

      const userId = await this.getUserIdFromSession();
      if (!userId) {
        this.log(`No se pudo obtener userId para N8N`, 'debug');
        return;
      }

      const N8nService = require('./n8n.service');
      const n8nService = new N8nService();

      const userConfig = await n8nService.getUserConfig(userId);
      if (!userConfig.enabled || !userConfig.webhookUrl) {
        this.log(`N8N no está activo para este usuario`, 'debug');
        return;
      }

      this.log(`Enviando mensaje a N8N workflow`, 'info');

      const msgDate = new Date(message.timestamp * 1000);
      const timestampFormatted = {
        time: msgDate.toTimeString().split(' ')[0],
        date: msgDate.toLocaleDateString('es-CL'),
        unix: message.timestamp * 1000,
      };

      let whatsappNumber = null;
      try {
        if (this.client && this.client.info && this.client.info.wid) {
          whatsappNumber = this.client.info.wid.user;
        }
      } catch (error) {
        this.lastError = error;
        this.log(`Error obteniendo número de WhatsApp vinculado: ${error.message}`, 'warn');
      }

      const payload = {
        messageId: message.id._serialized,
        from: message.from,
        body: message.body,
        timestamp: timestampFormatted,
        contact: {
          number: message.from.split('@')[0],
          name: message._data.notifyName || 'Usuario',
        },
        whatsappAccount: whatsappNumber,
        sessionId: this.sessionId,
        userId: userId,
        tenantId: userConfig.tenantId,
      };

      const result = await n8nService.sendToWorkflow(userId, payload);

      console.log('🔍 [DEBUG] N8N Response COMPLETO:', JSON.stringify(result, null, 2));
      console.log('🔍 [DEBUG] result.success:', result.success);
      console.log('🔍 [DEBUG] result.status:', result.status);
      console.log('🔍 [DEBUG] result.data:', JSON.stringify(result.data, null, 2));
      console.log('🔍 [DEBUG] Tipo de result.data:', typeof result.data);

      if (result.success) {
        this.log('Mensaje enviado exitosamente a N8N workflow', 'success', {
          userId: this.userId,
          messageId: message.id,
          responseStatus: result.status,
        });
      } else {
        this.lastError = new Error(result.error);
        this.log('Error enviando mensaje a N8N workflow', 'error', {
          userId: this.userId,
          messageId: message.id,
          error: result.error,
        });
        if (this.io) {
          const chatNamespace = this.io.of('/chat');
          chatNamespace.to(this.sessionId).emit('n8n:message:error', {
            messageId: message.id,
            chatId: message.chatId,
            error: result.error,
            timestamp: Date.now(),
          });
        }
      }
    } catch (error) {
      this.lastError = error;
      this.log('Error crítico enviando a N8N workflow', 'error', {
        sessionId: this.sessionId,
        userId: this.userId,
        messageId: message?.id,
        error: error.message,
        stack: error.stack,
      });
      if (this.io) {
        const chatNamespace = this.io.of('/chat');
        chatNamespace.to(this.sessionId).emit('n8n:integration:error', {
          messageId: message?.id,
          error: 'Error de integración N8N',
          timestamp: Date.now(),
        });
      }
    }
  }

  async getUserIdFromSession() {
    try {
      if (/^\d+$/.test(this.sessionId)) {
        const { getPool } = require('../database/supabase');
        const pool = getPool();
        const client = await pool.connect();

        try {
          const result = await client.query(
            "SELECT id FROM users WHERE tenant_id = $1 AND role = ANY($2) ORDER BY webhook_active DESC, role = 'admin' DESC LIMIT 1",
            [parseInt(this.sessionId), ['admin', 'superadmin']],
          );

          if (result.rows.length > 0) {
            return result.rows[0].id;
          }
        } finally {
          client.release();
        }
      }
      return null;
    } catch (error) {
      this.lastError = error;
      this.log(`Error obteniendo userId: ${error.message}`, 'error');
      return null;
    }
  }

  async sendToN8nWorkflow(messageData) {
    try {
      if (!this.sessionId) {
        this.log('No se puede enviar a N8N: sessionId no disponible', 'warn');
        return;
      }

      if (!this.userId) {
        this.log('No se puede enviar a N8N: userId no disponible, intentando obtener desde la base de datos', 'warn');
        this.userId = await this.getUserIdFromSession();
        if (!this.userId) {
          this.log('No se encontró userId para la sesión', 'error', { sessionId: this.sessionId });
          return;
        }
      }

      this.log('Intentando enviar mensaje a N8N workflow', 'debug', {
        sessionId: this.sessionId,
        messageId: messageData.id,
        chatId: messageData.chatId,
        userId: this.userId,
      });

      const N8nService = require('./n8n.service');
      const n8nService = new N8nService(this.io);

      const userConfig = await n8nService.getUserConfig(this.userId);
      if (!userConfig.enabled || !userConfig.webhookUrl) {
        this.log('Webhook N8N no habilitado para este usuario', 'debug', {
          userId: this.userId,
          configured: userConfig.configured,
          enabled: userConfig.enabled,
        });
        return;
      }

      const n8nPayload = {
        message: {
          id: messageData.id,
          body: messageData.body,
          type: messageData.type,
          timestamp: messageData.timestamp,
          from: messageData.chatId, // ✅ Envía chatId en vez de from
          to: messageData.to,
          hasMedia: messageData.hasMedia,
          senderName: messageData.senderName,
          isForwarded: messageData.isForwarded,
        },
        chat: {
          id: messageData.chatId,
        },
        session: {
          id: this.sessionId,
          userId: this.userId,
          tenantId: userConfig.tenantId,
        },
        metadata: {
          source: 'whatsapp-service',
          version: '1.0',
          timestamp: new Date().toISOString(),
          triggeredBy: 'message_received',
        },
      };

      const result = await n8nService.sendToWorkflow(this.userId, n8nPayload);

      console.log('🔍 [DEBUG] N8N Response COMPLETO:', JSON.stringify(result, null, 2));
      console.log('🔍 [DEBUG] result.success:', result.success);
      console.log('🔍 [DEBUG] result.status:', result.status);
      console.log('🔍 [DEBUG] result.data:', JSON.stringify(result.data, null, 2));
      console.log('🔍 [DEBUG] Tipo de result.data:', typeof result.data);

      if (result.success) {
        this.log('Mensaje enviado exitosamente a N8N workflow', 'success', {
          userId: this.userId,
          messageId: messageData.id,
          responseStatus: result.status,
        });

        if (result.data?.message?.type === 'text' && result.data?.chatId) {
          await this.client.sendMessage(result.data.chatId, result.data.message.content);
          this.log('Respuesta de N8N enviada a WhatsApp', 'success', {
            chatId: result.data.chatId,
            message: result.data.message.content,
          });

          if (this.io) {
            const chatNamespace = this.io.of('/chat');
            chatNamespace.to(this.sessionId).emit('message:sent_from_n8n', {
              chatId: result.data.chatId,
              message: result.data.message,
              sessionId: this.sessionId,
              userId: this.userId,
              timestamp: Date.now(),
            });
          }
        }

        if (this.io) {
          const chatNamespace = this.io.of('/chat');
          chatNamespace.to(this.sessionId).emit('n8n:message:sent', {
            messageId: messageData.id,
            chatId: messageData.chatId,
            timestamp: Date.now(),
            status: 'success',
          });
        }
      } else {
        this.lastError = new Error(result.error);
        this.log('Error enviando mensaje a N8N workflow', 'error', {
          userId: this.userId,
          messageId: messageData.id,
          error: result.error,
        });
        if (this.io) {
          const chatNamespace = this.io.of('/chat');
          chatNamespace.to(this.sessionId).emit('n8n:message:error', {
            messageId: messageData.id,
            chatId: messageData.chatId,
            error: result.error,
            timestamp: Date.now(),
          });
        }
      }
    } catch (error) {
      this.lastError = error;
      this.log('Error crítico enviando a N8N workflow', 'error', {
        sessionId: this.sessionId,
        userId: this.userId,
        messageId: messageData?.id,
        error: error.message,
        stack: error.stack,
      });
      if (this.io) {
        const chatNamespace = this.io.of('/chat');
        chatNamespace.to(this.sessionId).emit('n8n:integration:error', {
          messageId: messageData?.id,
          error: 'Error de integración N8N',
          timestamp: Date.now(),
        });
      }
    }
  }

}

module.exports = WhatsAppService;