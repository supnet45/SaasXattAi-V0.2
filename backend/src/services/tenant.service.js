// backend/src/services/tenant.service.js

// 1. Importaciones de módulos necesarios
const pool = require('../database/supabase'); // Pool de conexiones a PostgreSQL
const bcrypt = require('bcrypt'); // Para hashear contraseñas

/**
 * @module TenantService
 * @description Servicio para gestionar la lógica de negocio de los tenants (clientes).
 */
const tenantService = {
  /**
   * Crea un nuevo tenant y su usuario admin asociado.
   * Utiliza una transacción de base de datos para garantizar la atomicidad de la operación.
   * @param {object} tenantData - Datos del tenant.
   * @param {object} adminUserData - Datos del usuario administrador.
   * @returns {Promise<{tenant: object, adminUser: object}>} Objeto con el tenant y el usuario creados.
   * @throws {Error} Si alguna parte del proceso falla.
   */
  createTenantAndAdmin: async (tenantData, adminUserData) => {
    console.log('[DEBUG] Datos recibidos en createTenantAndAdmin:', { tenantData, adminUserData });

    try {
      const client = await pool.connect();
      await client.query('BEGIN');

      const tenantQuery = `
        INSERT INTO tenants (name, company_email, status, plan_type)
        VALUES ($1, $2, $3, $4)
        RETURNING *;
      `;
      const tenantValues = [
        tenantData.name,
        tenantData.company_email,
        tenantData.status || 'active',
        tenantData.plan_type || 'basic',
      ];

      console.log('[DEBUG] Ejecutando consulta para crear tenant:', tenantQuery, tenantValues);

      const tenantResult = await client.query(tenantQuery, tenantValues);
      const newTenant = tenantResult.rows[0];

      console.log('[DEBUG] Tenant creado:', newTenant);

      // --- INICIO DEL CÓDIGO A AÑADIR ---
      // Hashear la contraseña del administrador
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(adminUserData.password, salt);

      // Insertar el usuario administrador
      const userQuery = `
        INSERT INTO users (tenant_id, name, email, password_hash, role)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, role;
      `;
      const userValues = [
        newTenant.id,
        adminUserData.name,
        adminUserData.email,
        passwordHash,
        'admin',
      ];

      console.log('[DEBUG] Ejecutando consulta para crear usuario admin:', userQuery, userValues);

      const adminUserResult = await client.query(userQuery, userValues);
      const newAdminUser = adminUserResult.rows[0];

      console.log('[DEBUG] Usuario admin creado:', newAdminUser);
      // --- FIN DEL CÓDIGO A AÑADIR ---

      await client.query('COMMIT');
      return { tenant: newTenant, adminUser: newAdminUser };
    } catch (error) {
      console.error('[SERVICE ERROR] Error al crear tenant:', error);
      await client.query('ROLLBACK');
      throw new Error('Error al crear el tenant y el usuario administrador.');
    } finally {
      client.release();
    }
  },

  /**
   * Obtiene los detalles de un tenant por su ID.
   * @param {string} tenantId - El UUID del tenant a buscar.
   * @returns {Promise<object|null>} El objeto tenant si se encuentra, o null.
   */
  getTenantById: async (tenantId) => {
    try {
      const result = await pool.query('SELECT * FROM tenants WHERE id = $1', [tenantId]);
      return result.rows[0] || null;
    } catch (error) {
      console.error(`[TenantService.getTenantById] Error al obtener tenant ${tenantId}:`, error);
      throw new Error('Error en la base de datos al obtener el tenant.');
    }
  },

  /**
   * Obtiene una lista de todos los tenants.
   * @returns {Promise<Array<object>>} Un array con todos los tenants.
   */
  getAllTenants: async () => {
    try {
      const result = await pool.query('SELECT * FROM tenants ORDER BY created_at DESC');
      return result.rows;
    } catch (error) {
      console.error('[TenantService.getAllTenants] Error al obtener todos los tenants:', error);
      throw new Error('Error en la base de datos al listar los tenants.');
    }
  },

  /**
   * Actualiza un tenant por su ID.
   * @param {string} tenantId - El ID del tenant a actualizar.
   * @param {object} tenantData - Los datos a actualizar.
   * @returns {Promise<object|null>} El tenant actualizado o null si no se encuentra.
   */
  updateTenant: async (tenantId, tenantData) => {
    try {
        const fields = Object.keys(tenantData);
        let values = Object.values(tenantData);

        if (fields.length === 0) {
            return await tenantService.getTenantById(tenantId);
        }

        // Convertir valores que son objetos a strings JSON
        const processedValues = values.map(val => {
            if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
                return JSON.stringify(val);
            }
            return val;
        });

        const setClause = fields.map((field, index) => `${field} = $${index + 1}`).join(', ');
        
        const query = `
            UPDATE tenants
            SET ${setClause}, updated_at = NOW()
            WHERE id = $${fields.length + 1}
            RETURNING *;
        `;

        const queryValues = [...processedValues, tenantId];

        const result = await pool.query(query, queryValues);
        return result.rows[0] || null;

    } catch (error) {
        console.error('[TenantService.updateTenant] Error al actualizar tenant:', error);
        throw new Error('Error en la base de datos al actualizar el tenant.');
    }
  },

  /**
   * Elimina un tenant por su ID.
   * @param {string} tenantId - El ID del tenant a eliminar.
   * @returns {Promise<boolean>} True si se eliminó, false si no se encontró.
   */
  deleteTenant: async (tenantId) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Paso 1: Eliminar todos los usuarios asociados a este tenant
        const deleteUsersQuery = 'DELETE FROM users WHERE tenant_id = $1';
        await client.query(deleteUsersQuery, [tenantId]);
        console.log(`[Service] Usuarios para el tenant ${tenantId} eliminados.`);

        // Paso 2: Eliminar el tenant
        const deleteTenantQuery = 'DELETE FROM tenants WHERE id = $1 RETURNING id;';
        const result = await client.query(deleteTenantQuery, [tenantId]);
        
        await client.query('COMMIT');
        console.log(`[Service] Tenant ${tenantId} eliminado exitosamente.`);

        return result.rowCount > 0; // True si el tenant fue eliminado
    } catch (error) {
        await client.query('ROLLBACK'); // Deshacer la transacción en caso de error
        console.error(`[TenantService.deleteTenant] Error al eliminar tenant ${tenantId}:`, error);
        throw new Error('Error en la base de datos al eliminar el tenant y sus usuarios.');
    } finally {
        client.release(); // Liberar el cliente de vuelta al pool
    }
  },

  /**
   * Verifica la estructura de la tabla tenants.
   * @returns {Promise<void>}
   */
  checkTableStructure: async () => {
    try {
      const query = `
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'tenants';
      `;
      const result = await pool.query(query);
      console.log('[DEBUG] Estructura de la tabla tenants:', result.rows);
    } catch (error) {
      console.error('[ERROR] No se pudo obtener la estructura de la tabla tenants:', error);
    }
  },
};

module.exports = tenantService;
