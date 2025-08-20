/**
 * WhatsApp Chat Routes - Rutas específicas para funcionalidades de chat
 * Integrado con whatsapp.chat.controller.js
 */

const express = require('express');
const router = express.Router();
const whatsappChatController = require('../controllers/whatsapp.chat.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// Middleware común: autenticación requerida
router.use(authenticateToken);

/**
 * GET /api/whatsapp/chat/conversations
 * Obtener lista de conversaciones
 * Query params:
 * - limit: número de conversaciones (default: 50, max: 100)
 * - includeArchived: incluir archivadas (default: false)
 * - onlyUnread: solo no leídas (default: false)
 */
router.get('/conversations', whatsappChatController.getConversations);

/**
 * GET /api/whatsapp/chat/messages/:chatId
 * Obtener mensajes de un chat específico
 * Params:
 * - chatId: ID del chat de WhatsApp
 * Query params:
 * - limit: número de mensajes (default: 50, max: 100)
 * - before: timestamp para mensajes anteriores
 * - after: timestamp para mensajes posteriores
 */
router.get('/messages/:chatId', whatsappChatController.getChatMessages);

/**
 * POST /api/whatsapp/chat/send
 * Enviar mensaje a un chat
 * Body:
 * - chatId: ID del chat (required)
 * - message: contenido del mensaje (required)
 * - quotedMessageId: ID del mensaje citado (optional)
 * - mentions: array de IDs mencionados (optional)
 */
router.post('/send', whatsappChatController.sendMessage);

/**
 * POST /api/whatsapp/chat/mark-read
 * Marcar chat como leído
 * Body:
 * - chatId: ID del chat (required)
 */
router.post('/mark-read', whatsappChatController.markAsRead);

/**
 * GET /api/whatsapp/chat/search
 * Buscar en chats por nombre o contenido
 * Query params:
 * - q: término de búsqueda (required, min: 2 caracteres)
 * - limit: número de resultados (default: 20, max: 50)
 */
router.get('/search', whatsappChatController.searchChats);

/**
 * GET /api/whatsapp/chat/info/:chatId
 * Obtener información detallada de un chat
 * Params:
 * - chatId: ID del chat de WhatsApp
 */
router.get('/info/:chatId', whatsappChatController.getChatInfo);

/**
 * GET /api/whatsapp/chat/recent
 * Obtener mensajes recientes para notificaciones
 * Query params:
 * - limit: número máximo de mensajes (default: 20)
 * - includeMedia: incluir mensajes multimedia (default: true)
 * - onlyUnread: solo mensajes no leídos (default: false)
 */
router.get('/recent', whatsappChatController.getRecentMessages);

module.exports = router;
