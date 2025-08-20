# NOMENCLATURAS Y ESTÁNDARES - WHATSAPP SERVICE

## 🎯 **FUENTE ÚNICA DE VERDAD - ESTADOS OFICIALES**

### **Estados del Servicio (Fuente Única de Verdad):**
- `ready`: Cliente completamente conectado, autenticado y operativo
- `authenticated`: Autenticado exitosamente pero aún inicializando
- `connecting`: Cliente inicializando pero no completamente listo
- `disconnected`: No conectado o con problemas de conexión
- `error`: Error en el servicio o inicialización

### **Método Oficial de Verificación:**
```javascript
// FUENTE ÚNICA DE VERDAD - WhatsAppService.isConnected()
isConnected() {
  return this.isReady && this.isAuthenticated && this.client && this.client.info;
}
```

### **Variables de Estado Oficiales:**
- `this.isReady`: Cliente completamente listo para operaciones
- `this.isAuthenticated`: Sesión autenticada exitosamente
- `this.client`: Instancia del cliente WhatsApp Web
- `this.client.info`: Información del usuario conectado

### **GET /api/whatsapp/status - Respuesta Oficial:**
```json
{
  "status": "success",
  "state": "ready|connecting|disconnected|error",
  "message": "Mensaje descriptivo del estado",
  "data": {
    "isConnected": boolean,
    "hasClient": boolean,
    "timestamp": number
  }
}
```

---

