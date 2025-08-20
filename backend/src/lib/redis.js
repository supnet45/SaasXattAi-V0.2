const { createClient } = require('redis');

/**
 * 🔴 Redis Service - Configuración y Conexión
 * 
 * Responsabilidades:
 * - Gestionar conexión a Redis Cloud
 * - Proporcionar métodos de cache
 * - Manejar reconexiones automáticas
 * - Logging de errores
 */

class RedisService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.connectionAttempts = 0;
    this.maxRetries = parseInt(process.env.REDIS_RETRY_ATTEMPTS) || 3;
  }

  /**
   * Inicializar conexión a Redis
   */
  async connect() {
    try {
      console.log('🔴 [Redis] Iniciando conexión...');
      
      // Configuración del cliente
      const config = {
        url: process.env.REDIS_URL,
        socket: {
          connectTimeout: parseInt(process.env.REDIS_CONNECT_TIMEOUT) || 10000,
          commandTimeout: parseInt(process.env.REDIS_COMMAND_TIMEOUT) || 5000,
          reconnectStrategy: (retries) => {
            if (retries > this.maxRetries) {
              console.error(`🔴 [Redis] Máximo de reintentos alcanzado: ${retries}`);
              return false;
            }
            console.log(`🔴 [Redis] Reintentando conexión... (${retries}/${this.maxRetries})`);
            return Math.min(retries * 100, 3000);
          }
        }
      };

      this.client = createClient(config);

      // Event listeners
      this.setupEventListeners();

      // Conectar
      await this.client.connect();
      
      this.isConnected = true;
      this.connectionAttempts = 0;
      
      console.log('✅ [Redis] Conectado exitosamente');
      
      // Test de conexión
      await this.testConnection();
      
      return this.client;
      
    } catch (error) {
      this.isConnected = false;
      this.connectionAttempts++;
      
      console.error('❌ [Redis] Error de conexión:', {
        message: error.message,
        attempts: this.connectionAttempts,
        url: process.env.REDIS_URL ? 'CONFIGURADO' : 'NO CONFIGURADO'
      });
      
      throw error;
    }
  }

  /**
   * Configurar event listeners
   */
  setupEventListeners() {
    this.client.on('connect', () => {
      console.log('🔄 [Redis] Conectando...');
    });

    this.client.on('ready', () => {
      console.log('✅ [Redis] Cliente listo');
      this.isConnected = true;
    });

    this.client.on('error', (error) => {
      console.error('❌ [Redis] Error:', error.message);
      this.isConnected = false;
    });

    this.client.on('end', () => {
      console.log('🔌 [Redis] Conexión cerrada');
      this.isConnected = false;
    });

    this.client.on('reconnecting', () => {
      console.log('🔄 [Redis] Reconectando...');
    });
  }

  /**
   * Test de conexión
   */
  async testConnection() {
    try {
      const testKey = 'health:check:test';
      const testValue = `test_${Date.now()}`;
      
      // SET con logging específico
      await this.client.set(testKey, testValue, { EX: 10 });
      console.log('✅ [Redis] SET: health:check:test (TTL: 10s)');
      
      // GET para verificar
      const result = await this.client.get(testKey);
      
      // DELETE con conteo
      const deleted = await this.client.del(testKey);
      console.log(`🗑️ [Redis] DEL: health:check:test (${deleted} claves eliminadas)`);
      
      if (result === testValue) {
        console.log('✅ [Redis] Test de conexión exitoso');
        return true;
      } else {
        throw new Error('Test de lectura/escritura falló');
      }
    } catch (error) {
      console.error('❌ [Redis] Test de conexión falló:', error.message);
      throw error;
    }
  }

  /**
   * Obtener cliente Redis
   */
  getClient() {
    if (!this.isConnected || !this.client) {
      throw new Error('Redis no está conectado');
    }
    return this.client;
  }

  /**
   * Verificar si está conectado
   */
  isReady() {
    return this.isConnected && this.client?.isReady;
  }

  /**
   * Métodos de Cache - GET
   */
  async get(key) {
    try {
      if (!this.isReady()) {
        console.warn('⚠️ [Redis] No conectado, saltando GET:', key);
        return null;
      }
      
      const value = await this.client.get(key);
      
      if (value) {
        try {
          return JSON.parse(value);
        } catch {
          return value; // Si no es JSON, devolver como string
        }
      }
      
      return null;
    } catch (error) {
      console.error('❌ [Redis] Error en GET:', { key, error: error.message });
      return null;
    }
  }

  /**
   * Métodos de Cache - SET
   */
  async set(key, value, ttlSeconds = 3600) {
    try {
      if (!this.isReady()) {
        console.warn('⚠️ [Redis] No conectado, saltando SET:', key);
        return false;
      }
      
      const serializedValue = typeof value === 'string' ? value : JSON.stringify(value);
      
      await this.client.set(key, serializedValue, { EX: ttlSeconds });
      
      console.log(`✅ [Redis] SET: ${key} (TTL: ${ttlSeconds}s)`);
      return true;
      
    } catch (error) {
      console.error('❌ [Redis] Error en SET:', { key, error: error.message });
      return false;
    }
  }

  /**
   * Métodos de Cache - DELETE
   */
  async del(key) {
    try {
      if (!this.isReady()) {
        console.warn('⚠️ [Redis] No conectado, saltando DEL:', key);
        return false;
      }
      
      const result = await this.client.del(key);
      console.log(`🗑️ [Redis] DEL: ${key} (${result} claves eliminadas)`);
      return result > 0;
      
    } catch (error) {
      console.error('❌ [Redis] Error en DEL:', { key, error: error.message });
      return false;
    }
  }

  /**
   * Limpiar cache por patrón
   */
  async clearPattern(pattern) {
    try {
      if (!this.isReady()) {
        console.warn('⚠️ [Redis] No conectado, saltando CLEAR PATTERN:', pattern);
        return 0;
      }
      
      const keys = await this.client.keys(pattern);
      
      if (keys.length > 0) {
        const result = await this.client.del(keys);
        console.log(`🧹 [Redis] CLEAR PATTERN: ${pattern} (${result} claves eliminadas)`);
        return result;
      }
      
      return 0;
      
    } catch (error) {
      console.error('❌ [Redis] Error en CLEAR PATTERN:', { pattern, error: error.message });
      return 0;
    }
  }

  /**
   * Desconectar
   */
  async disconnect() {
    try {
      if (this.client) {
        await this.client.quit();
        console.log('🔌 [Redis] Desconectado correctamente');
      }
    } catch (error) {
      console.error('❌ [Redis] Error al desconectar:', error.message);
    } finally {
      this.isConnected = false;
      this.client = null;
    }
  }

  /**
   * Obtener información del servidor
   */
  async getInfo() {
    try {
      if (!this.isReady()) return null;
      
      const info = await this.client.info();
      return info;
    } catch (error) {
      console.error('❌ [Redis] Error obteniendo info:', error.message);
      return null;
    }
  }
}

// Crear instancia singleton
const redisService = new RedisService();

module.exports = redisService;