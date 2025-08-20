const jwt = require('jsonwebtoken');
const userService = require('../services/user.service');

exports.login = async (req, res) => {
    const { email, password, rememberMe = false } = req.body;

    try {
        const user = await userService.authenticateUser(email, password);
        if (!user) {
            return res.status(401).json({ 
                success: false,
                message: 'Credenciales inválidas' 
            });
        }

        // ✅ JWT PAYLOAD MEJORADO CON MÁS INFORMACIÓN
        const tokenPayload = {
            id: user.id,
            email: user.email,
            role: user.role || 'user', // Asegurar que siempre hay un rol
            tenant_id: user.tenant_id || null,
            iat: Math.floor(Date.now() / 1000) // Timestamp de emisión
        };

        // ✅ TTL DINÁMICO SEGÚN "RECORDARME"
        const expiresIn = rememberMe ? '30d' : (process.env.JWT_EXPIRES_IN || '24h');

        const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
            expiresIn: expiresIn,
        });

        // ✅ RESPUESTA MEJORADA CON MÁS INFORMACIÓN
        res.status(200).json({ 
            success: true,
            message: 'Login exitoso',
            token, 
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                tenant_id: user.tenant_id
            },
            session: {
                expiresIn: expiresIn,
                rememberMe: rememberMe,
                issuedAt: new Date().toISOString()
            }
        });

        console.log(`✅ [Auth] Login exitoso: ${user.email} (role: ${user.role})`);

    } catch (error) {
        console.error('[AuthController] Error en login:', error);
        res.status(500).json({ 
            success: false,
            message: 'Error interno del servidor' 
        });
    }
};

// ✅ NUEVO: ENDPOINT PARA OBTENER INFORMACIÓN DEL USUARIO ACTUAL
exports.me = async (req, res) => {
    try {
        // req.user viene del middleware authenticateToken
        const user = req.user;
        
        res.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                tenant_id: user.tenant_id
            }
        });
    } catch (error) {
        console.error('[AuthController] Error en me:', error);
        res.status(500).json({
            success: false,
            message: 'Error obteniendo información del usuario'
        });
    }
};

// ✅ NUEVO: ENDPOINT DE LOGOUT
exports.logout = async (req, res) => {
    try {
        // Aquí podrías invalidar el token en una blacklist si quisieras
        // Por ahora, simplemente confirmamos el logout
        
        console.log(`🚪 [Auth] Logout: ${req.user?.email || 'Usuario desconocido'}`);
        
        res.json({
            success: true,
            message: 'Logout exitoso'
        });
    } catch (error) {
        console.error('[AuthController] Error en logout:', error);
        res.status(500).json({
            success: false,
            message: 'Error en logout'
        });
    }
};

// ✅ NUEVO: VERIFICAR ROL
exports.checkRole = (requiredRole) => {
    return (req, res, next) => {
        const userRole = req.user?.role;
        
        if (!userRole) {
            return res.status(401).json({
                success: false,
                error: 'Usuario no autenticado'
            });
        }

        // SuperAdmin tiene acceso a todo
        if (userRole === 'superadmin') {
            return next();
        }

        // Admin tiene acceso a funciones de admin y user
        if (requiredRole === 'admin' && (userRole === 'admin' || userRole === 'superadmin')) {
            return next();
        }

        // User solo tiene acceso a funciones básicas
        if (requiredRole === 'user') {
            return next();
        }

        // Si llegamos aquí, no tiene el rol requerido
        return res.status(403).json({
            success: false,
            error: `Acceso denegado. Se requiere rol: ${requiredRole}`
        });
    };
};