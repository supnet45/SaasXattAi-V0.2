// backend/src/controllers/whatsapp.business.controller.js

const businessDataService = require("../services/whatsapp.business.service");

/**
 * Controlador para manejar endpoints de datos de perfiles de negocios de WhatsApp
 * Complementa al whatsapp.controller principal sin interferir con su lógica
 */
const whatsappBusinessController = {
  /**
   * GET /business/contact/:phone
   * Obtiene información básica de un contacto
   */
  getContactInfo: async (req, res) => {
    try {
      const { phone } = req.params;
      
      if (!phone) {
        return res.status(400).json({
          status: "error",
          error: "Número de teléfono requerido",
          code: "MISSING_PHONE"
        });
      }

      const contactInfo = await businessDataService.getContactInfo(phone);
      
      return res.json({
        status: "success",
        data: contactInfo,
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en getContactInfo:", error.message);
      
      if (error.message.includes('no está conectado')) {
        return res.status(503).json({
          status: "error",
          error: "WhatsApp no está conectado",
          code: "NOT_CONNECTED"
        });
      }
      
      if (error.message.includes('no disponible')) {
        return res.status(503).json({
          status: "error",
          error: "Cliente WhatsApp no disponible",
          code: "CLIENT_UNAVAILABLE"
        });
      }
      
      if (error.message.includes('Número de teléfono requerido')) {
        return res.status(400).json({
          status: "error",
          error: error.message,
          code: "INVALID_PHONE"
        });
      }
      
      return res.status(500).json({
        status: "error",
        error: "Error obteniendo información del contacto",
        details: error.message,
        code: "INTERNAL_ERROR"
      });
    }
  },

  /**
   * GET /business/profile/:phone
   * Obtiene el perfil completo de un negocio
   */
  getBusinessProfile: async (req, res) => {
    try {
      const { phone } = req.params;
      
      if (!phone) {
        return res.status(400).json({
          status: "error",
          error: "Número de teléfono requerido",
          code: "MISSING_PHONE"
        });
      }

      const businessProfile = await businessDataService.getBusinessProfile(phone);
      
      // Verificar si es un negocio
      if (businessProfile.error && businessProfile.error.includes('no es un WhatsApp Business')) {
        return res.status(422).json({
          status: "error",
          error: "El número no corresponde a un WhatsApp Business",
          code: "NOT_BUSINESS",
          data: {
            contact: businessProfile.contact,
            isBusiness: false
          }
        });
      }
      
      return res.json({
        status: "success",
        data: businessProfile,
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en getBusinessProfile:", error.message);
      
      if (error.message.includes('no está conectado')) {
        return res.status(503).json({
          status: "error",
          error: "WhatsApp no está conectado",
          code: "NOT_CONNECTED"
        });
      }
      
      if (error.message.includes('no disponible')) {
        return res.status(503).json({
          status: "error",
          error: "Cliente WhatsApp no disponible",
          code: "CLIENT_UNAVAILABLE"
        });
      }
      
      return res.status(500).json({
        status: "error",
        error: "Error obteniendo perfil de negocio",
        details: error.message,
        code: "INTERNAL_ERROR"
      });
    }
  },

  /**
   * POST /business/profiles/bulk
   * Obtiene múltiples perfiles de negocio
   */
  getBulkBusinessProfiles: async (req, res) => {
    try {
      const { phones, options = {} } = req.body;
      
      if (!phones || !Array.isArray(phones)) {
        return res.status(400).json({
          status: "error",
          error: "Se requiere un array de números de teléfono",
          code: "INVALID_PHONES_ARRAY"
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
          code: "TOO_MANY_PHONES"
        });
      }

      // Configurar opciones por defecto
      const processOptions = {
        maxConcurrent: Math.min(options.maxConcurrent || 3, 5), // Máximo 5 concurrentes
        skipErrors: options.skipErrors !== false, // Por defecto true
        includeNonBusiness: options.includeNonBusiness || false
      };

      const results = await businessDataService.getBulkBusinessProfiles(phones, processOptions);
      
      return res.json({
        status: "success",
        data: results,
        summary: {
          total: results.total,
          successful: results.successful,
          failed: results.failed,
          successRate: ((results.successful / results.total) * 100).toFixed(2) + '%'
        },
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en getBulkBusinessProfiles:", error.message);
      
      if (error.message.includes('no está conectado')) {
        return res.status(503).json({
          status: "error",
          error: "WhatsApp no está conectado",
          code: "NOT_CONNECTED"
        });
      }
      
      return res.status(500).json({
        status: "error",
        error: "Error en procesamiento masivo",
        details: error.message,
        code: "BULK_PROCESSING_ERROR"
      });
    }
  },

  /**
   * GET /business/search/category/:category
   * Busca negocios por categoría
   */
  searchByCategory: async (req, res) => {
    try {
      const { category } = req.params;
      
      if (!category || category.trim().length < 2) {
        return res.status(400).json({
          status: "error",
          error: "Categoría debe tener al menos 2 caracteres",
          code: "INVALID_CATEGORY"
        });
      }

      const businesses = await businessDataService.searchBusinessByCategory(category);
      
      return res.json({
        status: "success",
        data: {
          category: category,
          count: businesses.length,
          businesses: businesses
        },
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en searchByCategory:", error.message);
      
      if (error.message.includes('no está conectado')) {
        return res.status(503).json({
          status: "error",
          error: "WhatsApp no está conectado",
          code: "NOT_CONNECTED"
        });
      }
      
      return res.status(500).json({
        status: "error",
        error: "Error buscando por categoría",
        details: error.message,
        code: "SEARCH_ERROR"
      });
    }
  },

  /**
   * GET /business/cache/stats
   * Obtiene estadísticas del cache
   */
  getCacheStats: async (req, res) => {
    try {
      const stats = businessDataService.getCacheStats();
      
      return res.json({
        status: "success",
        data: stats,
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en getCacheStats:", error.message);
      
      return res.status(500).json({
        status: "error",
        error: "Error obteniendo estadísticas del cache",
        details: error.message,
        code: "CACHE_STATS_ERROR"
      });
    }
  },

  /**
   * DELETE /business/cache
   * Limpia el cache manualmente
   */
  clearCache: async (req, res) => {
    try {
      businessDataService.clearCache();
      
      return res.json({
        status: "success",
        data: {
          message: "Cache limpiado correctamente"
        },
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en clearCache:", error.message);
      
      return res.status(500).json({
        status: "error",
        error: "Error limpiando cache",
        details: error.message,
        code: "CACHE_CLEAR_ERROR"
      });
    }
  },

  /**
   * POST /business/validate/phone
   * Valida y formatea un número de teléfono
   */
  validatePhone: async (req, res) => {
    try {
      const { phone } = req.body;
      
      if (!phone) {
        return res.status(400).json({
          status: "error",
          error: "Número de teléfono requerido",
          code: "MISSING_PHONE"
        });
      }

      const formattedPhone = businessDataService.formatPhoneNumber(phone);
      
      return res.json({
        status: "success",
        data: {
          original: phone,
          formatted: formattedPhone,
          isValid: true
        },
        timestamp: Date.now()
      });

    } catch (error) {
      console.error("Error en validatePhone:", error.message);
      
      return res.status(400).json({
        status: "error",
        error: "Número de teléfono inválido",
        details: error.message,
        code: "INVALID_PHONE",
        data: {
          original: req.body.phone,
          isValid: false
        }
      });
    }
  },

  /**
   * GET /business/health
   * Endpoint de salud específico para business data service
   */
  healthCheck: async (req, res) => {
    try {
      // Verificar dependencias del servicio principal
      const whatsappService = require("../services/whatsapp.service");
      const isConnected = whatsappService.isConnected();
      const hasClient = !!whatsappService.getClient();
      
      // Estadísticas del cache
      const cacheStats = businessDataService.getCacheStats();
      
      const health = {
        service: "WhatsApp Business Data Service",
        status: isConnected ? "healthy" : "degraded",
        dependencies: {
          whatsapp: {
            connected: isConnected,
            hasClient: hasClient
          }
        },
        cache: {
          profileCacheSize: cacheStats.profileCache.size,
          contactCacheSize: cacheStats.contactCache.size
        },
        uptime: process.uptime(),
        timestamp: Date.now()
      };
      
      const statusCode = isConnected ? 200 : 503;
      
      return res.status(statusCode).json({
        status: "success",
        data: health
      });

    } catch (error) {
      console.error("Error en healthCheck:", error.message);
      
      return res.status(500).json({
        status: "error",
        error: "Error verificando salud del servicio",
        details: error.message,
        code: "HEALTH_CHECK_ERROR"
      });
    }
  }
};

module.exports = whatsappBusinessController;
