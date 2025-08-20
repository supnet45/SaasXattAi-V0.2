const { getSessionManager } = require('../services/session.manager');

const sessionMiddleware = (req, res, next) => {
  const { sessionId } = req.params;

  if (!sessionId) {
    return res.status(400).json({ success: false, message: 'El ID de la sesión es requerido.' });
  }

  const sessionManager = getSessionManager();
  const session = sessionManager.getSession(sessionId);

  if (!session) {
    return res.status(404).json({ success: false, message: 'La sesión de WhatsApp no existe o no está activa.' });
  }

  // Opcional: Podrías querer permitir algunas acciones incluso si está desconectado (ej. obtener QR).
  // Por ahora, seremos estrictos con la mayoría de las rutas.
  // if (!session.isConnected()) {
  //   return res.status(409).json({ success: false, message: 'La sesión de WhatsApp no está conectada.' });
  // }

  // Adjuntamos la instancia de la sesión al objeto `req` para que los controladores la usen.
  req.session = session;
  next();
};

module.exports = sessionMiddleware;