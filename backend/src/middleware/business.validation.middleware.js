// backend/src/middleware/business.validation.middleware.js

/**
 * Middleware específico para validación de datos de negocios
 */

/**
 * Validar formato de número de teléfono
 */
const validatePhoneNumber = (req, res, next) => {
  const phone = req.params.phone || req.body.phone;
  
  if (!phone) {
    return res.status(400).json({
      status: "error",
      error: "Número de teléfono requerido",
      code: "MISSING_PHONE"
    });
  }

  // Validación básica de formato
  const phoneRegex = /^[\d\s\-\+\(\)]{8,20}$/;
  if (!phoneRegex.test(phone)) {
    return res.status(400).json({
      status: "error",
      error: "Formato de número de teléfono inválido",
      code: "INVALID_PHONE_FORMAT",
      data: {
        phone: phone,
        expectedFormat: "Solo números, espacios, guiones, paréntesis y signo +"
      }
    });
  }

  next();
};

/**
 * Validar array de teléfonos para operaciones masivas
 */
const validateBulkPhones = (req, res, next) => {
  const { phones } = req.body;
  
  if (!phones) {
    return res.status(400).json({
      status: "error",
      error: "Array de teléfonos requerido",
      code: "MISSING_PHONES"
    });
  }

  if (!Array.isArray(phones)) {
    return res.status(400).json({
      status: "error",
      error: "Los teléfonos deben ser un array",
      code: "INVALID_PHONES_TYPE"
    });
  }

  if (phones.length === 0) {
    return res.status(400).json({
      status: "error",
      error: "El array de teléfonos no puede estar vacío",
      code: "EMPTY_PHONES_ARRAY"
    });
  }

  if (phones.length > 50) {
    return res.status(400).json({
      status: "error",
      error: "Máximo 50 números por solicitud",
      code: "TOO_MANY_PHONES",
      data: {
        provided: phones.length,
        maximum: 50
      }
    });
  }

  // Validar cada teléfono en el array
  const phoneRegex = /^[\d\s\-\+\(\)]{8,20}$/;
  const invalidPhones = [];

  phones.forEach((phone, index) => {
    if (!phone || typeof phone !== 'string' || !phoneRegex.test(phone)) {
      invalidPhones.push({
        index: index,
        phone: phone,
        reason: !phone ? 'empty' : typeof phone !== 'string' ? 'not_string' : 'invalid_format'
      });
    }
  });

  if (invalidPhones.length > 0) {
    return res.status(400).json({
      status: "error",
      error: "Algunos números de teléfono son inválidos",
      code: "INVALID_PHONES_IN_ARRAY",
      data: {
        invalidPhones: invalidPhones,
        validCount: phones.length - invalidPhones.length,
        totalCount: phones.length
      }
    });
  }

  next();
};

/**
 * Validar parámetros de categoría
 */
const validateCategory = (req, res, next) => {
  const { category } = req.params;
  
  if (!category) {
    return res.status(400).json({
      status: "error",
      error: "Categoría requerida",
      code: "MISSING_CATEGORY"
    });
  }

  if (typeof category !== 'string') {
    return res.status(400).json({
      status: "error",
      error: "La categoría debe ser un texto",
      code: "INVALID_CATEGORY_TYPE"
    });
  }

  if (category.trim().length < 2) {
    return res.status(400).json({
      status: "error",
      error: "La categoría debe tener al menos 2 caracteres",
      code: "CATEGORY_TOO_SHORT",
      data: {
        provided: category.trim().length,
        minimum: 2
      }
    });
  }

  if (category.trim().length > 50) {
    return res.status(400).json({
      status: "error",
      error: "La categoría no puede exceder 50 caracteres",
      code: "CATEGORY_TOO_LONG",
      data: {
        provided: category.trim().length,
        maximum: 50
      }
    });
  }

  // Normalizar categoría
  req.params.category = category.trim();
  
  next();
};

/**
 * Validar opciones para operaciones masivas
 */
