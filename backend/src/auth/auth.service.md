// backend/src/auth/auth.service.js

// 1. Importar el pool de conexiones a la base de datos
const pool = require('../database/supabase');

// 2. Importar bcrypt para la comparación de contraseñas
const bcrypt = require('bcrypt');

// 3. Importar jsonwebtoken para la creación de JWTs
const jwt = require('jsonwebtoken');

// 4. Cargar las variables de entorno para JWT
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN;

/**
 * @module AuthService
 * @description Servicio para manejar la lógica de autenticación.
 */
const authService = {
  /**
   * Busca un usuario en la tabla 'users' por su dirección de email.
   */
  findUserByEmail: async (email) => {
    if (!email) {
      console.warn('[AuthService.findUserByEmail] Email no proporcionado.');
      return null;
    }

    // --- INICIO DE LA CORRECCIÓN ---
    // Se elimina "token_version" de la consulta SELECT.
    const query = {
      text: 'SELECT id, email, password_hash, name, role FROM users WHERE email = $1',
      values: [email.toLowerCase()],
    };
    // --- FIN DE LA CORRECCIÓN ---

    try {
      console.log(`[AuthService.findUserByEmail] Buscando usuario con email: ${email}`);
      const result = await pool.query(query);
      if (result.rows.length > 0) {
        console.log(`[AuthService.findUserByEmail] Usuario encontrado: ${result.rows[0].email}`);
        return result.rows[0];
      }
      console.log(`[AuthService.findUserByEmail] Usuario no encontrado con email: ${email}`);
      return null;
    } catch (error) {
      console.error(`[AuthService.findUserByEmail] Error al buscar usuario por email (${email}):`, error.message);
      throw new Error('Error en la base de datos al buscar el usuario.');
    }
  },

  /**
   * Compara una contraseña en texto plano con una contraseña hasheada.
   */
  comparePassword: async (plainPassword, hashedPassword) => {
    if (!plainPassword || !hashedPassword) {
      return false;
    }
    try {
      const match = await bcrypt.compare(plainPassword, hashedPassword);
      return match;
    } catch (error) {
      console.error('[AuthService.comparePassword] Error al comparar contraseñas:', error);
      throw new Error('Error durante la verificación de la contraseña.');
    }
  },

  /**
   * Genera un Access Token y un Refresh Token para un usuario.
   */
  generateTokens: (user) => {
    if (!JWT_SECRET || !JWT_EXPIRES_IN || !JWT_REFRESH_SECRET || !JWT_REFRESH_EXPIRES_IN) {
      console.error('[AuthService.generateTokens] Faltan variables de entorno para JWT.');
      throw new Error('Error de configuración del servidor: Faltan secretos para JWT.');
    }

    // --- INICIO DE LA CORRECCIÓN ---
    // Se elimina la dependencia de 'token_version' que ya no se obtiene de la DB.
    if (!user || !user.id || !user.email || !user.role) {
      console.error('[AuthService.generateTokens] Objeto usuario inválido o incompleto:', user);
      throw new Error('Datos de usuario incompletos para generar tokens.');
    }
    // --- FIN DE LA CORRECCIÓN ---

    try {
      const accessTokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role,
      };

      const refreshTokenPayload = {
        id: user.id,
      };

      const accessToken = jwt.sign(accessTokenPayload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
      const refreshToken = jwt.sign(refreshTokenPayload, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });

      return { accessToken, refreshToken };
    } catch (error) {
      console.error('[AuthService.generateTokens] Error al generar tokens JWT:', error);
      throw new Error('Error al generar los tokens de autenticación.');
    }
  },
};

module.exports = authService;
