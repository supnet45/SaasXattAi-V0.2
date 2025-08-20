const WhatsAppService = require('./whatsapp.service');
const StatisticsWhatsAppService = require('../services/statistics-whatsapp.service');
const fs = require('fs').promises;
const path = require('path');
const cacheManager = require('../lib/cache.manager');

class SessionManager {
  constructor(io) {
    this.io = io; // Almacenar la instancia de Socket.IO
    this.sessions = new Map();
    this.statisticsServices = new Map(); // ✅ NUEVO: Map para statistics services
    this.logLevels = ['error', 'warn', 'info', 'debug'];
    this.currentLogLevel = 'debug';
  }

  startSession(sessionId, userId) {
    if (this.sessions.has(sessionId)) {
      console.log(`✅ [SessionManager] Sesión ${sessionId} ya existe, retornando instancia existente`);
      return this.sessions.get(sessionId);
    }

    console.log(`🚀 [SessionManager] Creando nueva sesión para sessionId: ${sessionId}, userId: ${userId}`);
    const session = new WhatsAppService(sessionId, this.io, userId);
    
    // ✅ NUEVO: Crear e iniciar Statistics Service
    console.log(`📊 [SessionManager] Creando Statistics Service para ${sessionId}`);
    const statisticsService = new StatisticsWhatsAppService(session);
    statisticsService.startCapturing();
    
    // Almacenar ambos services
    this.sessions.set(sessionId, session);
    this.statisticsServices.set(sessionId, statisticsService); // ✅ NUEVO
    
    // Registrar sesión en Redis
    cacheManager.set(`session:activity:${sessionId}`, {
      last_seen: new Date().toISOString(),
      status: 'loading',
      recovery_attempts: 0,
      last_error: null
    }, 90).then(() => {
      console.log(`✅ [SessionManager] Sesión ${sessionId} registrada en Redis`);
    }).catch((error) => {
      console.error(`❌ [SessionManager] Error al registrar sesión ${sessionId} en Redis:`, error.message);
    });

    session.initialize();
    return session;
  }

  getSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      console.log(`❌ [SessionManager] Sesión ${sessionId} no encontrada en el Map`);
    }
    return session;
  }

  stopSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session) {
      console.log(`🛑 [SessionManager] Deteniendo sesión ${sessionId}`);
      return session.logout().then(async () => {
        // ✅ NUEVO: Detener y limpiar Statistics Service
        const statisticsService = this.statisticsServices.get(sessionId);
        if (statisticsService) {
          statisticsService.stopCapturing();
          this.statisticsServices.delete(sessionId);
          console.log(`📊 [SessionManager] Statistics Service detenido para ${sessionId}`);
        }
        
        // Actualizar estado en Redis al detener
        await cacheManager.set(`session:activity:${sessionId}`, {
          last_seen: new Date().toISOString(),
          status: 'stopped',
          recovery_attempts: 0,
          last_error: null
        }, 90);
        this.sessions.delete(sessionId);
        console.log(`✅ [SessionManager] Sesión ${sessionId} detenida y eliminada del Map`);
        return { success: true, message: 'Session stopped successfully' };
      });
    }
    console.log(`ℹ️ [SessionManager] No hay sesión para detener: ${sessionId}`);
    return Promise.resolve({ success: true, message: 'No session to stop' });
  }

  /**
   * ✅ NUEVO: Obtener Statistics Service para una sesión
   */
  getStatisticsService(sessionId) {
    console.log(`[SessionManager] Buscando statisticsService para sessionId: ${sessionId}`);
    const statisticsService = this.statisticsServices.get(sessionId);
    if (!statisticsService) {
      console.log(`⚠️ [SessionManager] Statistics Service no encontrado para ${sessionId}`, { 
        sessionId,
        availableServices: Array.from(this.statisticsServices.keys())
      });
    } else {
      console.log(`✅ [SessionManager] Statistics Service encontrado para ${sessionId}`);
    }
    return statisticsService;
  }

  getAllSessions() {
    console.log(`📋 [SessionManager] Retornando ${this.sessions.size} sesiones activas`);
    const sessions = [];
    for (const [sessionId, session] of this.sessions) {
      const hasStatistics = this.statisticsServices.has(sessionId);
      sessions.push({
        sessionId,
        isReady: session.isReady,
        isAuthenticated: session.isAuthenticated,
        isConnected: session.isConnected(),
        hasStatistics: hasStatistics, // ✅ NUEVO
        lastActivity: session.lastActivity || Date.now()
      });
    }
    return new Map(sessions.map(s => [s.sessionId, s]));
  }

  async restoreSessions(sessionIds) {
    console.log(`🔄 [SessionManager] Restaurando sesiones: ${sessionIds.join(', ')}`);
    for (const sessionId of sessionIds) {
      try {
        // Verificar si la sesión existe en .wwebjs_auth
        const sessionPath = path.join(process.cwd(), '.wwebjs_auth', `session-${sessionId}`);
        const sessionExists = await fs.access(sessionPath).then(() => true).catch(() => false);

        if (sessionExists) {
          console.log(`✅ [SessionManager] Sesión encontrada en ${sessionPath}, iniciando restauración`);
          // Crear instancia de WhatsAppService sin userId específico (se asignará en runtime)
          const session = this.startSession(sessionId, null);
          
          // Registrar estado inicial en Redis
          await cacheManager.set(`session:activity:${sessionId}`, {
            last_seen: new Date().toISOString(),
            status: 'loading',
            recovery_attempts: 0,
            last_error: null
          }, 90);
          console.log(`✅ [SessionManager] Sesión ${sessionId} restaurada y registrada`);
        } else {
          console.log(`⚠️ [SessionManager] No se encontró sesión en ${sessionPath}, omitiendo`);
        }
      } catch (error) {
        console.error(`❌ [SessionManager] Error restaurando sesión ${sessionId}:`, error.message);
      }
    }
  }
}

// Exportar una única instancia del gestor (Singleton)
let sessionManagerInstance = null;

const initializeSessionManager = (io) => {
  if (!sessionManagerInstance) {
    sessionManagerInstance = new SessionManager(io);
  }
  return sessionManagerInstance;
};

const getSessionManager = () => {
  if (!sessionManagerInstance) {
    throw new Error('El SessionManager no ha sido inicializado. Llama a initializeSessionManager primero.');
  }
  return sessionManagerInstance;
};

module.exports = { initializeSessionManager, getSessionManager };