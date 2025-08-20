// backend/src/routes/auth.routes.js

// 1. Importar express para crear un Router
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

// Importaciones faltantes que necesitas para el login
const bcrypt = require('bcryptjs'); // o 'bcrypt'
const jwt = require('jsonwebtoken');
const pool = require('../database/supabase'); // ✅ CORREGIDO: usar la ruta correcta

// 4. Definir la ruta API para el login (con lógica completa)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email y contraseña son requeridos.' });
    }

    // 1. Buscar usuario por email en la base de datos usando node-postgres (pg)
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    // 2. Validar la contraseña
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    // 3. Crear el payload para el token JWT
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      tenant_id: user.tenant_id,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

    // 4. Establecer la cookie HttpOnly
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000,
      path: '/',
    });

    res.json({ success: true, user: payload });
  } catch (error) {
    console.error('Error en el login:', error);
    res.status(500).json({ message: 'Error interno del servidor' });
  }
});

// ✅ NUEVAS RUTAS DE USUARIO Y LOGOUT
router.get('/me', authenticateToken, authController.me);
router.post('/logout', authenticateToken, authController.logout);

// ✅ EJEMPLO DE RUTA SOLO SUPERADMIN
router.get('/admin-only', authenticateToken, authController.checkRole('superadmin'), (req, res) => {
  res.json({ message: 'Solo SuperAdmins pueden ver esto' });
});

// 5. Exportar el Router
module.exports = router;