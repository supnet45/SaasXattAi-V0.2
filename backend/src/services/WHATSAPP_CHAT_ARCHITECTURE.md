# Arquitectura del Servicio de Chat WhatsApp - Multi-Tenant Híbrida (REST + Sockets)

## 📋 Descripción General

Implementación de un servicio de chat de WhatsApp **multi-tenant** y en **tiempo real**. La arquitectura utiliza un enfoque híbrido:

-   **API REST:** Para la carga inicial de datos (bootstrapping), como la lista de conversaciones y el historial de mensajes.
-   **WebSockets (Socket.IO):** Para toda la comunicación en tiempo real, incluyendo el envío y recepción de mensajes, y las actualizaciones de estado.

Este diseño garantiza un aislamiento de datos completo entre tenants y proporciona una experiencia de usuario fluida y reactiva.

## 🏗️ Componentes Clave de la Arquitectura

### Backend

1.  **`session.manager.js` (El Corazón Multi-Tenant)**
    -   **Responsabilidad:** Gestionar el ciclo de vida de todas las instancias de `WhatsAppService`.
    -   Mantiene un mapa de `sessionId` a su instancia de cliente de WhatsApp correspondiente.
    -   Asegura que cada tenant (`sessionId`) tenga su propia sesión de WhatsApp aislada.

2.  **`whatsapp.service.js` (Servicio por Sesión)**
    -   **Responsabilidad:** Encapsular toda la lógica para una **única** sesión de WhatsApp.
    -   Maneja la conexión, autenticación (código QR), y los eventos del cliente `whatsapp-web.js`.
    -   Proporciona métodos para obtener datos como chats y mensajes.

3.  **`chatHandler.js` (Manejador de Sockets)**
    -   **Responsabilidad:** Gestionar la lógica del namespace `/chat` de Socket.IO.
    -   Escucha eventos del frontend, como `message:send`.
    -   Utiliza el `sessionManager` para dirigir las acciones al cliente de WhatsApp del tenant correcto.

4.  **Rutas y Controladores (Ej: `whatsapp.chat.routes.js`)**
    -   **Responsabilidad:** Exponer los endpoints REST para la carga inicial de datos.
    -   Las rutas son específicas por sesión (ej: `/api/whatsapp/sessions/:sessionId/...`).
    -   Utilizan middleware para validar la sesión y adjuntarla a la petición.

### Frontend

1.  **`ChatContext.jsx` (Gestor de Estado Central)**
    -   **Responsabilidad:** Orquestar el estado de la interfaz de chat.
    -   Realiza las llamadas a la API REST para obtener los datos iniciales.
    -   Se conecta al socket y escucha los eventos en tiempo real para actualizar la UI.
    -   Maneja la lógica de búsqueda "fuzzy" en el cliente a través de un Web Worker para no bloquear la UI.

2.  **`SocketContext.jsx`**
    -   **Responsabilidad:** Establecer y mantener la conexión de Socket.IO, asegurando que el `sessionId` del tenant actual se pase en la conexión para una correcta asignación de sala en el backend.

3.  **`ChatNavigationProvider.jsx` y `ChatLayout.jsx`**
    -   **Responsabilidad:** Manejar la navegación responsive y la disposición de los componentes (`ChatListView`, `ChatDetailView`) según el dispositivo (móvil, tablet, escritorio).

## 🔄 Flujo de Comunicación

### Carga Inicial de Chats
1.  **Frontend (`ChatContext`)**: Realiza una petición `GET /api/whatsapp/sessions/:sessionId/chats`.
2.  **Backend (Router)**: La ruta identifica el `sessionId`.
3.  **Backend (Middleware)**: Valida y obtiene la instancia de `WhatsAppService` del `sessionManager`.
4.  **Backend (Controller)**: Llama al método `getChats()` de la instancia de servicio.
5.  **Backend (Service)**: Usa `whatsapp-web.js` para obtener la lista de chats.
6.  **Respuesta**: El backend devuelve la lista de chats como JSON.
7.  **Frontend**: Actualiza el estado y renderiza la lista de chats. El Web Worker de Fuse.js se inicializa con esta lista.

### Envío de un Mensaje
1.  **Frontend (UI)**: El usuario escribe y envía un mensaje.
2.  **Frontend (`ChatContext`)**:
    -   Realiza una **actualización optimista**: añade el mensaje a la lista local con estado "sending".
    -   Emite un evento `socket.emit("message:send", { chatId, text, tempId })` al namespace `/chat`.
