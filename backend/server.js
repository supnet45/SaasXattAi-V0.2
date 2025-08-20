// backend/server.js

// 1. Cargar Variables de Entorno y Validación
require("dotenv").config();
const requiredEnvVars = ["DB_HOST", "DB_USER", "DB_PASSWORD", "JWT_SECRET"];
const missingEnvVars = requiredEnvVars.filter((v) => !process.env[v]);
if (missingEnvVars.length) {
  console.error("❌ Variables de entorno faltantes:", missingEnvVars);
  process.exit(1);
}

// 2. Importar Módulos
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const compression = require("compression");
const http = require("http");
const { Server } = require("socket.io");
const cookieParser = require("cookie-parser"); // ✅ Añadir cookie-parser

// 3. Importar Rutas y Servicios
const pool = require("./src/database/supabase");
const healthRoutes = require("./src/routes/health.routes");
const authRoutes = require("./src/routes/auth.routes");
const tenantRoutes = require("./src/routes/tenant.routes");
const userRoutes = require("./src/routes/user.routes");
const whatsappRoutes = require("./src/routes/whatsapp.routes");
const whatsappBusinessRoutes = require("./src/routes/whatsapp.business.routes");
const whatsappChatRoutes = require("./src/routes/whatsapp.chat.routes");
const whatsappChatTestRoutes = require("./src/routes/whatsapp.chat.test.routes");
const integrationRoutes = require("./src/routes/integration.routes");
// ✅ NUEVO: Importar rutas de Retell
const retellRoutes = require("./src/routes/retell.routes");
// ✅ NUEVO: Importar rutas de diagnósticos
const diagnosticsRoutes = require("./src/routes/diagnostics");
// ✅ NUEVO: Importar rutas de N8N
const n8nRoutes = require("./src/routes/n8n.routes");

// ✅ Importar el manejador de chat
const chatHandler = require('./socketHandlers/chatHandler');
// ✅ NUEVO: Importar cache manager al inicio del archivo (después de las otras importaciones)
const cacheManager = require('./src/lib/cache.manager');
// ✅ FIX: Importar el session manager para inicialización y health checks
const { initializeSessionManager, getSessionManager } = require('./src/services/session.manager');

// 4. Configuración de la App
const app = express();
const config = {
  port: parseInt(process.env.PORT) || 3001,
  host: process.env.HOST || "0.0.0.0",
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL,
  corsOrigin: process.env.CORS_ORIGIN,
  isProduction: process.env.NODE_ENV === "production",
};

// 5. Seguridad y CORS
if (config.isProduction) app.use(helmet());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.isProduction ? 100 : 1000,
});
app.use(limiter);
app.use(compression());

// CORS
const allowed = config.corsOrigin
  ? config.corsOrigin.split(",").map((o) => o.trim())
  : [];
if (config.frontendUrl && !allowed.includes(config.frontendUrl))
  allowed.push(config.frontendUrl);
if (!config.isProduction)
  allowed.push("http://localhost:3000", "http://127.0.0.1:3000");

console.log("🔗 CORS allowed origins:", allowed);

app.use(
  cors({
    origin: (origin, cb) => {
      console.log("🔗 CORS request from origin:", origin);
      
      // Permitir requests sin origin (Postman, curl, etc.)
      if (!origin) {
        return cb(null, true);
      }
      
      // Verificar origins configurados
      if (allowed.includes(origin)) {
        return cb(null, true);
      }
      
      // En desarrollo: permitir túneles automáticamente
      if (!config.isProduction) {
        const isTunnel = origin.includes('.devtunnels.ms') || 
                        origin.includes('.github.dev') || 
                        origin.includes('.gitpod.io') ||
                        origin.includes('.codespaces.live');
        
        if (isTunnel) {
          console.log("🌐 CORS permitido para túnel:", origin);
          return cb(null, true);
        }
      }
      
      console.log("❌ CORS blocked origin:", origin);
      cb(new Error("CORS"));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cache-Control']
  })
);

// 6. Parsing y Logging
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser()); // ✅ Usar cookie-parser
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// 7. Health Checks
app.get("/health", async (req, res) => {
  try {
    const client = await pool.connect();
    await client.query("SELECT 1");
    client.release();
    return res.json({ status: "OK", database: "connected" });
  } catch {
    return res.status(503).json({ status: "ERROR", database: "disconnected" });
  }
});

