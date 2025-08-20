// Servicio para N8N
// =================================================================== 
// N8N SERVICE - Multi-Tenant Database Edition
// backend/src/services/n8n.service.js
// ===================================================================

const axios = require('axios');
const { getPool } = require('../database/supabase');

/**
 * N8N Service - Gestión de webhooks y integración con N8N workflows
 * 
 * ✅ CAMBIOS PRINCIPALES:
 * - Eliminado Map() en memoria
 * - Lee/escribe directamente tabla 'users' 
 * - Multi-tenant real con persistencia
 * - Configuración por usuario (no por tenant genérico)
 * 
 * Responsabilidades:
 * - Gestionar configuraciones de webhook por usuario
 * - Procesar mensajes WhatsApp → N8N
 * - Manejar respuestas N8N → WhatsApp
 * - Logging y monitoreo de conectividad
 * - Persistir configuraciones en base de datos
 */
class N8nService {
  constructor(io = null) {
    this.io = io; // Socket.IO para real-time updates
    this.pool = getPool(); // Pool de conexiones PostgreSQL
    
    // Configuración por defecto
    this.defaultTimeout = 30000; // 30 segundos
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 segundo inicial
  }

  /**
   * Logging estructurado consistente con WhatsApp service
   */
  log(message, level = 'info', data = null, userId = null) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}] [N8nService]`;
    const userPrefix = userId ? `[User:${userId}]` : '';
    
    const logFunction = {
      'error': console.error,
      'warn': console.warn,
      'info': console.log,
      'debug': console.log,
      'success': console.log
    }[level] || console.log;
    
    if (data) {
      logFunction(`${prefix}${userPrefix} ${message}`, data);
    } else {
      logFunction(`${prefix}${userPrefix} ${message}`);
    }
  }

  /**
   * ✅ NUEVO: Obtener configuración de usuario desde base de datos
   */
  async getUserConfig(userId) {
    try {
      const client = await this.pool.connect();
      try {
        const result = await client.query(
          'SELECT id, webhook_url, webhook_active, tenant_id, role FROM users WHERE id = $1',
          [userId]
        );

        if (result.rows.length === 0) {
          throw new Error(`Usuario ${userId} no encontrado`);
        }

        const user = result.rows[0];
        
        return {
          userId: user.id,
          tenantId: user.tenant_id,
          webhookUrl: user.webhook_url,
          role: user.role,
          configured: !!user.webhook_url,
          enabled: user.webhook_active
        };

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error obteniendo configuración de usuario', 'error', { 
        userId, 
        error: error.message 
      }, userId);
      throw error;
    }
  }

  /**
   * ✅ NUEVO: Actualizar webhook_url en base de datos
   */
  async updateUserWebhook(userId, webhookUrl) {
    try {
      const client = await this.pool.connect();
      try {
        const result = await client.query(
          'UPDATE users SET webhook_url = $1, updated_at = NOW() WHERE id = $2 RETURNING id, webhook_url, webhook_active, tenant_id',
          [webhookUrl, userId]
        );

        if (result.rows.length === 0) {
          throw new Error(`Usuario ${userId} no encontrado`);
        }

        const user = result.rows[0];
        
        this.log('Webhook actualizado en base de datos', 'success', { 
          userId, 
          hasWebhook: !!webhookUrl 
        }, userId);

        return {
          userId: user.id,
          tenantId: user.tenant_id,
          webhookUrl: user.webhook_url,
          configured: !!user.webhook_url,
          enabled: user.webhook_active
        };

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error actualizando webhook de usuario', 'error', { 
        userId, 
        error: error.message 
      }, userId);
      throw error;
    }
  }

  /**
   * ✅ MODIFICADO: Inicializar configuración para un usuario específico
   */
  async initializeUser(userId, webhookUrl, settings = {}) {
    try {
      this.log('Inicializando configuración de usuario', 'info', { userId, webhookUrl }, userId);
      
      // Actualizar en base de datos
      const config = await this.updateUserWebhook(userId, webhookUrl);
      
      this.log('Usuario inicializado correctamente', 'success', config, userId);
      
      // Emitir evento Socket.IO si disponible
      if (this.io && config.tenantId) {
        this.io.to(`tenant-${config.tenantId}`).emit('n8n:config:updated', {
          status: 'initialized',
          config: this.sanitizeConfig(config)
        });
      }

      return config;

    } catch (error) {
      this.log('Error inicializando usuario', 'error', { 
        userId, 
        error: error.message,
        stack: error.stack 
      }, userId);
      throw error;
    }
  }

  /**
   * ✅ NUEVO: Actualizar estado activo del webhook
   */
  async updateWebhookActive(userId, active) {
    try {
      const client = await this.pool.connect();
      try {
        const result = await client.query(
          'UPDATE users SET webhook_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id, webhook_url, webhook_active, tenant_id',
          [active, userId]
        );

        if (result.rows.length === 0) {
          throw new Error(`Usuario ${userId} no encontrado`);
        }

        const user = result.rows[0];
        
        this.log(`Webhook ${active ? 'activado' : 'desactivado'} en base de datos`, 'success', { 
          userId, 
          active 
        }, userId);

        return {
          userId: user.id,
          tenantId: user.tenant_id,
          webhookUrl: user.webhook_url,
          configured: !!user.webhook_url,
          enabled: user.webhook_active
        };

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error actualizando estado de webhook', 'error', { 
        userId, 
        error: error.message 
      }, userId);
      throw error;
    }
  }

  /**
   * ✅ MODIFICADO: Habilitar/deshabilitar webhook para un usuario (toggle functionality)
   */
  async toggleWebhook(userId, enabled) {
    try {
      this.log(`${enabled ? 'Habilitando' : 'Deshabilitando'} webhook`, 'info', { userId, enabled }, userId);
      
      // Obtener configuración actual del usuario
      const currentConfig = await this.getUserConfig(userId);
      
      if (!currentConfig.webhookUrl && enabled) {
        throw new Error('No se puede habilitar: webhook_url no configurado');
      }

      // Si se está habilitando, probar conectividad
      if (enabled && currentConfig.webhookUrl) {
        const testResult = await this.testConnection(userId);
        if (!testResult.success) {
          throw new Error(`Test de conexión falló: ${testResult.error}`);
        }
      }

      // Actualizar estado activo en base de datos
      const updatedConfig = await this.updateWebhookActive(userId, enabled);
      
      this.log(`Webhook ${enabled ? 'habilitado' : 'deshabilitado'} exitosamente`, 'success', updatedConfig, userId);
      
      // Emitir evento Socket.IO
      if (this.io && updatedConfig.tenantId) {
        this.io.to(`tenant-${updatedConfig.tenantId}`).emit('n8n:webhook:toggled', {
          enabled: updatedConfig.enabled,
          status: updatedConfig.enabled ? 'connected' : 'disconnected',
          timestamp: new Date().toISOString()
        });
      }

      return {
        success: true,
        enabled: updatedConfig.enabled,
        status: updatedConfig.enabled ? 'connected' : 'disconnected',
        lastUpdated: new Date().toISOString()
      };

    } catch (error) {
      this.log('Error en toggle webhook', 'error', { 
        userId, 
        enabled,
        error: error.message 
      }, userId);
      
      return {
        success: false,
        enabled: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * ✅ MODIFICADO: Probar conectividad del webhook
   */
  async testConnection(userId) {
    try {
      this.log('Probando conectividad del webhook', 'info', { userId }, userId);
      
      const config = await this.getUserConfig(userId);
      if (!config.webhookUrl) {
        throw new Error('URL de webhook no configurada para este usuario');
      }

      const testPayload = {
        test: true,
        message: 'Test de conectividad',
        timestamp: new Date().toISOString(),
        userId: userId,
        tenantId: config.tenantId
      };

      const startTime = Date.now();
      
      const response = await axios.post(config.webhookUrl, testPayload, {
        timeout: this.defaultTimeout,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'N8nService/1.0'
        }
      });

      const responseTime = Date.now() - startTime;

      this.log('Test de conexión exitoso', 'success', { 
        userId,
        responseTime,
        status: response.status 
      }, userId);

      return {
        success: true,
        responseTime,
        status: response.status,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.log('Test de conexión falló', 'error', { 
        userId,
        error: error.message,
        code: error.code
      }, userId);

      return {
        success: false,
        error: error.message,
        code: error.code,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * ✅ MODIFICADO: Obtener estado actual de un usuario
   */
  async getStatus(userId) {
    try {
      const config = await this.getUserConfig(userId);
      
      return {
        configured: config.configured,
        enabled: config.enabled,
        status: config.enabled ? 'connected' : 'disconnected',
        webhookUrl: config.webhookUrl,
        tenantId: config.tenantId,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      this.log('Error obteniendo estado de usuario', 'error', { 
        userId, 
        error: error.message 
      }, userId);
      
      return {
        configured: false,
        enabled: false,
        status: 'error',
        webhookUrl: null,
        error: error.message
      };
    }
  }

  /**
   * ✅ MODIFICADO: Obtener configuración sanitizada (sin datos sensibles)
   */
  sanitizeConfig(config) {
    const { webhookUrl, ...sanitized } = config;
    return {
      ...sanitized,
      webhookUrl: webhookUrl ? '***configured***' : null
    };
  }

  /**
   * ✅ MODIFICADO: Obtener estadísticas desde base de datos
   */
  async getStats() {
    try {
      const client = await this.pool.connect();
      try {
        const result = await client.query(`
          SELECT 
            COUNT(*) as total_users,
            COUNT(CASE WHEN webhook_url IS NOT NULL THEN 1 END) as users_with_webhook,
            COUNT(CASE WHEN webhook_active = true THEN 1 END) as users_with_active_webhook,
            COUNT(DISTINCT tenant_id) as total_tenants
          FROM users
        `);

        const stats = result.rows[0];
        
        return {
          totalUsers: parseInt(stats.total_users),
          usersWithWebhook: parseInt(stats.users_with_webhook),
          usersWithActiveWebhook: parseInt(stats.users_with_active_webhook),
          totalTenants: parseInt(stats.total_tenants),
          timestamp: new Date().toISOString()
        };

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error obteniendo estadísticas', 'error', { error: error.message });
      return {
        totalUsers: 0,
        usersWithWebhook: 0,
        usersWithActiveWebhook: 0,
        totalTenants: 0,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * ✅ NUEVO: Enviar mensaje a N8N workflow
   */
  async sendToWorkflow(userId, payload) {
    try {
      const config = await this.getUserConfig(userId);
      
      if (!config.enabled || !config.webhookUrl) {
        throw new Error('Webhook no habilitado para este usuario');
      }

      const response = await axios.post(config.webhookUrl, {
        ...payload,
        userId: userId,
        tenantId: config.tenantId,
        timestamp: new Date().toISOString()
      }, {
        timeout: this.defaultTimeout,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'N8nService/1.0'
        }
      });

      this.log('Mensaje enviado a workflow', 'success', { 
        userId, 
        status: response.status 
      }, userId);

      return {
        success: true,
        status: response.status,
        data: response.data
      };

    } catch (error) {
      this.log('Error enviando a workflow', 'error', { 
        userId, 
        error: error.message 
      }, userId);

      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = N8nService;