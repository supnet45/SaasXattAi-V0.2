const userService = require('../services/user.service');

/**
 * @module UserController
 * @description Controlador para manejar las peticiones de gestión de usuarios.
 */

exports.getUsersByTenant = async (req, res) => {
    try {
        // El ID ahora viene de un query param, ej: /api/users?tenantId=1
        const { tenantId } = req.query;

        if (!tenantId) {
            // Si no se provee un tenantId, devolvemos un error
            return res.status(400).json({ message: 'El query parameter "tenantId" es requerido.' });
        }

        const users = await userService.getUsersByTenantId(tenantId);
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener usuarios.', error: error.message });
    }
};

exports.createUserInTenant = async (req, res) => {
    try {
        // Lógica futura: const requestingUser = req.user;
        
        // El tenant_id puede venir del cuerpo de la petición (para el SuperAdmin)
        // o del token del usuario autenticado (para un Admin de empresa).
        const tenantId = req.body.tenant_id; // || requestingUser.tenant_id;

        if (!tenantId) {
            return res.status(400).json({ message: 'El ID del Tenant es requerido.' });
        }

        const userData = { ...req.body, tenant_id: tenantId };

        // Validación básica de entrada
        if (!userData.name || !userData.email || !userData.password) {
            return res.status(400).json({ message: 'Nombre, email y contraseña son requeridos.'});
        }

        const newUser = await userService.createUser(userData);
        res.status(201).json(newUser);
    } catch (error) {
        // El servicio ya maneja el error de email duplicado.
        res.status(500).json({ message: error.message || 'Error al crear usuario.' });
    }
};

exports.updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        // const requestingUser = req.user; // Info del admin que hace la petición

        // Aquí iría una lógica de autorización para asegurar que el admin
        // solo pueda editar usuarios de su propio tenant.
        
        const updatedUser = await userService.updateUser(id, req.body);
        if (!updatedUser) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Error al actualizar usuario.', error: error.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        // const requestingUser = req.user;

        // Aquí también iría lógica de autorización.

        const success = await userService.deleteUser(id);
        if (!success) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        res.status(204).send(); // Éxito, sin contenido
    } catch (error) {
        res.status(500).json({ message: 'Error al eliminar usuario.', error: error.message });
    }
};
