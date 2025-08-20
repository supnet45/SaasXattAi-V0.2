const express = require('express');
const tenantController = require('../controllers/tenant.controller');

const router = express.Router();

/**
 * @module TenantRoutes
 * @description Rutas para la gestión de tenants (clientes).
 */

// Ruta para crear un nuevo tenant
router.post('/', tenantController.createTenant);

// Ruta para obtener la lista de todos los tenants
router.get('/', tenantController.getTenants);

// Ruta para obtener un tenant específico por su ID
router.get('/:id', tenantController.getTenantById);

// Ruta para actualizar un tenant por su ID
router.put('/:id', tenantController.updateTenant);

// Ruta para eliminar un tenant por su ID
router.delete('/:id', tenantController.deleteTenant);

module.exports = router;
