const redisService = require('./redis');

/**
 * CacheManager - Gestor de caché en memoria con soporte para concurrencia
 *
 * Características:
 * - Evita el problema "thundering herd" con promesas
 * - TTL configurable por instancia
 * - Limpieza automática de entradas expiradas
 * - ✅ NUEVO: Soporte Redis como backend opcional
 */
class CacheManager {
  /**
   * Crea una nueva instancia de CacheManager
   * @param {number} timeout - Tiempo de vida de la caché en milisegundos (por defecto: 10 segundos)
   * @param {number} cleanupInterval - Intervalo de limpieza en milisegundos (por defecto: 1 minuto)
   */
  constructor(timeout = 10000, cleanupInterval = 60000) {
    this.cache = new Map();
    this.pending = new Map();
    this.timeout = timeout;
    
    // ✅ NUEVO: Estado de Redis
    this.useRedis = false;
    this.redisInitialized = false;

    // Iniciar limpieza periódica
    this.cleanupInterval = setInterval(() => this.cleanup(), cleanupInterval);

    // Asegurarse de limpiar el intervalo cuando el proceso termine
    if (process.env.NODE_ENV !== "test") {
      process.on("exit", () => this.destroy());
    }
  }

  /**
   * ✅ MEJORADO: Inicialización Redis más robusta
   * Modificar tu método initializeRedis existente con esta versión
   */
  async initializeRedis() {
    if (this.redisInitialized) {
      console.log('🔄 [CacheManager] Redis ya está inicializado');
      return;
    }
    
    try {
      console.log('🗄️ [CacheManager] Intentando inicializar Redis...');
      
      // Intentar conectar con timeout
      const connectPromise = redisService.connect();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout conectando a Redis')), 10000)
      );

      await Promise.race([connectPromise, timeoutPromise]);
      
      // Verificar que realmente esté listo
      if (redisService.isReady()) {
        this.useRedis = true;
        this.redisInitialized = true;
        console.log('✅ [CacheManager] Redis habilitado como backend');
      } else {
        throw new Error('Redis conectó pero no está ready');
      }
      
    } catch (error) {
      console.warn('⚠️ [CacheManager] Redis no disponible, usando memoria:', error.message);
      this.useRedis = false;
      this.redisInitialized = true; // Marcar como inicializado para evitar reintentos
    }
  }

  /**
   * ✅ NUEVO: Métodos Redis complementarios
   */
  
  /**
   * SET directo (para compatibilidad con WhatsApp service)
   */
  async set(key, value, ttlSeconds = null) {
    // Asegurar que Redis esté inicializado
    if (!this.redisInitialized) {
      await this.initializeRedis();
    }
    
    try {
      const ttl = ttlSeconds || Math.floor(this.timeout / 1000);
      
      if (this.useRedis && redisService.isReady()) {
        return await redisService.set(key, value, ttl);
      } else {
        // Fallback a memoria usando tu lógica existente
        this.cache.set(key, { 
          value, 
          timestamp: Date.now(),
          ttl: ttl * 1000 // Convertir a milisegundos
        });
        return true;
      }
    } catch (error) {
      console.error('❌ [CacheManager] Error en SET:', { key, error: error.message });
      return false;
    }
  }

  /**
   * GET directo (complementa tu método get existente)
   */
  async getDirect(key) {
    // Asegurar que Redis esté inicializado
    if (!this.redisInitialized) {
      await this.initializeRedis();
    }
    
    try {
      if (this.useRedis && redisService.isReady()) {
        return await redisService.get(key);
      } else {
        // Usar tu lógica de memoria existente
        const cached = this.cache.get(key);
        const now = Date.now();
        
        if (cached && now - cached.timestamp < (cached.ttl || this.timeout)) {
          return cached.value;
        }
        return null;
      }
    } catch (error) {
      console.error('❌ [CacheManager] Error en GET directo:', { key, error: error.message });
      return null;
    }
  }

  /**
   * DELETE directo
   */
  async delete(key) {
    try {
      if (this.useRedis && redisService.isReady()) {
        return await redisService.del(key);
      } else {
        // Usar tu lógica existente
        this.invalidate(key);
        return true;
      }
    } catch (error) {
      console.error('❌ [CacheManager] Error en DELETE:', { key, error: error.message });
      return false;
    }
  }

  /**
   * ✅ MÉTODOS INTERNOS: Para uso interno del cache manager
   */
  
  // Cache de chats (métodos internos)
  async getChatCacheInternal(sessionId) {
    return await this.getDirect(`whatsapp:chats:${sessionId}`);
  }

  async setChatCacheInternal(sessionId, chats, ttl = 300) { // 5 minutos
    return await this.set(`whatsapp:chats:${sessionId}`, chats, ttl);
  }

  // Cache de mensajes (métodos internos)
  async getMessagesCacheInternal(sessionId, chatId) {
    return await this.getDirect(`whatsapp:messages:${sessionId}:${chatId}`);
  }

  async setMessagesCacheInternal(sessionId, chatId, messages, ttl = 600) { // 10 minutos
    return await this.set(`whatsapp:messages:${sessionId}:${chatId}`, messages, ttl);
  }

  // Cache de fotos de perfil
  async getProfilePicCache(contactId) {
    return await this.getDirect(`whatsapp:profilepic:${contactId}`);
  }

  async setProfilePicCache(contactId, profilePicUrl, ttl = 3600) { // 1 hora
    return await this.set(`whatsapp:profilepic:${contactId}`, profilePicUrl, ttl);
  }

  /**
   * ✅ MÉTODOS WRAPPER - API PARA WHATSAPP SERVICE
   * Estos métodos mantienen la API esperada por whatsapp.service.js
   */

  // Cache de chats - API esperada por WhatsApp service
  async getChatsCache(sessionId) {
    return await this.getChatCacheInternal(sessionId);
  }

  async setChatsCache(sessionId, chats, ttl = 300) {
    return await this.setChatCacheInternal(sessionId, chats, ttl);
  }

  // Cache de mensajes - API esperada por WhatsApp service
  async getMessagesCache(chatId) {
    // Para compatibilidad: extraer sessionId del contexto o usar método alternativo
    // Si no tenemos sessionId disponible, intentar inferir del chatId o usar sessionId por defecto
    const sessionId = this.currentSessionId || this.extractSessionFromChatId(chatId) || 'default';
    return await this.getMessagesCacheInternal(sessionId, chatId);
  }

  async setMessagesCache(chatId, messages, ttl = 600) {
    // Para compatibilidad: extraer sessionId del contexto
    const sessionId = this.currentSessionId || this.extractSessionFromChatId(chatId) || 'default';
    return await this.setMessagesCacheInternal(sessionId, chatId, messages, ttl);
  }

  /**
   * ✅ MÉTODO AUXILIAR - Extraer sessionId del chatId si es posible
   */
  extractSessionFromChatId(chatId) {
    // Intentar extraer sessionId si el chatId tiene formato conocido
    // Por ejemplo, si el chatId contiene información del session
    try {
      // Implementación básica - ajustar según formato real
      return '1'; // Por ahora devolver sessionId por defecto
    } catch (error) {
      return 'default';
    }
  }

  /**
   * ✅ MÉTODO PARA ESTABLECER CONTEXTO DE SESIÓN
   */
  setCurrentSession(sessionId) {
    this.currentSessionId = sessionId;
  }

  /**
   * ✅ NUEVO: Health check simplificado y consistente
   */
  async healthCheck() {
    const startTime = Date.now();
    
    try {
      // Si Redis no está inicializado, intentar inicializarlo
      if (!this.redisInitialized) {
        console.log('🔄 [CacheManager] Redis no inicializado, intentando inicializar...');
        await this.initializeRedis();
      }

      const testKey = `health:check:${Date.now()}`;
      const testValue = 'connection_test';

      if (this.useRedis && redisService.isReady()) {
        // Test con Redis
        console.log('✅ [Redis] SET: health:check:test (TTL: 10s)');
        await redisService.set(testKey, testValue, 10);
        
        const result = await redisService.get(testKey);
        
        const deletedCount = await redisService.del(testKey);
        console.log(`🗑️ [Redis] DEL: health:check:test (${deletedCount} claves eliminadas)`);
        
        const isHealthy = result === testValue;
        const healthStatus = {
          status: isHealthy ? 'healthy' : 'unhealthy',
          backend: 'redis',
          timestamp: Date.now(),
          responseTime: Date.now() - startTime,
          details: {
            testPassed: isHealthy,
            redisReady: redisService.isReady(),
            redisConnected: this.useRedis
          }
        };

        console.log(`🩺 [Cache] Health check: ${JSON.stringify(healthStatus)}`);
        
        if (!isHealthy) {
          console.log('⚠️ Cache con problemas: estado inestable');
        } else {
          console.log('✅ [Redis] Test de conexión exitoso');
        }

        return healthStatus;

      } else {
        // Fallback a memoria
        const memoryTestKey = `memory_${testKey}`;
        this.cache.set(memoryTestKey, { 
          value: testValue, 
          timestamp: Date.now(),
          ttl: 10000
        });
        
        const cached = this.cache.get(memoryTestKey);
        const testPassed = cached && cached.value === testValue;
        
        if (testPassed) {
          this.cache.delete(memoryTestKey);
        }

        const healthStatus = {
          status: testPassed ? 'healthy' : 'unhealthy',
          backend: 'memory',
          timestamp: Date.now(),
          responseTime: Date.now() - startTime,
          details: {
            testPassed,
            redisAvailable: false,
            usingMemoryFallback: true
          }
        };

        console.log(`🩺 [Cache] Health check: ${JSON.stringify(healthStatus)}`);
        
        if (!testPassed) {
          console.log('⚠️ Cache con problemas: estado inestable');
        }

        return healthStatus;
      }

    } catch (error) {
      const healthStatus = {
        status: 'unhealthy',
        backend: this.useRedis ? 'redis' : 'memory',
        timestamp: Date.now(),
        responseTime: Date.now() - startTime,
        error: error.message,
        details: {
          errorType: error.constructor.name,
          redisInitialized: this.redisInitialized,
          useRedis: this.useRedis
        }
      };

      console.log(`🩺 [Cache] Health check: ${JSON.stringify(healthStatus)}`);
      console.log('⚠️ Cache con problemas:', error.message);

      return healthStatus;
    }
  }

  /**
   * ✅ NUEVO: Método para obtener estadísticas del cache
   */
  async getStats() {
    try {
      const stats = {
        backend: this.useRedis ? 'redis' : 'memory',
        redisInitialized: this.redisInitialized,
        memoryEntries: this.cache.size,
        pendingOperations: this.pending.size,
        timestamp: Date.now()
      };

      if (this.useRedis && redisService.isReady()) {
        try {
          const redisInfo = await redisService.getInfo();
          stats.redis = {
            connected: redisService.isReady(),
            info: redisInfo ? 'available' : 'unavailable'
          };
        } catch (error) {
          stats.redis = {
            connected: false,
            error: error.message
          };
        }
      }

      return stats;
    } catch (error) {
      return {
        backend: 'unknown',
        error: error.message,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Obtiene un valor de la caché o lo genera si no existe
   * ✅ TU MÉTODO ORIGINAL - SIN CAMBIOS
   */
  async get(key, fallback, customTTL) {
    const cached = this.cache.get(key);
    const now = Date.now();
    const ttl = customTTL || this.timeout;

    // Si hay un valor en caché y no ha expirado, devolverlo
    if (cached && now - cached.timestamp < ttl) {
      return cached.value;
    }

    // Si ya hay una petición en curso para esta clave, esperar su resultado
    const pendingPromise = this.pending.get(key);
    if (pendingPromise) {
      return pendingPromise;
    }

    // Crear una nueva promesa para obtener el valor
    const promise = (async () => {
      try {
        const value = await Promise.resolve(fallback());
        this.cache.set(key, { 
          value, 
          timestamp: Date.now(),
          ttl: ttl // Almacenar el TTL usado
        });
        return value;
      } finally {
        this.pending.delete(key);
      }
    })();

    this.pending.set(key, promise);
    return promise;
  }

  /**
   * Invalida una entrada del caché
   * ✅ TU MÉTODO ORIGINAL - SIN CAMBIOS
   */
  invalidate(key) {
    this.cache.delete(key);
    this.pending.delete(key);
  }

  /**
   * Limpia las entradas expiradas del caché
   * ✅ TU MÉTODO ORIGINAL - SIN CAMBIOS
   */
  cleanup() {
    const now = Date.now();
    for (const [key, { timestamp, ttl = this.timeout }] of this.cache.entries()) {
      if (now - timestamp > ttl * 2) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Limpia todos los recursos (intervalos, etc.)
   * ✅ TU MÉTODO ORIGINAL - CON PEQUEÑA ADICIÓN
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.cache.clear();
    this.pending.clear();
    
    // ✅ NUEVO: Desconectar Redis si está conectado
    if (this.useRedis) {
      redisService.disconnect().catch(console.error);
    }
  }
}

// Exportar una única instancia (singleton)
module.exports = new CacheManager();