// ✅ Multi-tenant Health Check WhatsApp
app.get("/health/whatsapp", (req, res) => {
  try {
    const sessionManager = getSessionManager();
    const allSessions = sessionManager.getAllSessions();
    
    let connectedSessions = 0;
    let totalSessions = allSessions.size;
    
    for (const [sessionId, session] of allSessions.entries()) {
      if (session.isConnected()) {
        connectedSessions++;
      }
    }
    
    const isHealthy = totalSessions > 0 && connectedSessions > 0;
    
    return res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? "OK" : "PARTIAL",
      whatsapp: {
        totalSessions,
        connectedSessions,
        status: connectedSessions > 0 ? "connected" : "disconnected"
      }
    });
    
  } catch (error) {
    return res.status(503).json({ 
      status: "ERROR", 
      whatsapp: "service_unavailable",
      error: error.message 
    });
  }
});

// ✅ NUEVO: Health Check Retell
app.get("/health/retell", async (req, res) => {
  try {
    // Verificar configuración básica
    const hasApiKey = !!process.env.RETELL_API_KEY && process.env.RETELL_API_KEY !== 'rtk_tu_clave_api_aqui';
    const hasLlmId = !!process.env.RETELL_LLM_ID;
    
    if (!hasApiKey) {
      return res.status(503).json({
        status: "ERROR",
        retell: "missing_api_key",
        message: "RETELL_API_KEY no está configurada"
      });
    }
    
    // TODO: Cuando el servicio esté totalmente integrado, hacer una llamada real a la API
    const isHealthy = hasApiKey && hasLlmId;
    
    return res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? "OK" : "PARTIAL",
      retell: {
        hasApiKey,
        hasLlmId,
        apiBase: process.env.RETELL_API_BASE || 'https://api.retellai.com',
        status: isHealthy ? "configured" : "incomplete_config"
      }
    });
    
  } catch (error) {
    return res.status(503).json({ 
      status: "ERROR", 
      retell: "service_unavailable",
      error: error.message 
    });
  }
});

// ✅ NUEVO: Health Check Redis
app.get("/health/redis", async (req, res) => {
  try {
    const cacheHealth = await cacheManager.healthCheck();
    const isHealthy = cacheHealth.status === 'healthy';
    return res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? "OK" : "ERROR",
      redis: {
        status: cacheHealth.status,
        backend: cacheHealth.backend,
        connected: cacheHealth.status === 'healthy',
        timestamp: cacheHealth.timestamp,
        error: cacheHealth.error || null
      }
    });
  } catch (error) {
    return res.status(503).json({ 
      status: "ERROR", 
      redis: "service_unavailable",
      error: error.message 
    });
  }
});

// ✅ NUEVO: Health Check General (combina todos los servicios)
app.get("/health/all", async (req, res) => {
  try {
    const healthChecks = {};
    
    // Database check
    try {
      const client = await pool.connect();
      await client.query("SELECT 1");
      client.release();
      healthChecks.database = { status: "OK", connected: true };
    } catch (error) {
      healthChecks.database = { status: "ERROR", connected: false, error: error.message };
    }
    
    // WhatsApp check
    try {
      const sessionManager = getSessionManager();
      const allSessions = sessionManager.getAllSessions();
      const connectedSessions = Array.from(allSessions.values()).filter(s => s.isConnected()).length;
      
      healthChecks.whatsapp = {
        status: connectedSessions > 0 ? "OK" : "PARTIAL",
        totalSessions: allSessions.size,
        connectedSessions
      };
    } catch (error) {
      healthChecks.whatsapp = { status: "ERROR", error: error.message };
    }
    
    // Retell check
    const hasRetellApiKey = !!process.env.RETELL_API_KEY && process.env.RETELL_API_KEY !== 'rtk_tu_clave_api_aqui';
    healthChecks.retell = {
      status: hasRetellApiKey ? "OK" : "ERROR",
      configured: hasRetellApiKey,
      hasLlmId: !!process.env.RETELL_LLM_ID
    };

    // ✅ Redis check
    try {
      const cacheHealth = await cacheManager.healthCheck();
      healthChecks.redis = {
        status: cacheHealth.status === 'healthy' ? "OK" : "ERROR",
        backend: cacheHealth.backend,
        connected: cacheHealth.status === 'healthy',
        timestamp: cacheHealth.timestamp,
        error: cacheHealth.error || null
      };
    } catch (error) {
      healthChecks.redis = {
        status: "ERROR",
        backend: null,
        connected: false,
        error: error.message
      };
    }
    
    // Determinar estado general
    const allServicesOK = Object.values(healthChecks).every(service => service.status === "OK");
    const anyServiceError = Object.values(healthChecks).some(service => service.status === "ERROR");
    
    let overallStatus = "OK";
    if (anyServiceError) overallStatus = "ERROR";
    else if (!allServicesOK) overallStatus = "PARTIAL";
    
    return res.status(overallStatus === "OK" ? 200 : 503).json({
      status: overallStatus,
      timestamp: Date.now(),
      services: healthChecks
    });
    
  } catch (error) {
    return res.status(503).json({
      status: "ERROR",
      error: error.message,
      timestamp: Date.now()
    });
  }
});