3.  **Backend (`chatHandler.js`)**:
    -   Recibe el evento `message:send`.
    -   Usa el `socket.sessionId` para obtener la instancia correcta del `sessionManager`.
    -   Llama a `client.sendMessage(chatId, text)` en la instancia de WhatsApp correspondiente.
4.  **Backend (`whatsapp.service.js`)**: El evento `message_create` de `whatsapp-web.js` se dispara (para mensajes salientes). Este evento es el que notificará a todos los clientes conectados.

### Recepción de un Mensaje (Entrante o Confirmación)
1.  **Backend (`whatsapp.service.js`)**: El cliente `whatsapp-web.js` recibe un evento (`message` para entrantes, `message_ack` para cambios de estado, o `message_create` para confirmación de salientes).
2.  **Backend**: El manejador de eventos del servicio formatea un objeto `messageData`.
3.  **Backend**: Emite un evento (`message:new` o `message:status`) a la sala del tenant específico: `io.of('/chat').to(this.sessionId).emit(...)`.
4.  **Frontend (`ChatContext`)**: El listener del socket recibe el evento.
    -   Si es un mensaje nuevo, lo añade a la lista de mensajes.
    -   Si es una confirmación (tiene `tempId`), actualiza el mensaje optimista con los datos reales y el estado "sent".
    -   Si es una actualización de estado (leído, entregado), encuentra el mensaje por su ID y actualiza su estado.
    -   Actualiza la lista de chats para mover la conversación al principio y mostrar el último mensaje.

## 🚀 Endpoints y Eventos Clave

### API REST (para carga inicial)
-   `GET /api/whatsapp/sessions/:sessionId/chats`: Obtiene la lista de conversaciones.
-   `GET /api/whatsapp/sessions/:sessionId/chats/:chatId/messages`: Obtiene los mensajes de un chat específico.
-   `GET /api/whatsapp/sessions/:sessionId/profile`: Obtiene la información del perfil de la sesión.

### Eventos de Socket.IO (para tiempo real)

**Emitidos por el Frontend:**
-   `message:send { chatId, text, tempId }`: Para enviar un nuevo mensaje.

**Emitidos por el Backend:**
-   `message:new { messageData }`: Notifica un mensaje nuevo (entrante o la confirmación de uno saliente).
-   `message:status { messageId, status }`: Notifica un cambio de estado en un mensaje (enviado, entregado, leído).
-   `qr_code { qrDataUrl }`: Envía un nuevo código QR para la autenticación.
-   `status_update { state, message }`: Informa sobre el estado de la conexión de WhatsApp (conectado, desconectado, etc.).

## ✅ Ventajas de la Nueva Arquitectura

1.  **Aislamiento Multi-Tenant:** El `SessionManager` garantiza que los datos y acciones de un tenant no se filtren a otro.
2.  **Reactividad en Tiempo Real:** El uso de Sockets para enviar y recibir mensajes crea una experiencia de usuario instantánea.
3.  **Eficiencia:** La carga inicial se realiza vía REST, y solo las actualizaciones viajan por Socket, optimizando el uso de la red.
4.  **Escalabilidad:** La arquitectura está preparada para escalar, ya que cada sesión de WhatsApp es una instancia independiente.
5.  **Actualización Optimista:** El frontend actualiza la UI inmediatamente, mejorando la percepción de velocidad del usuario.
6.  **Separación Clara de Responsabilidades:** El backend maneja la lógica de WhatsApp, y el frontend se enfoca en el estado y la presentación.

## 📁 Estructura de Archivos Relevante

```
backend/src/
├── services/
│   ├── whatsapp.service.js          # ✅ Servicio BASE (sin cambios)
│   └── whatsapp.chat.service.js     # 🆕 Servicio de CHAT
├── controllers/
│   └── whatsapp.chat.controller.js  # 🆕 Controlador de CHAT
└── routes/
    └── whatsapp.chat.routes.js      # 🆕 Rutas de CHAT

frontend/components/
└── WhatsAppChat.jsx                 # ✅ Actualizado para usar nuevas APIs
```

## 🎯 Implementación Completada

- [x] Servicio de chat modular
- [x] Controlador específico
- [x] Rutas organizadas
- [x] Servidor actualizado
- [x] Frontend migrado
- [x] Documentación creada

## 🔮 Próximos Pasos

1. **Pruebas de integración** entre servicios
2. **WebSocket implementation** para tiempo real
3. **Middleware de caché** para optimización
4. **Tests unitarios** para nueva arquitectura
5. **Monitoreo** de rendimiento

---

**Fecha de creación:** 2025-07-03  
**Autor:** GitHub Copilot  
**Versión:** 1.0.0
