// backend/src/services/whatsapp.business.service.js

/**
 * WhatsApp Business Profile Data Service
 * Servicio dedicado para obtener información de perfiles de negocios
 * Complementa al whatsapp.service principal sin interferir con su arquitectura
 */

// Importar funciones específicas del servicio principal (compatible con tu arquitectura)
const { getClient, isConnected } = require('./whatsapp.service');

class WhatsAppBusinessDataService {
  constructor() {
    // Cache para evitar consultas repetitivas
    this.profileCache = new Map();
    this.contactCache = new Map();
    this.cacheTimeout = 300000; // 5 minutos
    
    // Rate limiting para evitar bloqueos de WhatsApp
    this.lastRequestTime = 0;
    this.minRequestInterval = 2000; // 2 segundos entre requests
  }

  /**
   * Logs estructurados coherentes con el servicio principal
   * Formato compatible con tu whatsapp.service.js
   */
  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [BusinessData-${level.toUpperCase()}]`;
    
    switch (level) {
      case 'error':
        console.error(`${prefix} ❌ ${message}`);
        break;
      case 'warn':
        console.warn(`${prefix} ⚠️ ${message}`);
        break;
      case 'success':
        console.log(`${prefix} ✅ ${message}`);
        break;
      default:
        console.log(`${prefix} ℹ️ ${message}`);
    }
  }

  /**
   * Rate limiting para proteger la cuenta
   */
  async enforceRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    
    if (timeSinceLastRequest < this.minRequestInterval) {
      const waitTime = this.minRequestInterval - timeSinceLastRequest;
      this.log(`Rate limiting: esperando ${waitTime}ms`, 'warn');
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastRequestTime = Date.now();
  }

  /**
   * Validar número de teléfono y formato
   */
  formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) {
      throw new Error('Número de teléfono requerido');
    }

    // Remover espacios y caracteres especiales
    let cleaned = phoneNumber.replace(/[^\d]/g, '');
    
    // Si no tiene código de país, asumir código local
    // Ajustar según tu región - ejemplo para Argentina
    if (cleaned.length <= 10 && !cleaned.startsWith('54')) {
      // Solo agregar código si parece un número local válido
      if (cleaned.length >= 8) {
        cleaned = '54' + cleaned;
      }
    }
    
    // Formato WhatsApp
    if (!cleaned.includes('@c.us')) {
      cleaned = cleaned + '@c.us';
    }
    
    return cleaned;
  }

  /**
   * Verificar cache válido
   */
  getCachedData(key, cacheMap) {
    const cached = cacheMap.get(key);
    if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
      this.log(`Usando datos en cache para: ${key}`, 'info');
      return cached.data;
    }
    return null;
  }

  /**
   * Guardar en cache
   */
  setCachedData(key, data, cacheMap) {
    cacheMap.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Obtener información básica del contacto
   * Compatible con la lógica de tu servicio principal
   */
  async getContactInfo(phoneNumber) {
    if (!isConnected()) {
      throw new Error('WhatsApp no está conectado');
    }

    const client = getClient();
    if (!client) {
      throw new Error('Cliente WhatsApp no disponible');
    }

    try {
      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      // Verificar cache
      const cached = this.getCachedData(formattedNumber, this.contactCache);
      if (cached) return cached;

      await this.enforceRateLimit();
      
      this.log(`Obteniendo información del contacto: ${formattedNumber}`);
      
      const contact = await client.getContactById(formattedNumber);
      
      const contactData = {
        id: contact.id._serialized,
        number: contact.number,
        name: contact.name || null,
        pushname: contact.pushname || null,
        shortName: contact.shortName || null,
        isMe: contact.isMe || false,
        isUser: contact.isUser || false,
        isGroup: contact.isGroup || false,
        isWAContact: contact.isWAContact || false,
        isMyContact: contact.isMyContact || false,
        isBlocked: contact.isBlocked || false,
        isBusiness: contact.isBusiness || false,
        labels: contact.labels || [],
        profilePicUrl: null
      };

      // Intentar obtener foto de perfil
      try {
        const profilePicUrl = await client.getProfilePicUrl(contact.id._serialized);
        contactData.profilePicUrl = profilePicUrl;
      } catch (picError) {
        this.log(`No se pudo obtener foto de perfil para ${formattedNumber}`, 'warn');
      }

      // Guardar en cache
      this.setCachedData(formattedNumber, contactData, this.contactCache);
      
      this.log(`Información del contacto obtenida: ${contactData.name || contactData.number}`, 'success');
      return contactData;

    } catch (error) {
      this.log(`Error obteniendo información del contacto: ${error.message}`, 'error');
      throw new Error(`No se pudo obtener información del contacto: ${error.message}`);
    }
  }

  /**
   * Obtener perfil de negocio completo
   * Compatible con la arquitectura de tu servicio principal
   */
  async getBusinessProfile(phoneNumber) {
    if (!isConnected()) {
      throw new Error('WhatsApp no está conectado');
    }

    const client = getClient();
    if (!client) {
      throw new Error('Cliente WhatsApp no disponible');
    }

    try {
      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      // Verificar cache
      const cached = this.getCachedData(formattedNumber, this.profileCache);
      if (cached) return cached;

      await this.enforceRateLimit();
      
      this.log(`Obteniendo perfil de negocio: ${formattedNumber}`);
      
      // Primero verificar si es un negocio
      const contact = await this.getContactInfo(phoneNumber);
      
      if (!contact.isBusiness) {
        throw new Error('El número no corresponde a un WhatsApp Business');
      }

      // Obtener perfil de negocio
      const businessProfile = await client.getBusinessProfileFor(formattedNumber);
      
      const profileData = {
        // Información básica del contacto
        contact: {
          id: contact.id,
          number: contact.number,
          name: contact.name,
          pushname: contact.pushname,
          isBusiness: contact.isBusiness,
          profilePicUrl: contact.profilePicUrl
        },
        
        // Información del negocio
        business: {
          id: businessProfile.wid || businessProfile.id,
          name: businessProfile.name || null,
          category: businessProfile.category || null,
          description: businessProfile.description || null,
          
          // Información de contacto
          address: businessProfile.address || null,
          email: businessProfile.email || null,
          website: businessProfile.website || null,
          
          // Ubicación
          latitude: businessProfile.latitude || null,
          longitude: businessProfile.longitude || null,
          
          // Horarios comerciales
          businessHours: this.formatBusinessHours(businessProfile.business_hours),
          
          // Estado y verificación
          isVerified: businessProfile.is_verified || false,
          catalogStatus: businessProfile.catalog_status || null,
          
          // Metadatos
          lastUpdated: Date.now(),
          source: 'whatsapp-web.js'
        }
      };

      // Guardar en cache
      this.setCachedData(formattedNumber, profileData, this.profileCache);
      
      this.log(`Perfil de negocio obtenido: ${profileData.business.name || formattedNumber}`, 'success');
      return profileData;

    } catch (error) {
      this.log(`Error obteniendo perfil de negocio: ${error.message}`, 'error');
      
      // Si el error es porque no es un negocio, devolver información básica
      if (error.message.includes('no corresponde a un WhatsApp Business')) {
        const contact = await this.getContactInfo(phoneNumber);
        return {
          contact,
          business: null,
          error: 'No es un WhatsApp Business'
        };
      }
      
      throw new Error(`No se pudo obtener el perfil de negocio: ${error.message}`);
    }
  }

  /**
   * Formatear horarios comerciales de manera legible
   */
  formatBusinessHours(businessHours) {
    if (!businessHours || typeof businessHours !== 'object') {
      return null;
    }

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const daysInSpanish = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    
    const formattedHours = {};
    
    days.forEach((day, index) => {
      if (businessHours[day]) {
        formattedHours[daysInSpanish[index]] = businessHours[day];
      }
    });

    return Object.keys(formattedHours).length > 0 ? formattedHours : null;
  }

  /**
   * Obtener múltiples perfiles de negocio (con rate limiting)
   */
  async getBulkBusinessProfiles(phoneNumbers, options = {}) {
    if (!Array.isArray(phoneNumbers)) {
      throw new Error('Se esperaba un array de números de teléfono');
    }

    const { 
      maxConcurrent = 3, 
      skipErrors = true,
      includeNonBusiness = false 
    } = options;

    const results = [];
    const errors = [];

    this.log(`Obteniendo ${phoneNumbers.length} perfiles de negocio en lotes de ${maxConcurrent}`);

    // Procesar en lotes para evitar rate limiting
    for (let i = 0; i < phoneNumbers.length; i += maxConcurrent) {
      const batch = phoneNumbers.slice(i, i + maxConcurrent);
      
      const batchPromises = batch.map(async (phoneNumber) => {
        try {
          const profile = await this.getBusinessProfile(phoneNumber);
          
          // Filtrar no-business si no se requieren
          if (!includeNonBusiness && !profile.business) {
            return null;
          }
          
          return { phoneNumber, profile, success: true };
        } catch (error) {
          const errorInfo = { phoneNumber, error: error.message, success: false };
          
          if (skipErrors) {
            this.log(`Error en ${phoneNumber}: ${error.message}`, 'warn');
            return errorInfo;
          } else {
            throw error;
          }
        }
      });

      const batchResults = await Promise.all(batchPromises);
      
      batchResults.forEach(result => {
        if (result) {
          if (result.success) {
            results.push(result);
          } else {
            errors.push(result);
          }
        }
      });

      // Pausa entre lotes
      if (i + maxConcurrent < phoneNumbers.length) {
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    }

    this.log(`Procesamiento completado: ${results.length} exitosos, ${errors.length} errores`, 'success');

    return {
      results,
      errors,
      total: phoneNumbers.length,
      successful: results.length,
      failed: errors.length
    };
  }

  /**
   * Buscar negocios por categoría
   * Utiliza los métodos del servicio principal
   */
  async searchBusinessByCategory(category) {
    if (!isConnected()) {
      throw new Error('WhatsApp no está conectado');
    }

    const client = getClient();
    if (!client) {
      throw new Error('Cliente WhatsApp no disponible');
    }

    try {
      this.log(`Buscando negocios por categoría: ${category}`);
      
      // Obtener todos los contactos
      const contacts = await client.getContacts();
      
      // Filtrar solo negocios
      const businessContacts = contacts.filter(contact => contact.isBusiness);
      
      const categoryBusinesses = [];
      
      // Verificar perfil de cada negocio (con rate limiting)
      for (const contact of businessContacts) {
        try {
          await this.enforceRateLimit();
          
          const businessProfile = await client.getBusinessProfileFor(contact.id._serialized);
          
          if (businessProfile.category && 
              businessProfile.category.toLowerCase().includes(category.toLowerCase())) {
            
            categoryBusinesses.push({
              contact: {
                id: contact.id._serialized,
                number: contact.number,
                name: contact.name,
                pushname: contact.pushname
              },
              business: {
                name: businessProfile.name,
                category: businessProfile.category,
                description: businessProfile.description,
                address: businessProfile.address,
                website: businessProfile.website,
                isVerified: businessProfile.is_verified
              }
            });
          }
        } catch (profileError) {
          this.log(`Error obteniendo perfil de ${contact.number}: ${profileError.message}`, 'warn');
        }
      }

      this.log(`Encontrados ${categoryBusinesses.length} negocios en la categoría: ${category}`, 'success');
      return categoryBusinesses;

    } catch (error) {
      this.log(`Error buscando por categoría: ${error.message}`, 'error');
      throw error;
    }
  }

  /**
   * Limpiar cache manualmente
   */
  clearCache() {
    this.profileCache.clear();
    this.contactCache.clear();
    this.log('Cache limpiado', 'info');
  }

  /**
   * Obtener estadísticas del cache
   */
  getCacheStats() {
    return {
      profileCache: {
        size: this.profileCache.size,
        entries: Array.from(this.profileCache.keys())
      },
      contactCache: {
        size: this.contactCache.size,
        entries: Array.from(this.contactCache.keys())
      },
      cacheTimeout: this.cacheTimeout,
      lastRequestTime: this.lastRequestTime
    };
  }
}

// Crear instancia única del servicio
const businessDataService = new WhatsAppBusinessDataService();

module.exports = {
  // Métodos principales
  getContactInfo: (phoneNumber) => businessDataService.getContactInfo(phoneNumber),
  getBusinessProfile: (phoneNumber) => businessDataService.getBusinessProfile(phoneNumber),
  getBulkBusinessProfiles: (phoneNumbers, options) => businessDataService.getBulkBusinessProfiles(phoneNumbers, options),
  searchBusinessByCategory: (category) => businessDataService.searchBusinessByCategory(category),
  
  // Utilidades
  clearCache: () => businessDataService.clearCache(),
  getCacheStats: () => businessDataService.getCacheStats(),
  formatPhoneNumber: (phoneNumber) => businessDataService.formatPhoneNumber(phoneNumber),
  
  // Instancia del servicio para casos avanzados
  service: businessDataService
};
