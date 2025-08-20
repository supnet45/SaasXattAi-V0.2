/**
 * WhatsApp Chat Test Routes - Rutas temporales para pruebas sin autenticación
 * SOLO PARA DESARROLLO - ELIMINAR EN PRODUCCIÓN
 */

const express = require('express');
const router = express.Router();
const whatsappChatController = require('../controllers/whatsapp.chat.controller');
const { getClient } = require('../services/whatsapp.service');

// Ruta de debug para verificar estado del cliente
router.get('/debug/client', (req, res) => {
  try {
    const client = getClient();
    const isClientAvailable = !!client;
    const clientState = client ? client.info : null;
    
    res.json({
      success: true,
      debug: {
        clientAvailable: isClientAvailable,
        clientState: clientState ? 'Info available' : 'No info',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      debug: {
        clientAvailable: false,
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Ruta específica para verificar conversaciones reales vs simuladas
router.get('/debug/real-conversations', async (req, res) => {
  try {
    const client = getClient();
    
    if (!client) {
      return res.json({
        success: true,
        data: {
          hasRealConversations: false,
          reason: 'WhatsApp client not available',
          usingFallback: true,
          message: 'Mostrando conversaciones de ejemplo porque WhatsApp no está conectado'
        }
      });
    }

    try {
      // Intentar obtener chats reales directamente
      const realChats = await client.getChats();
      
      if (!Array.isArray(realChats) || realChats.length === 0) {
        return res.json({
          success: true,
          data: {
            hasRealConversations: false,
            reason: 'No real conversations found',
            usingFallback: true,
            realChatsCount: realChats ? realChats.length : 0,
            message: 'WhatsApp conectado pero sin conversaciones, mostrando datos de ejemplo'
          }
        });
      }

      // Tenemos conversaciones reales
      const sampleRealChat = realChats[0];
      return res.json({
        success: true,
        data: {
          hasRealConversations: true,
          reason: 'Real conversations available',
          usingFallback: false,
          realChatsCount: realChats.length,
          sampleChatInfo: {
            id: sampleRealChat.id?._serialized || sampleRealChat.id,
            name: sampleRealChat.name || 'Sin nombre',
            isGroup: sampleRealChat.isGroup,
            unreadCount: sampleRealChat.unreadCount
          },
          message: '¡Conversaciones reales disponibles!'
        }
      });

    } catch (chatsError) {
      return res.json({
        success: true,
        data: {
          hasRealConversations: false,
          reason: `Error getting chats: ${chatsError.message}`,
          usingFallback: true,
          message: 'Error obteniendo conversaciones reales, usando datos de ejemplo'
        }
      });
    }

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Rutas temporales sin autenticación para testing
router.get('/conversations', whatsappChatController.getConversations);
router.get('/messages/:chatId', whatsappChatController.getChatMessages);
router.post('/send', whatsappChatController.sendMessage);
router.post('/mark-read', whatsappChatController.markAsRead);
router.get('/search', whatsappChatController.searchChats);
router.get('/info/:chatId', whatsappChatController.getChatInfo);

module.exports = router;