const validateBulkOptions = (req, res, next) => {
  const { options = {} } = req.body;
  
  // Validar maxConcurrent
  if (options.maxConcurrent !== undefined) {
    if (!Number.isInteger(options.maxConcurrent) || options.maxConcurrent < 1 || options.maxConcurrent > 5) {
      return res.status(400).json({
        status: "error",
        error: "maxConcurrent debe ser un número entero entre 1 y 5",
        code: "INVALID_MAX_CONCURRENT",
        data: {
          provided: options.maxConcurrent,
          validRange: "1-5"
        }
      });
    }
  }

  // Validar skipErrors
  if (options.skipErrors !== undefined && typeof options.skipErrors !== 'boolean') {
    return res.status(400).json({
      status: "error",
      error: "skipErrors debe ser un booleano",
      code: "INVALID_SKIP_ERRORS_TYPE",
      data: {
        provided: typeof options.skipErrors,
        expected: "boolean"
      }
    });
  }

  // Validar includeNonBusiness
  if (options.includeNonBusiness !== undefined && typeof options.includeNonBusiness !== 'boolean') {
    return res.status(400).json({
      status: "error",
      error: "includeNonBusiness debe ser un booleano",
      code: "INVALID_INCLUDE_NON_BUSINESS_TYPE",
      data: {
        provided: typeof options.includeNonBusiness,
        expected: "boolean"
      }
    });
  }

  next();
};

/**
 * Middleware de logging para requests de business data
 */
const logBusinessRequest = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const { method, originalUrl, ip } = req;
  const userAgent = req.get('User-Agent') || 'Unknown';
  
  console.log(`[${timestamp}] [BusinessData-REQUEST] ${method} ${originalUrl} - IP: ${ip} - UA: ${userAgent}`);
  
  // Log adicional para operaciones masivas
  if (req.body && req.body.phones && Array.isArray(req.body.phones)) {
    console.log(`[${timestamp}] [BusinessData-BULK] Procesando ${req.body.phones.length} números`);
  }
  
  next();
};

/**
 * Middleware de respuesta para business data
 */
const logBusinessResponse = (req, res, next) => {
  const originalSend = res.send;
  
  res.send = function(data) {
    const timestamp = new Date().toISOString();
    const { method, originalUrl } = req;
    const statusCode = res.statusCode;
    
    // Log básico de respuesta
    console.log(`[${timestamp}] [BusinessData-RESPONSE] ${method} ${originalUrl} - Status: ${statusCode}`);
    
    // Log adicional para errores
    if (statusCode >= 400) {
      try {
        const responseData = JSON.parse(data);
        console.log(`[${timestamp}] [BusinessData-ERROR] ${responseData.error || 'Unknown error'} - Code: ${responseData.code || 'UNKNOWN'}`);
      } catch (e) {
        console.log(`[${timestamp}] [BusinessData-ERROR] Error parsing response data`);
      }
    }
    
    originalSend.call(this, data);
  };
  
  next();
};

/**
 * Verificar si el cliente de WhatsApp está disponible
 * Reemplaza la función requireClient que no estaba disponible
 */
const requireWhatsAppClient = (req, res, next) => {
  try {
    const whatsappService = require('../services/whatsapp.service');
    
    if (!whatsappService.isConnected()) {
      return res.status(503).json({
        status: "error",
        error: "WhatsApp no está conectado",
        code: "WHATSAPP_NOT_CONNECTED"
      });
    }
    
    const client = whatsappService.getClient();
    if (!client) {
      return res.status(503).json({
        status: "error",
        error: "Cliente de WhatsApp no disponible",
        code: "WHATSAPP_CLIENT_UNAVAILABLE" 
      });
    }
    
    // El cliente está disponible, continuar
    next();
  } catch (error) {
    console.error("Error en middleware requireWhatsAppClient:", error);
    return res.status(500).json({
      status: "error",
      error: "Error verificando cliente de WhatsApp",
      code: "MIDDLEWARE_ERROR"
    });
  }
};

module.exports = {
  validatePhoneNumber,
  validateBulkPhones,
  validateCategory,
  validateBulkOptions,
  logBusinessRequest,
  logBusinessResponse,
  requireWhatsAppClient
};
