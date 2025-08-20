const tenantService = require('../services/tenant.service');

/**
 * @module TenantController
 * @description Controlador para manejar las solicitudes HTTP relacionadas con tenants (clientes).
 */
const tenantController = {
  /**
   * Maneja la solicitud POST para crear un nuevo tenant y su usuario administrador asociado.
   * @param {object} req - Objeto de solicitud Express.
   * @param {object} res - Objeto de respuesta Express.
   */
  createTenant: async (req, res) => {
    console.log('[DEBUG] Cuerpo de la petición recibido:', req.body); // Log inicial

    const {
      companyName,
      companyEmail,
      companyPhone,
      companyWebsite,
      clientStatus,
      planType,
      adminName,
      adminEmail,
      adminPassword,
      confirmPassword,
    } = req.body;

    // Validaciones básicas
    if (!companyName) return res.status(400).json({ message: 'Nombre de empresa requerido.' });
    if (!companyEmail) return res.status(400).json({ message: 'Email de empresa requerido.' });
    if (!adminName) return res.status(400).json({ message: 'Nombre del administrador requerido.' });
    if (!adminEmail) return res.status(400).json({ message: 'Email del administrador requerido.' });
    if (!adminPassword || !confirmPassword) return res.status(400).json({ message: 'Contraseña y confirmación requeridas.' });
    if (adminPassword !== confirmPassword) return res.status(400).json({ message: 'Las contraseñas no coinciden.' });
    if (adminPassword.length < 8) return res.status(400).json({ message: 'La contraseña debe tener al menos 8 caracteres.' });
    if (!/\S+@\S+\.\S+/.test(companyEmail)) return res.status(400).json({ message: 'Formato de email de empresa inválido.' });
    if (!/\S+@\S+\.\S+/.test(adminEmail)) return res.status(400).json({ message: 'Formato de email del administrador inválido.' });

    console.log('[DEBUG] Validaciones pasadas. Datos:', { companyName, companyEmail });

    // Agrupar los datos como el servicio espera
    const tenantData = {
      name: companyName,
      status: clientStatus || 'active',
      plan_type: planType || 'basic',
      company_email: companyEmail,
      phone_number: companyPhone || null,
      website: companyWebsite || null,
      n8n_webhook_url_base: null,
      retelai_api_key: null,
    };

    const adminUserData = {
      name: adminName,
      email: adminEmail,
      password: adminPassword,
    };

    try {
      // Llamar al servicio para crear el tenant y el usuario admin
      const result = await tenantService.createTenantAndAdmin(tenantData, adminUserData);

      // Responder con éxito
      return res.status(201).json({
        message: 'Cliente y usuario administrador creados exitosamente.',
        data: result,
      });
    } catch (error) {
      console.error('[TenantController.createTenant] Error inesperado:', error);
      return res.status(500).json({ message: 'Error interno del servidor.' });
    }
  },

  /**
   * Maneja la solicitud GET para obtener la lista de todos los tenants.
   * @param {object} req - Objeto de solicitud Express.
   * @param {object} res - Objeto de respuesta Express.
   */
  getTenants: async (req, res) => {
    try {
      const tenants = await tenantService.getAllTenants(); // Llamar al servicio para obtener los tenants
      res.status(200).json(tenants);
    } catch (error) {
      // Log de diagnóstico para depurar el error
      console.error('[CONTROLLER ERROR] Fallo en getTenants:', error);

      res.status(400).json({ message: 'Error al obtener la lista de clientes.', error: error.message });
    }
  },

  /**
   * Maneja la solicitud GET para obtener un tenant específico por su ID.
   * @param {object} req - Objeto de solicitud Express.
   * @param {object} res - Objeto de respuesta Express.
   */
  getTenantById: async (req, res) => {
    try {
      const { id: tenantId } = req.params;

      // Validar tenantId como UUID
      if (!/^[0-9a-fA-F-]{36}$/.test(tenantId)) {
        return res.status(400).json({ message: 'ID de tenant inválido.' });
      }

      const tenant = await tenantService.getTenantById(tenantId);

      if (!tenant) {
        return res.status(404).json({ message: 'Tenant no encontrado.' });
      }

      return res.status(200).json(tenant);
    } catch (error) {
      console.error('[TenantController.getTenantById] Error inesperado:', error);
      return res.status(500).json({ message: 'Error interno del servidor.' });
    }
  },

  /**
   * Maneja la solicitud PUT para actualizar un tenant por su ID.
   * @param {object} req - Objeto de solicitud Express.
   * @param {object} res - Objeto de respuesta Express.
   */
  updateTenant: async (req, res) => {
    try {
      const { id: tenantId } = req.params;
      const tenantData = req.body;

      // Validar tenantId como UUID
      if (!/^[0-9a-fA-F-]{36}$/.test(tenantId)) {
        return res.status(400).json({ message: 'ID de tenant inválido.' });
      }

      const updatedTenant = await tenantService.updateTenant(tenantId, tenantData);

      if (!updatedTenant) {
        return res.status(404).json({ message: 'Tenant no encontrado.' });
      }

      return res.status(200).json(updatedTenant);
    } catch (error) {
      console.error('[TenantController.updateTenant] Error inesperado:', error);
      return res.status(500).json({ message: 'Error interno del servidor.' });
    }
  },

  /**
   * Maneja la solicitud DELETE para eliminar un tenant por su ID.
   * @param {object} req - Objeto de solicitud Express.
   * @param {object} res - Objeto de respuesta Express.
   */
  deleteTenant: async (req, res) => {
    try {
      const { id: tenantId } = req.params;

      // Validar tenantId como UUID
      if (!/^[0-9a-fA-F-]{36}$/.test(tenantId)) {
        return res.status(400).json({ message: 'ID de tenant inválido.' });
      }

      const deleted = await tenantService.deleteTenant(tenantId);

      if (!deleted) {
        return res.status(404).json({ message: 'Tenant no encontrado.' });
      }

      return res.status(200).json({ message: 'Tenant eliminado exitosamente.' });
    } catch (error) {
      console.error('[TenantController.deleteTenant] Error inesperado:', error);
      return res.status(500).json({ message: 'Error interno del servidor.' });
    }
  },
};

module.exports = tenantController;