// 8. Rutas API
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tenants", tenantRoutes);
app.use("/api/users", userRoutes);
app.use("/api/whatsapp", whatsappRoutes);
app.use("/api/whatsapp/business", whatsappBusinessRoutes);
app.use("/api/whatsapp/chat", whatsappChatRoutes);
if (config.nodeEnv === 'development') {
  app.use("/api/test/whatsapp/chat", whatsappChatTestRoutes);
  console.log('⚠️ [DEV] Rutas de prueba WhatsApp habilitadas');
}
app.use("/api/integration", integrationRoutes);

// ✅ NUEVO: Rutas de Retell
app.use("/api/retell", retellRoutes);
console.log('✅ Rutas de Retell.ai configuradas en /api/retell');

// ✅ NUEVO: Rutas de diagnósticos
app.use("/api/diagnostics", diagnosticsRoutes);
console.log('✅ Rutas de diagnósticos configuradas en /api/diagnostics');

// ✅ NUEVO: Rutas de N8N
app.use("/api/n8n", n8nRoutes);
console.log('✅ Rutas de N8N configuradas en /api/n8n');

// 9. Rutas Personalizadas (Legacy - mantener por compatibilidad)
app.get("/retell/agents", (req, res) => {
  console.log('⚠️ [DEPRECATED] Ruta legacy /retell/agents usada. Migrar a /api/retell/agents');
  res.json({ 
    agents: [],
    deprecated: true,
    message: "Esta ruta está deprecada. Usar /api/retell/agents",
    newEndpoint: "/api/retell/agents"
  });
});

