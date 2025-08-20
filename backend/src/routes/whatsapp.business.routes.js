// backend/src/routes/whatsapp.business.routes.js

const express = require('express');
const router = express.Router();
const whatsappBusinessController = require('../controllers/whatsapp.business.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const businessValidation = require('../middleware/business.validation.middleware');
const rateLimit = require('express-rate-limit');

/**
 * @module WhatsAppBusinessRoutes
 * @description Rutas para obtener datos de perfiles de negocios de WhatsApp
 * 
 * Endpoints disponibles:
 * - GET    /health                     Health check del servicio
 * - GET    /contact/:phone             Información básica de contacto
 * - GET    /profile/:phone             Perfil completo de negocio
 * - POST   /profiles/bulk              Múltiples perfiles (máx 50)
 * - GET    /search/category/:category  Buscar por categoría
 * - GET    /cache/stats                Estadísticas del cache
 * - DELETE /cache                      Limpiar cache
 * - POST   /validate/phone             Validar número de teléfono
 */

// Rate limiting específico para business data
const businessRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 30, // 30 requests por minuto por IP
  message: {
    status: "error",
    error: "Demasiadas solicitudes. Intenta nuevamente en un minuto.",
    code: "RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting más estricto para operaciones masivas
const bulkRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 5, // 5 requests por 5 minutos por IP
  message: {
    status: "error",
    error: "Demasiadas solicitudes masivas. Intenta nuevamente en 5 minutos.",
    code: "BULK_RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting para búsquedas (más costosas)
const searchRateLimit = rateLimit({
  windowMs: 2 * 60 * 1000, // 2 minutos
  max: 10, // 10 búsquedas por 2 minutos por IP
  message: {
    status: "error",
    error: "Demasiadas búsquedas. Intenta nuevamente en 2 minutos.",
    code: "SEARCH_RATE_LIMIT_EXCEEDED"
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware común: autenticación requerida para todos los endpoints
router.use(authenticateToken);

// Aplicar logging para todas las rutas
router.use(businessValidation.logBusinessRequest);
router.use(businessValidation.logBusinessResponse);

// Aplicar rate limiting a todas las rutas
router.use(businessRateLimit);

// Endpoints públicos (dentro del contexto autenticado)

// Health check del servicio
router.get('/health', whatsappBusinessController.healthCheck);

// Validar y formatear número de teléfono
router.post('/validate/phone', whatsappBusinessController.validatePhone);

// Cache management
router.get('/cache/stats', whatsappBusinessController.getCacheStats);
router.delete('/cache', whatsappBusinessController.clearCache);

// Endpoints que requieren cliente activo
router.use(businessValidation.requireWhatsAppClient);

// Información básica de contacto
router.get('/contact/:phone', businessValidation.validatePhoneNumber, whatsappBusinessController.getContactInfo);

// Perfil completo de negocio
router.get('/profile/:phone', businessValidation.validatePhoneNumber, whatsappBusinessController.getBusinessProfile);

// Operaciones masivas (con rate limiting especial)
router.post('/profiles/bulk', bulkRateLimit, businessValidation.validateBulkPhones, businessValidation.validateBulkOptions, whatsappBusinessController.getBulkBusinessProfiles);

// Búsquedas (con rate limiting especial)
router.get('/search/category/:category', searchRateLimit, businessValidation.validateCategory, whatsappBusinessController.searchByCategory);

module.exports = router;
