const jwt = require('jsonwebtoken');

/**
 * Middleware para verificar JWT token
 */
const authenticateToken = (req, res, next) => {
  try {
    // ✅ MÉTODO 1: Desde cookies (método principal)
    const cookieToken = req.cookies?.token;
    
    // ✅ MÉTODO 2: Desde header Authorization (fallback)
    const authHeader = req.headers.authorization;
    const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    
    // ✅ Priorizar cookie, usar header como fallback
    const token = cookieToken || headerToken;
    
    if (!token) {
      console.warn('🚫 [Auth] Token no encontrado en cookies ni headers', {
        hasCookie: !!cookieToken,
        hasHeader: !!headerToken,
        url: req.originalUrl
      });
      
      return res.status(401).json({
        success: false,
        error: 'Token de acceso requerido',
        code: 'TOKEN_REQUIRED'
      });
    }

    // ✅ Verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    
    console.log(`✅ [Auth] Usuario autenticado: ${decoded.email} (${decoded.role})`);
    next();
    
  } catch (error) {
    console.error('❌ [Auth] Error validando token:', error.message);
    
    return res.status(403).json({
      success: false,
      error: 'Token inválido o expirado',
      code: 'TOKEN_INVALID'
    });
  }
};

/**
 * Middleware para verificar si el usuario es admin
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'Acceso denegado. Se requiere rol de administrador'
    });
  }
  next();
};

/**
 * Middleware para verificar si el usuario es superadmin
 */
const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'superadmin') {
    return res.status(403).json({
      success: false,
      error: 'Acceso denegado. Se requiere rol de superadministrador'
    });
  }
  next();
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireSuperAdmin
};