// ===============================
// DEBUG ENDPOINTS (Solo desarrollo)
// ===============================
if (config.nodeEnv === 'development') {
  console.log('🛠️ [DEBUG] Endpoints de debug habilitados');
  
  // Debug Redis - Ver todas las claves
  app.get("/debug/redis/keys", async (req, res) => {
    try {
      const redisService = require('./src/lib/redis');
      
      if (!redisService.isReady()) {
        return res.status(503).json({
          error: "Redis no está conectado",
          status: "disconnected",
          timestamp: Date.now()
        });
      }

      const client = redisService.getClient();
      
      // Obtener todas las claves
      const allKeys = await client.keys('*');
      
      // Filtrar claves de WhatsApp
      const whatsappKeys = allKeys.filter(key => key.startsWith('whatsapp:'));
      const healthKeys = allKeys.filter(key => key.startsWith('health:'));
      
      // Obtener información de cada clave de WhatsApp (máximo 10)
      const keyInfo = {};
      
      for (const key of whatsappKeys.slice(0, 10)) {
        try {
          const ttl = await client.ttl(key);
          const type = await client.type(key);
          const value = await client.get(key);
          
          keyInfo[key] = {
            type,
            ttl: ttl === -1 ? 'never' : `${ttl}s`,
            size: value ? value.length : 0,
            preview: value ? value.substring(0, 200) + '...' : null,
            hasData: !!value
          };
        } catch (err) {
          keyInfo[key] = { error: err.message };
        }
      }

      res.json({
        success: true,
        redis: {
          status: "connected",
          totalKeys: allKeys.length,
          whatsappKeys: whatsappKeys.length,
          healthKeys: healthKeys.length,
          keysByType: {
            all: allKeys.slice(0, 20), // Solo primeras 20
            whatsapp: whatsappKeys,
            health: healthKeys
          },
          whatsappKeyDetails: keyInfo
        },
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('❌ [DEBUG] Error obteniendo claves de Redis:', error);
      res.status(500).json({
        error: error.message,
        stack: config.nodeEnv === 'development' ? error.stack : undefined,
        timestamp: Date.now()
      });
    }
  });

  // Debug Redis - Ver clave específica
  app.get("/debug/redis/key/:keyName(*)", async (req, res) => {
    try {
      const keyName = req.params.keyName;
      const redisService = require('./src/lib/redis');
      
      if (!redisService.isReady()) {
        return res.status(503).json({ 
          error: "Redis no conectado",
          key: keyName 
        });
      }

      const client = redisService.getClient();
      const value = await client.get(keyName);
      const ttl = await client.ttl(keyName);
      const type = await client.type(keyName);

      if (!value) {
        return res.status(404).json({ 
          error: "Clave no encontrada",
          key: keyName,
          exists: false
        });
      }

      // Intentar parsear como JSON
      let parsedValue = value;
      let isJSON = false;
      try {
        parsedValue = JSON.parse(value);
        isJSON = true;
      } catch {
        // Mantener como string si no es JSON
      }

      res.json({
        success: true,
        key: keyName,
        type,
        ttl: ttl === -1 ? 'never' : `${ttl}s`,
        isJSON,
        value: parsedValue,
        rawValue: isJSON ? value : undefined,
        rawSize: value.length,
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('❌ [DEBUG] Error obteniendo clave de Redis:', error);
      res.status(500).json({ 
        error: error.message,
        key: req.params.keyName
      });
    }
  });

  // Debug Cache Manager
  app.get("/debug/cache/status", async (req, res) => {
    try {
      const cacheManager = require('./src/lib/cache.manager');
      
      const healthCheck = await cacheManager.healthCheck();
      
      res.json({
        success: true,
        cache: {
          healthCheck,
          useRedis: cacheManager.useRedis,
          redisInitialized: cacheManager.redisInitialized,
          backend: healthCheck.backend
        },
        timestamp: Date.now()
      });
      
    } catch (error) {
      res.status(500).json({
        error: error.message,
        timestamp: Date.now()
      });
    }
  });
  
} else {
  console.log('🔒 [PROD] Endpoints de debug deshabilitados en producción');
}

// 10. Error Handlers
app.use("*", (req, res) =>
  res.status(404).json({ error: "Ruta no encontrada" })
);
app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  const code = err.status || 500;
  res
    .status(code)
    .json({
      error: true,
      message:
        config.isProduction && code === 500 ? "Error interno" : err.message,
    });
});

// 11. Configuración de Socket.IO
const defaultIOOptions = {
  cors: { origin: allowed, methods: ["GET", "POST"], credentials: true },
  path: "/socket.io",
  transports: ["websocket", "polling"],
  allowEIO3: true
};

const server = http.createServer(app);
const io = new Server(server, defaultIOOptions);

// ✅ Hacer io disponible globalmente para que los controllers puedan accederlo
app.locals.io = io;

// ✅ CRÍTICO: También configurar global.io como respaldo
global.io = io;

console.log('✅ [Server] Socket.IO configurado globalmente');
console.log('📡 [Server] app.locals.io:', !!app.locals.io);
console.log('🌍 [Server] global.io:', !!global.io);

// ✅ Configurar namespace de WhatsApp (requerido por WhatsAppService)
const whatsappNamespace = io.of('/whatsapp');

whatsappNamespace.on('connection', (socket) => {
  console.log(`🔌 Cliente conectado a namespace WhatsApp: ${socket.id}`);
  
  // Obtener sessionId de la query string
  const sessionId = socket.handshake.query.sessionId || 'default-session';
  socket.sessionId = sessionId;
  
  console.log(`👤 SessionId identificado: ${sessionId} para socket: ${socket.id}`);
  
  // Auto-unirse a la sala de la sesión
  socket.join(sessionId);
  console.log(`🏠 Socket ${socket.id} auto-unido a sala: ${sessionId}`);
  
  // ✅ Evento para unirse manualmente a una sala (opcional)
  socket.on('join_session', (requestedSessionId) => {
    const finalSessionId = requestedSessionId || sessionId;
    
    console.log(`🏠 Cliente ${socket.id} solicita unirse a la sala: ${finalSessionId}`);
    
    // Dejar salas anteriores (excepto la sala personal del socket)
    socket.rooms.forEach(room => {
      if (room !== socket.id) {
        socket.leave(room);
        console.log(`🚪 Socket ${socket.id} salió de la sala: ${room}`);
      }
    });
    
    // Unirse a la nueva sala
    socket.join(finalSessionId);
    socket.sessionId = finalSessionId;
    
    console.log(`✅ Socket ${socket.id} se unió a la sala: ${finalSessionId}`);
    
    // Confirmar al cliente
    socket.emit('joined_session', {
      sessionId: finalSessionId,
      socketId: socket.id,
      timestamp: Date.now()
    });
  });
  
  // ✅ Evento para salir de una sala
  socket.on('leave_session', (sessionIdToLeave) => {
    const targetSession = sessionIdToLeave || socket.sessionId;
    
    if (targetSession) {
      console.log(`🚪 Socket ${socket.id} saliendo de la sala: ${targetSession}`);
      socket.leave(targetSession);
    }
  });
  
  // ✅ Ping/Pong para mantener conexión activa
  socket.on('ping', (data) => {
    socket.emit('pong', {
      ...data,
      serverTimestamp: Date.now(),
      sessionId: socket.sessionId
    });
  });
  
  // ✅ Evento para obtener estado de sesión
  socket.on('get_session_status', async (sessionId, callback) => {
    try {
      const sessionManager = getSessionManager();
      const targetSessionId = sessionId || socket.sessionId;
      const session = sessionManager.getSession(targetSessionId);
      
      const status = {
        exists: !!session,
        isConnected: session ? session.isConnected() : false,
        isReady: session ? session.isReady : false,
        isAuthenticated: session ? session.isAuthenticated : false,
        sessionId: targetSessionId,
        timestamp: Date.now()
      };
      
      if (callback && typeof callback === 'function') {
        callback(status);
      } else {
        socket.emit('session_status_response', status);
      }
    } catch (error) {
      console.error('Error obteniendo estado de sesión:', error);
      const errorStatus = {
        exists: false,
        error: error.message,
        sessionId: sessionId || socket.sessionId,
        timestamp: Date.now()
      };
      
      if (callback && typeof callback === 'function') {
        callback(errorStatus);
      } else {
        socket.emit('session_status_error', errorStatus);
      }
    }
  });
  
  // ✅ Manejo de desconexión
  socket.on('disconnect', (reason) => {
    console.log(`🔌 Cliente desconectado del namespace WhatsApp: ${socket.id}, razón: ${reason}`);
    
    if (socket.sessionId) {
      socket.to(socket.sessionId).emit('user_left_session', {
        socketId: socket.id,
        sessionId: socket.sessionId,
        reason,
        timestamp: Date.now()
      });
    }
  });
  
  // ✅ Manejo de errores
  socket.on('error', (error) => {
    console.error(`❌ Error en socket WhatsApp ${socket.id}:`, error);
    socket.emit('socket_error', {
      message: 'Error en la conexión WhatsApp',
      timestamp: Date.now(),
      sessionId: socket.sessionId
    });
  });
});

// ✅ Configurar namespace de Chat (requerido por WhatsAppService)
const chatNamespace = io.of('/chat');

chatNamespace.on('connection', (socket) => {
  console.log(`💬 Cliente conectado a namespace Chat: ${socket.id}`);
  
  // ✅ Obtener sessionId de la query string (importante para multi-tenant)
  const sessionId = socket.handshake.query.sessionId || 'default-session';
  socket.sessionId = sessionId;
  
  // Auto-unirse a la sala de chat
  socket.join(sessionId);
  console.log(`💬 Socket ${socket.id} unido a sala de chat: ${sessionId}`);
  
  socket.on('join_chat_session', (requestedSessionId) => {
    const finalSessionId = requestedSessionId || sessionId;
    socket.rooms.forEach(room => {
      if (room !== socket.id) {
        socket.leave(room);
      }
    });
    socket.join(finalSessionId);
    socket.sessionId = finalSessionId;
    socket.emit('joined_chat_session', {
      sessionId: finalSessionId,
      socketId: socket.id,
      timestamp: Date.now()
    });
  });
  
  socket.on('disconnect', (reason) => {
    console.log(`💬 Cliente desconectado del namespace Chat: ${socket.id}, razón: ${reason}`);
  });
});

// ✅ NUEVO: Función para validar configuración de Retell
function validateRetellConfiguration() {
  const errors = [];
  const warnings = [];
  
  // Verificar API Key
  if (!process.env.RETELL_API_KEY) {
    errors.push('RETELL_API_KEY no está configurada');
  } else if (process.env.RETELL_API_KEY === 'rtk_tu_clave_api_aqui') {
    errors.push('RETELL_API_KEY tiene el valor por defecto, debe ser reemplazada por una clave real');
  }
  
  // Verificar LLM ID
  if (!process.env.RETELL_LLM_ID) {
    warnings.push('RETELL_LLM_ID no está configurada (opcional)');
  }
  
  // Verificar API Base URL
  const apiBase = process.env.RETELL_API_BASE || 'https://api.retellai.com';
  if (!apiBase.startsWith('https://')) {
    warnings.push('RETELL_API_BASE debe usar HTTPS en producción');
  }
  
  console.log('🎙️ [Retell] Validación de configuración completada:', {
    hasApiKey: !!process.env.RETELL_API_KEY,
    hasLlmId: !!process.env.RETELL_LLM_ID,
    apiBase,
    errorsCount: errors.length,
    warningsCount: warnings.length
  });
  
  if (errors.length > 0) {
    console.warn('⚠️ [Retell] Errores de configuración:', errors);
  }
  
  if (warnings.length > 0) {
    console.warn('⚠️ [Retell] Advertencias de configuración:', warnings);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    config: {
      hasApiKey: !!process.env.RETELL_API_KEY,
      hasLlmId: !!process.env.RETELL_LLM_ID,
      apiBase
    }
  };
}

// ✅ NUEVO: Función para restaurar sesiones desde la base de datos
async function restoreSessionsFromDatabase() {
  try {
    console.log('📋 [SessionManager] Consultando sesiones activas en la base de datos...');
    
    const client = await pool.connect();
    
    try {
      // Query real que consulta usuarios activos
      const result = await client.query(`
        SELECT DISTINCT tenant_id 
        FROM users 
        WHERE role IN ('admin', 'user') 
        AND tenant_id IS NOT NULL
        AND updated_at > NOW() - INTERVAL '7 days'
        ORDER BY tenant_id
      `);
      
      const sessionIds = result.rows.map(row => row.tenant_id.toString());
      
      console.log(`🔍 [DEBUG] Query result:`, result.rows);
      console.log(`🔍 [DEBUG] Mapped sessionIds:`, sessionIds);
      
      console.log(`📋 [SessionManager] Encontradas ${sessionIds.length} sesiones activas en BD:`, sessionIds);
      
      return sessionIds;
      
    } finally {
      client.release();
    }
    
  } catch (error) {
    console.error('❌ [SessionManager] Error consultando sesiones de la BD:', error.message);
    return [];
  }
}

// ✅ NUEVO: Función para inicializar cache con logging completo
async function initializeCache() {
  console.log('🔴 Inicializando Redis...');
  
  try {
    // Inicializar Redis de forma controlada
    await cacheManager.initializeRedis();
    
    // Ejecutar health check inicial
    const healthStatus = await cacheManager.healthCheck();
    
    if (healthStatus.status === 'healthy') {
      console.log('✅ [CacheManager] Sistema de cache inicializado correctamente');
      return true;
    } else {
      console.warn('⚠️ [CacheManager] Cache inicializado con problemas:', healthStatus);
      return false;
    }
    
  } catch (error) {
    console.error('❌ [CacheManager] Error crítico inicializando cache:', error.message);
    return false;
  }
}

// 12. Inicio Asíncrono Multi-tenant
async function startServer() {
  try {
    console.log(`🚀 Iniciando en modo ${config.nodeEnv}…`);
    
    // Conectar a DB
    const client = await pool.connect();
    const dbResult = await client.query("SELECT NOW()");
    console.log(`✅ Conexión exitosa a Supabase (PostgreSQL) establecida.`);
    console.log(`Hora actual de la base de datos: ${dbResult.rows[0].now}`);
    client.release();
    console.log("✅ DB conectada.");

    // ✅ NUEVO: Inicializar cache usando la función centralizada
    const cacheInitialized = await initializeCache();
    if (cacheInitialized) {
      console.log('🚀 Servidor iniciando con cache habilitado...');
    } else {
      console.log('⚠️ Servidor iniciando sin cache Redis (usando memoria)...');
    }

    // ✅ NUEVO: Validar configuración de Retell
    console.log('🎙️ Validando configuración de Retell.ai...');
    const retellValidation = validateRetellConfiguration();
    
    // ✅ Multi-tenant: Inicializar SessionManager
    console.log('🧠 Inicializando SessionManager...');
    const sessionManager = initializeSessionManager(io);
    
    // ✅ MOVIDO AQUÍ: Conectar el manejador de chat DESPUÉS de inicializar SessionManager
    console.log('💬 Configurando manejador de chat...');
    chatHandler(io, sessionManager);
    
    // ✅ Multi-tenant: Restaurar sesiones previas
    const activeSessions = await restoreSessionsFromDatabase();
    if (activeSessions.length > 0) {
      console.log(`🔄 Restaurando ${activeSessions.length} sesiones previas...`);
      await sessionManager.restoreSessions(activeSessions);
      console.log('✅ Sesiones previas restauradas exitosamente.');
    } else {
      console.log('📋 No hay sesiones previas que restaurar.');
    }

    // Arrancar servidor HTTP
    server.listen(config.port, config.host, () => {
      console.log(
        `✅ Servidor escuchando en http://${config.host}:${config.port}`
      );
    });

    console.log('🎉 Servidor Multi-tenant WhatsApp + Retell iniciado exitosamente');
    
    // ✅ NUEVO: Mostrar resumen de servicios disponibles
    console.log('\n📋 Servicios disponibles:');
    console.log('   🟢 WhatsApp Multi-tenant: /api/whatsapp');
    console.log('   🟢 Base de datos: PostgreSQL (Supabase)');
    console.log('   🟢 Socket.IO: namespaces /whatsapp, /chat, /retell');
    
    // ✅ Mostrar estado de Redis
    try {
      const cacheHealth = await cacheManager.healthCheck();
      if (cacheHealth.status === 'healthy') {
        console.log(`   🟢 Redis Cache: ${cacheHealth.backend} (activo)`);
      } else {
        console.log(`   🟡 Redis Cache: ${cacheHealth.backend} (con problemas)`);
      }
    } catch (error) {
      console.log('   🔴 Redis Cache: no disponible (usando memoria)');
    }
    
    if (retellValidation.errors.length === 0) {
      console.log('   🟢 Retell.ai: /api/retell');
    } else {
      console.log('   🟡 Retell.ai: /api/retell (configuración incompleta)');
    }
    console.log('   🟢 Health checks: /health, /health/whatsapp, /health/retell, /health/redis, /health/all');
    console.log('');
    
  } catch (error) {
    const logError = (message, level = 'error') => {
      const timestamp = new Date().toISOString();
      const prefix = `[${timestamp}] [${level.toUpperCase()}] [Server]`;
      const logFn = level === 'warn' ? console.warn : console.error;
      logFn(`${prefix} ${message}`);
    };

    logError("❌ ERROR CRÍTICO AL INICIAR EL SERVIDOR");
    logError("==================================");
    
    if (error.code === 'SESSION_MANAGER_INIT_FAILED') {
      logError("No se pudo inicializar el SessionManager:");
      logError(`- Razón: ${error.originalError?.message || error.message}`);
    } else if (error.code === 'ECONNREFUSED') {
      logError("No se pudo conectar a la base de datos:");
      logError(`- Verifica que PostgreSQL esté en ejecución`);
      logError(`- Revisa las credenciales en el archivo .env\n`);
    } else {
      logError("Error inesperado:");
      logError(error.stack || error.toString());
    }
    
    logError(`🔍 Detalles técnicos: ${error.message}`, 'warn');
    logError("\n🛑 El servidor no pudo iniciar. Soluciona los errores e inténtalo de nuevo.\n");
    process.exit(1);
  }
}

startServer();