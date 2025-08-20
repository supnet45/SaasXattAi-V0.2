const pool = require('../database/supabase'); // Pool de conexiones a la DB
const bcrypt = require('bcryptjs');

/**
 * @module UserService
 * @description Servicio para la lógica de negocio de los usuarios.
 */
const userService = {
  /**
   * Obtiene todos los usuarios que pertenecen a un tenant específico.
   * @param {string} tenantId - El ID del tenant.
   * @returns {Promise<Array<object>>} Una lista de usuarios (sin el hash de la contraseña).
   */
  getUsersByTenantId: async (tenantId) => {
    try {
      const query = `
        SELECT id, name, email, role, tenant_id 
        FROM users 
        WHERE tenant_id = $1 
        ORDER BY name ASC;
      `;
      const result = await pool.query(query, [tenantId]);
      return result.rows;
    } catch (error) {
      console.error(`[UserService] Error al obtener usuarios para el tenant ${tenantId}:`, error);
      throw new Error('Error de base de datos al obtener usuarios.');
    }
  },

  /**
   * Crea un nuevo usuario en la base de datos.
   * @param {object} userData - Datos del usuario (name, email, password, role, tenant_id).
   * @returns {Promise<object>} El nuevo usuario creado (sin el hash).
   */
  createUser: async (userData) => {
    const { name, email, password, role = 'user', tenant_id } = userData;
    try {
      // Hashear la contraseña antes de guardarla
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);

      const query = `
        INSERT INTO users (name, email, password_hash, role, tenant_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, role;
      `;
      const values = [name, email, password_hash, role, tenant_id];
      
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('[UserService] Error al crear usuario:', error);
      // Manejar errores de duplicados (ej. email ya existe)
      if (error.code === '23505') { // Código de error para violación de unicidad en PostgreSQL
        throw new Error('El email proporcionado ya está en uso.');
      }
      throw new Error('Error de base de datos al crear el usuario.');
    }
  },

  /**
   * Actualiza los datos de un usuario.
   * @param {string} userId - ID del usuario a actualizar.
   * @param {object} userData - Datos a actualizar (ej. { name, role }).
   * @returns {Promise<object|null>} El usuario actualizado.
   */
  updateUser: async (userId, userData) => {
    const { name, role } = userData; // Solo permitimos actualizar estos campos por ahora
    try {
      const query = `
        UPDATE users
        SET name = $1, role = $2
        WHERE id = $3
        RETURNING id, name, email, role;
      `;
      const values = [name, role, userId];
      const result = await pool.query(query, values);
      return result.rows[0] || null;
    } catch (error) {
      console.error(`[UserService] Error al actualizar usuario ${userId}:`, error);
      throw new Error('Error de base de datos al actualizar el usuario.');
    }
  },

  /**
   * Elimina un usuario de la base de datos.
   * @param {string} userId - ID del usuario a eliminar.
   * @returns {Promise<boolean>} True si se eliminó, false si no se encontró.
   */
  deleteUser: async (userId) => {
    try {
      const query = 'DELETE FROM users WHERE id = $1;';
      const result = await pool.query(query, [userId]);
      return result.rowCount > 0;
    } catch (error) {
      console.error(`[UserService] Error al eliminar usuario ${userId}:`, error);
      throw new Error('Error de base de datos al eliminar el usuario.');
    }
  },

  /**
   * Autentica a un usuario verificando sus credenciales.
   * @param {string} email - El email del usuario.
   * @param {string} password - La contraseña del usuario.
   * @returns {Promise<object|null>} El usuario autenticado (sin el hash de la contraseña) o null si falla.
   */
  authenticateUser: async (email, password) => {
    try {
      const query = 'SELECT id, name, email, password_hash, role FROM users WHERE email = $1';
      const result = await pool.query(query, [email]);

      if (result.rows.length === 0) {
        return null;
      }

      const user = result.rows[0];
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);

      if (!isPasswordValid) {
        return null;
      }

      delete user.password_hash; // Eliminar el hash de la contraseña antes de devolver el usuario
      return user;
    } catch (error) {
      console.error('[UserService] Error al autenticar usuario:', error);
      throw new Error('Error al autenticar usuario');
    }
  },
};

module.exports = userService;