## 📋 TABLA DE CONTENIDOS
- [Principios Generales](#principios-generales)
- [Nomenclatura de Clases y Objetos](#nomenclatura-de-clases-y-objetos)
- [Variables y Propiedades](#variables-y-propiedades)
- [Métodos y Funciones](#métodos-y-funciones)
- [Eventos y WebSockets](#eventos-y-websockets)
- [Estados y Flags](#estados-y-flags)
- [Paths y Configuración](#paths-y-configuración)
- [Logs y Mensajes](#logs-y-mensajes)
- [Errores y Excepciones](#errores-y-excepciones)
- [API y Exports](#api-y-exports)
- [Convenciones de Código](#convenciones-de-código)

---

## 🎯 PRINCIPIOS GENERALES

### **Filosofía de Nomenclatura**
- **CLARIDAD**: Nombres autodescriptivos que expliquen su propósito
- **CONSISTENCIA**: Misma convención en todo el proyecto
- **SIMPLICIDAD**: Evitar abreviaciones confusas
- **SEMÁNTICA**: Nombres que reflejen el dominio de WhatsApp

### **Estilo General**
- **Inglés técnico** para código
- **Español** para logs y mensajes de usuario
- **CamelCase** para clases y constructores
- **camelCase** para variables, métodos y propiedades
- **UPPER_SNAKE_CASE** para constantes
- **kebab-case** para eventos de WebSocket

---

## 🏗️ NOMENCLATURA DE CLASES Y OBJETOS

### **Clase Principal**
```javascript
class WhatsAppService {
  // ✅ CORRECTO: Clase principal en PascalCase, nombre descriptivo
}
```

### **Instancias y Servicios**
```javascript
// ✅ Instancia única del servicio
const whatsAppService = new WhatsAppService();

// ✅ Servicios relacionados
const chatService = new ChatService();
const mediaService = new MediaService();
const sessionService = new SessionService();
```

---

## 📊 VARIABLES Y PROPIEDADES

### **Estados del Cliente**
```javascript
// ✅ Estados booleanos claros
this.isReady = false;           // Cliente listo para usar
this.isAuthenticated = false;   // Cliente autenticado
this.isConnected = false;       // Cliente conectado a WhatsApp
this.isInitializing = false;    // Cliente en proceso de inicialización

// ❌ EVITAR nombres ambiguos
this.ready = false;             // No está claro qué significa
this.auth = false;              // Muy abreviado
this.status = 'unknown';        // Muy genérico
```

### **Referencias de Objetos**
```javascript
// ✅ Referencias claras
this.client = null;             // Cliente de whatsapp-web.js
this.io = null;                 // Instancia de Socket.IO
this.sessionPath = '';          // Path de la sesión
this.currentUser = null;        // Usuario actual logueado

// ✅ Namespaces de WebSocket
this.whatsappNamespace = null;  // Namespace /whatsapp
this.chatNamespace = null;      // Namespace /chat
```

### **Datos de Configuración**
```javascript
// ✅ Configuraciones específicas
this.clientConfig = {};         // Configuración del cliente
this.puppeteerConfig = {};      // Configuración de Puppeteer
this.authConfig = {};           // Configuración de autenticación
this.webCacheConfig = {};       // Configuración de caché web
```

---

## 🔧 MÉTODOS Y FUNCIONES

### **Métodos Principales del Servicio**
```javascript
// ✅ CRUD y acciones principales
async initialize(io) {}         // Inicializar servicio
async setupEventHandlers() {}   // Configurar eventos
async sendMessage(to, msg) {}   // Enviar mensaje
async getProfile() {}           // Obtener perfil del usuario
async logout() {}               // Cerrar sesión
isConnected() {}                // Verificar conexión
getClient() {}                  // Obtener cliente actual

// ✅ Métodos de gestión de chat
async getChats() {}             // Obtener lista de chats
async getChatById(id) {}        // Obtener chat específico
async getMessages(chatId) {}    // Obtener mensajes de un chat
async markAsRead(chatId) {}     // Marcar como leído
```

### **Métodos de Configuración**
```javascript
// ✅ Setup y configuración
setupChatEvents() {}            // Configurar eventos de chat
setupWebSocketHandlers() {}     // Configurar handlers de WebSocket
configureClient() {}            // Configurar cliente de WhatsApp
configurePuppeteer() {}         // Configurar Puppeteer
```

### **Métodos de Utilidad**
```javascript
// ✅ Funciones de ayuda
log(message, level) {}          // Sistema de logs
validatePhoneNumber(phone) {}   // Validar número de teléfono
formatChatId(id) {}            // Formatear ID de chat
parseMessage(rawMsg) {}         // Parsear mensaje
sanitizeInput(input) {}         // Limpiar entrada de usuario
```

---

## 📡 EVENTOS Y WEBSOCKETS

### **Eventos de whatsapp-web.js**
```javascript
// ✅ Eventos nativos de la biblioteca
'qr'                    // QR code generado
'ready'                 // Cliente listo
'authenticated'         // Autenticación exitosa
'auth_failure'          // Fallo de autenticación
'disconnected'          // Cliente desconectado
'message'               // Nuevo mensaje recibido
'message_ack'           // Estado del mensaje actualizado
'message_revoke_everyone' // Mensaje eliminado
'contact_changed'       // Contacto modificado
'chat_archived'         // Chat archivado
'state_changed'         // Estado del cliente cambiado
```

### **Eventos de WebSocket Personalizados**
```javascript
// ✅ Formato: accion:objeto o estado_tipo
// Namespace /whatsapp
'status-update'         // Actualización de estado general
'qr-code'              // Código QR generado
'qr-error'             // Error generando QR
'connection-ready'      // Conexión establecida
'auth-success'         // Autenticación exitosa
'auth-failure'         // Fallo de autenticación
'session-expired'      // Sesión expirada

// Namespace /chat
'message:new'          // Nuevo mensaje
'message:ack'          // Confirmación de mensaje
'message:deleted'      // Mensaje eliminado
'message:media'        // Media procesada
'contact:changed'      // Contacto modificado
'chat:archived'        // Chat archivado
'typing:start'         // Usuario escribiendo
'typing:stop'          // Usuario dejó de escribir
```

### **Eventos del Cliente hacia el Servidor**
```javascript
// ✅ Peticiones del frontend
'request-status'       // Solicitar estado actual
'request-qr'          // Solicitar nuevo QR
'chat:join'           // Unirse a sala de chat
'chat:leave'          // Salir de sala de chat
'send-message'        // Enviar mensaje
'mark-read'           // Marcar como leído
```

---

## 🚦 ESTADOS Y FLAGS

### **Estados de Conexión**
```javascript
// ✅ Estados claros y específicos
const CONNECTION_STATES = {
  DISCONNECTED: 'disconnected',     // Sin conexión
  INITIALIZING: 'initializing',     // Inicializando
  AUTHENTICATING: 'authenticating', // Autenticando
  AUTHENTICATED: 'authenticated',   // Autenticado
  READY: 'ready',                   // Listo para usar
  ERROR: 'error',                   // Error de conexión
  LOGOUT: 'logout'                  // Sesión cerrada
};
```

### **Estados de Mensajes (ACK)**
```javascript
// ✅ Estados de confirmación de mensaje
const MESSAGE_ACK_STATES = {
  ERROR: 0,           // Error
  PENDING: 1,         // Pendiente
  SENT: 2,            // Enviado al servidor
  DELIVERED: 3,       // Entregado al dispositivo
  READ: 4,            // Leído por el receptor
  PLAYED: 5           // Reproducido (audio/video)
};

const MESSAGE_ACK_NAMES = [
  'error', 'pending', 'sent', 'delivered', 'read', 'played'
];
```

### **Tipos de Mensaje**
```javascript
// ✅ Tipos de mensaje según whatsapp-web.js
const MESSAGE_TYPES = {
  TEXT: 'chat',
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
  VOICE: 'ptt',
  DOCUMENT: 'document',
  STICKER: 'sticker',
  LOCATION: 'location',
  CONTACT: 'vcard',
  GROUP_NOTIFICATION: 'group_notification'
};
```

---

## 📁 PATHS Y CONFIGURACIÓN

### **Rutas del Sistema**
```javascript
// ✅ Paths descriptivos
const PATHS = {
  SESSION_DATA: '.wwebjs_auth',           // Datos de sesión
  USER_DATA: '.wwebjs_cache',             // Caché de usuario
  MEDIA_CACHE: './media_cache',           // Caché de media
  LOGS: './logs/whatsapp',                // Logs del servicio
  BACKUPS: './backups/sessions'           // Respaldos de sesión
};
```

### **Configuraciones por Defecto**
```javascript
// ✅ Configuraciones con nombres descriptivos
const DEFAULT_CONFIG = {
  CLIENT_ID: 'main-session',
  TIMEOUT_INITIALIZATION: 60000,         // 60 segundos
  TIMEOUT_QR_GENERATION: 30000,          // 30 segundos
  TIMEOUT_MESSAGE_SEND: 10000,           // 10 segundos
  MAX_RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 1000,
  QR_CODE_WIDTH: 256,
  LOG_LEVEL: 'info'
};
```

---

## 📝 LOGS Y MENSAJES

### **Niveles de Log**
```javascript
// ✅ Niveles estándar
const LOG_LEVELS = {
  ERROR: 'error',     // Errores críticos
  WARN: 'warn',       // Advertencias
  INFO: 'info',       // Información general
  DEBUG: 'debug',     // Información de depuración
  SUCCESS: 'success'  // Operaciones exitosas
};
```

### **Formato de Mensajes de Log**
```javascript
// ✅ Estructura consistente
`[${timestamp}] [WhatsApp-${level.toUpperCase()}] ${emoji} ${message}`

// Ejemplos:
// [2025-01-15T10:30:00.000Z] [WhatsApp-INFO] ℹ️ Iniciando WhatsApp Service...
// [2025-01-15T10:30:05.123Z] [WhatsApp-SUCCESS] ✅ Cliente inicializado correctamente
// [2025-01-15T10:30:10.456Z] [WhatsApp-ERROR] ❌ Error inicializando cliente: Connection failed
```

### **Mensajes para el Usuario**
```javascript
// ✅ Mensajes claros en español para el frontend
const USER_MESSAGES = {
  CONNECTING: 'Conectando a WhatsApp...',
  QR_GENERATED: 'Escanea el código QR con tu teléfono',
  AUTHENTICATED: 'Autenticado correctamente',
  READY: 'WhatsApp conectado y listo',
  DISCONNECTED: 'Desconectado de WhatsApp',
  AUTH_FAILURE: 'Error de autenticación. Escanea el QR nuevamente',
  ALREADY_CONNECTED: 'Ya está conectado a WhatsApp',
  SESSION_CLOSED: 'Sesión cerrada correctamente'
};
```

---

## ❌ ERRORES Y EXCEPCIONES

### **Tipos de Error**
```javascript
// ✅ Errores específicos del dominio
class WhatsAppError extends Error {
  constructor(message, code, originalError = null) {
    super(message);
    this.name = 'WhatsAppError';
    this.code = code;
    this.originalError = originalError;
    this.timestamp = new Date().toISOString();
  }
}

// ✅ Códigos de error específicos
const ERROR_CODES = {
  CLIENT_NOT_INITIALIZED: 'CLIENT_NOT_INITIALIZED',
  CLIENT_NOT_READY: 'CLIENT_NOT_READY',
  AUTHENTICATION_FAILED: 'AUTHENTICATION_FAILED',
  CONNECTION_TIMEOUT: 'CONNECTION_TIMEOUT',
  QR_GENERATION_FAILED: 'QR_GENERATION_FAILED',
  MESSAGE_SEND_FAILED: 'MESSAGE_SEND_FAILED',
  INVALID_PHONE_NUMBER: 'INVALID_PHONE_NUMBER',
  SESSION_EXPIRED: 'SESSION_EXPIRED'
};
```

---

## 🔌 API Y EXPORTS

### **Exports del Módulo**
```javascript
// ✅ Exports organizados por categoría
module.exports = {
  // Funciones principales
  initializeWhatsApp: (io) => whatsAppService.initialize(io),
  sendMessage: (to, message) => whatsAppService.sendMessage(to, message),
  getProfile: () => whatsAppService.getProfile(),
  logout: () => whatsAppService.logout(),
  
  // Funciones de estado
  isConnected: () => whatsAppService.isConnected(),
  getClient: () => whatsAppService.getClient(),
  
  // Funciones de utilidad
  waitForReady: (timeout) => whatsAppService.waitForReady(timeout),
  waitForQRCode: (timeout) => whatsAppService.waitForQRCode(timeout),
  
  // Funciones de compatibilidad (deprecated)
  setupChatEvents: () => {}, // Auto-configurado
  initializeOnDemand: (io) => whatsAppService.initialize(io)
};
```

---

## 💻 CONVENCIONES DE CÓDIGO

### **Estructura de Archivos**
```
backend/src/services/
├── whatsapp.service.js              # Servicio principal
├── whatsapp.service.backup.js       # Respaldo del código anterior
├── NOMENCLATURAS_WHATSAPP_SERVICE.md # Este archivo de nomenclaturas
├── whatsapp.constants.js            # Constantes del servicio
├── whatsapp.types.js                # Definiciones de tipos
└── chat/
    ├── chat.service.js              # Servicio de chat
    ├── message.service.js           # Servicio de mensajes
    └── media.service.js             # Servicio de media
```

### **Documentación de Métodos**
```javascript
/**
 * Descripción clara del método
 * @param {tipo} parametro - Descripción del parámetro
 * @returns {Promise<tipo>} Descripción del retorno
 * @throws {WhatsAppError} Cuándo se lanza error
 * @example
 * await whatsAppService.sendMessage('5491234567890', 'Hola!');
 */
async sendMessage(to, message) {
  // Implementación...
}
```

### **Comentarios en el Código**
```javascript
// ✅ Comentarios descriptivos
// Configurar cliente con estrategia de autenticación local
this.client = new Client({
  authStrategy: new LocalAuth({
    clientId: 'main-session',
    dataPath: this.sessionPath,
  })
});

// ✅ Secciones del código
// === CONFIGURACIÓN DE EVENTOS ===
this.setupEventHandlers();

// === INICIALIZACIÓN DEL CLIENTE ===
await this.client.initialize();
```

---

## 🔄 CONTROL DE VERSIONES

### **Versionado del Servicio**
```javascript
// ✅ Información de versión en el servicio
const SERVICE_INFO = {
  NAME: 'WhatsApp Service',
  VERSION: '2.0.0',                    // Versión después de refactoring
  WHATSAPP_WEB_JS_VERSION: '1.31.0',   // Versión de la biblioteca
  ARCHITECTURE: 'clean-minimal',        // Arquitectura utilizada
  LAST_UPDATE: '2025-01-15',
  MIGRATION_FROM: '1.x-complex'         // Migrado desde versión compleja
};
```

---

## 📋 CHECKLIST DE CUMPLIMIENTO

### **Antes de Commitear Código**
- [ ] Nombres de variables son autodescriptivos
- [ ] Métodos siguen convención camelCase
- [ ] Constantes en UPPER_SNAKE_CASE
- [ ] Eventos siguen formato kebab-case
- [ ] Logs incluyen nivel y emoji correspondiente
- [ ] Errores tienen códigos específicos
- [ ] JSDoc completo en métodos públicos
- [ ] No hay números mágicos (usar constantes)
- [ ] Mensajes de usuario en español claro
- [ ] Código técnico en inglés

### **Validación de Arquitectura**
- [ ] Método no excede 50 líneas
- [ ] Clase no excede 500 líneas
- [ ] Una responsabilidad por método
- [ ] Dependencias claramente definidas
- [ ] Sin acoplamiento fuerte entre módulos
- [ ] Manejo de errores consistente

---

## 📚 REFERENCIAS TÉCNICAS

### **Documentación Relacionada**
- [whatsapp-web.js Documentation](https://docs.wwebjs.dev/)
- [Socket.IO Documentation](https://socket.io/docs/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

### **Patrones Utilizados**
- **Singleton**: Una instancia del servicio
- **Observer**: Eventos de WhatsApp y WebSocket
- **Factory**: Creación de clientes y configuraciones
- **Strategy**: Diferentes estrategias de autenticación

---

## 🔄 **SINCRONIZACIÓN FRONTEND-BACKEND**

### **Frontend Sincronizado:**
```javascript
// ServiceStatusContext.jsx - Consulta oficial
const response = await fetch(`${apiUrl}/api/whatsapp/status`);
const data = await response.json();
const newStatus = data.state; // ← Estructura oficial

// Estados manejados en frontend (sincronizados con backend):
// - 'ready': Conectado y operativo  
// - 'connecting': Inicializando
// - 'authenticated': Autenticado pero no listo
// - 'disconnected': Desconectado
// - 'error': Error en el servicio
```

### **Notificaciones Inteligentes:**
- ✅ Solo notifica cambios reales de estado
- ✅ Evita spam de notificaciones repetidas  
- ✅ Mensajes descriptivos según el estado oficial
- ✅ No notifica 'disconnected' en primera carga

### **Consistencia Garantizada:**
- ✅ Backend: `whatsappService.isConnected()` como fuente única
- ✅ Controller: Usa la misma lógica del servicio
- ✅ Frontend: Lee `data.state` de la respuesta oficial
- ✅ Estados sincronizados en toda la aplicación
```
