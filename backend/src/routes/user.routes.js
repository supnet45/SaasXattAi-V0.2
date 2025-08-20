const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
// const authMiddleware = require('../middleware/auth.middleware'); // Asumimos que este middleware existirá

// APLICAR MIDDLEWARE DE AUTENTICACIÓN A TODAS LAS RUTAS
// router.use(authMiddleware.verifyToken);

/**
 * @module UserRoutes
 * @description Rutas para la gestión de usuarios dentro de un tenant.
 */

// Obtener la lista de usuarios del tenant del admin autenticado
router.get('/', userController.getUsersByTenant);

// Crear un nuevo usuario en el tenant del admin autenticado
router.post('/', userController.createUserInTenant);

// Actualizar un usuario específico
router.put('/:id', userController.updateUser);

// Eliminar un usuario específico
router.delete('/:id', userController.deleteUser);

module.exports = router;
