/**
 * Middleware para verificar que el cliente de WhatsApp esté disponible
 * Usa lazy loading para evitar problemas de inicialización
 */
const requireClient = (req, res, next) => {
  try {
    // Lazy loading - importar en tiempo de ejecución, no en tiempo de carga
    const { getClient, isConnected } = require('../services/whatsapp.service');
    
    const client = getClient();
    
    if (!client) {
      return res.status(503).json({
        success: false,
        error: 'Cliente de WhatsApp no disponible. Conecta primero tu cuenta.'
      });
    }

    // Verificar que el cliente esté realmente conectado
    if (!isConnected()) {
      return res.status(503).json({
        success: false,
        error: 'WhatsApp no está conectado. Verifica tu conexión.'
      });
    }

    // Hacer el cliente disponible en req para uso posterior
    req.whatsappClient = client;
    next();
  } catch (error) {
    console.error('[WhatsAppMiddleware] Error en requireClient:', error);
    res.status(500).json({
      success: false,
      error: 'Error interno del servidor'
    });
  }
};

/**
 * Middleware para verificar que un chatId sea válido
 */
const validateChatId = (req, res, next) => {
  const { chatId } = req.params || req.body;
  
  if (!chatId) {
    return res.status(400).json({
      success: false,
      message: 'chatId es requerido'
    });
  }

  // Validar formato básico del chatId (debe contener @ para WhatsApp)
  if (!chatId.includes('@')) {
    return res.status(400).json({
      success: false,
      message: 'Formato de chatId inválido'
    });
  }

  next();
};

/**
 * Middleware para verificar que un messageId sea válido
 */
const validateMessageId = (req, res, next) => {
  const { messageId } = req.params;
  
  if (!messageId) {
    return res.status(400).json({
      success: false,
      message: 'messageId es requerido'
    });
  }

  next();
};

module.exports = {
  requireClient,
  validateChatId,
  validateMessageId
};
