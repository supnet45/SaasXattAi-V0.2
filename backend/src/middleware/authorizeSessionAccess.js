/**
 * @module authorizeSessionAccess
 * @description Middleware para autorizar el acceso a una sesión de WhatsApp específica.
 * * Verifica que el `tenant_id` del usuario autenticado (extraído del JWT)
 * coincida con el `sessionId` proporcionado en los parámetros de la URL.
 * * Este es un control de seguridad CRÍTICO para un entorno multi-tenant.
 */
const authorizeSessionAccess = (req, res, next) => {
  // Extraer el tenant_id del usuario autenticado (poblado por authenticateToken)
  const userTenantId = req.user?.tenant_id;
  
  // Extraer el sessionId de los parámetros de la ruta
  const { sessionId } = req.params;

  // 1. Verificación de existencia de datos
  if (!userTenantId) {
    console.error('❌ [AuthZ] Error: No se encontró tenant_id en el token del usuario.', { userId: req.user?.id });
    return res.status(403).json({
      success: false,
      error: 'Acceso denegado. No se pudo identificar al tenant del usuario.'
    });
  }

  if (!sessionId) {
    console.error('❌ [AuthZ] Error: No se proporcionó sessionId en la ruta.');
    return res.status(400).json({
      success: false,
      error: 'Falta el identificador de la sesión en la solicitud.'
    });
  }

  // 2. Comparación de IDs (convertidos a string para una comparación segura)
  if (userTenantId.toString() !== sessionId.toString()) {
    console.warn(`⚠️ [AuthZ] Intento de acceso no autorizado a la sesión '${sessionId}' por el usuario del tenant '${userTenantId}'.`);
    return res.status(403).json({
      success: false,
      error: 'Acceso denegado. No tienes permiso para acceder a esta sesión.'
    });
  }

  // 3. Si la verificación es exitosa, continuar con la siguiente función en la cadena
  console.log(`✅ [AuthZ] Acceso autorizado para el tenant '${userTenantId}' a la sesión '${sessionId}'.`);
  next();
};

module.exports = {
  authorizeSessionAccess
};
