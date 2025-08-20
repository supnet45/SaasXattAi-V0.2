/**
 * WhatsApp Business Profile Service
 * 
 * Servicio especializado para consumir los datos del perfil de negocio de WhatsApp
 * utilizando los endpoints del backend de business profile.
 */

import axios from 'axios';

// Configuración para caché
const CACHE_TIMEOUT = 5 * 60 * 1000; // 5 minutos
let businessProfileCache = null;
let businessProfileTimestamp = null;
let businessContactCache = null;
let businessContactTimestamp = null;
let businessHoursCache = null;
let businessHoursTimestamp = null;

// API Base URL
const API_BASE_URL = '/api/whatsapp/business';

/**
 * Servicio para obtener y manipular datos del perfil de negocio de WhatsApp
 */
const whatsappBusinessProfileService = {
  /**
   * Verifica si el perfil de negocio está disponible
   * @returns {Promise<boolean>} True si el perfil de negocio está disponible
   */
  async isBusinessProfileAvailable() {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`);
      return response.data.status === 'success' && 
             response.data.data.status === 'healthy';
    } catch (error) {
      console.error('Error verificando disponibilidad del perfil de negocio:', error);
      return false;
    }
  },

  /**
   * Obtiene el perfil de negocio completo
   * @param {boolean} [forceRefresh=false] - Si es true, ignora la caché
   * @returns {Promise<Object>} Datos del perfil de negocio
   */
  async getBusinessProfile(forceRefresh = false) {
    const now = Date.now();
    
    // Usar caché si está disponible y es reciente
    if (!forceRefresh && 
        businessProfileCache && 
        businessProfileTimestamp && 
        (now - businessProfileTimestamp < CACHE_TIMEOUT)) {
      console.log('WhatsApp Business Profile Service: Usando datos en caché');
      return businessProfileCache;
    }
    
    try {
      // Obtenemos el número de teléfono del backend usando el endpoint de profile normal
      const response = await axios.get('/api/whatsapp/profile');
      if (response.data.status !== 'success' || !response.data.data.phoneNumber) {
        throw new Error('No se pudo obtener el número de teléfono');
      }
      
      const phoneNumber = response.data.data.phoneNumber;
      
      // Ahora obtenemos el perfil de negocio usando el endpoint específico
      const businessResponse = await axios.get(`${API_BASE_URL}/profile/${phoneNumber}`);
      
      if (businessResponse.data.status === 'success' && businessResponse.data.data) {
        // Guardar en caché
        businessProfileCache = businessResponse.data.data;
        businessProfileTimestamp = now;
        
        console.log('WhatsApp Business Profile Service: Datos obtenidos y almacenados en caché');
        return businessProfileCache;
      } else {
        throw new Error('Formato de respuesta inválido');
      }
    } catch (error) {
      console.error('WhatsApp Business Profile Service: Error obteniendo perfil de negocio:', error);
      
      // Si el error es por no ser una cuenta de negocio, manejarlo de forma especial
      if (error.response && error.response.data && 
          error.response.data.code === 'NOT_BUSINESS') {
        return { isBusiness: false, error: 'No es una cuenta de negocio' };
      }
      
      throw error;
    }
  },
  
  /**
   * Obtiene información de contacto del negocio
   * @param {boolean} [forceRefresh=false] - Si es true, ignora la caché
   * @returns {Promise<Object>} Información de contacto
   */
  async getBusinessContactInfo(forceRefresh = false) {
    const now = Date.now();
    
    // Usar caché si está disponible y es reciente
    if (!forceRefresh && 
        businessContactCache && 
        businessContactTimestamp && 
        (now - businessContactTimestamp < CACHE_TIMEOUT)) {
      console.log('WhatsApp Business Profile Service: Usando datos de contacto en caché');
      return businessContactCache;
    }
    
    try {
      // Obtener perfil completo y extraer solo la info de contacto
      const profile = await this.getBusinessProfile(forceRefresh);
      
      if (!profile.business) {
        return null;
      }
      
      const contactInfo = {
        email: profile.business.email || null,
        website: profile.business.website || null,
        address: profile.business.address || null,
        description: profile.business.description || null,
        latitude: profile.business.latitude || null,
        longitude: profile.business.longitude || null,
      };
      
      // Guardar en caché
      businessContactCache = contactInfo;
      businessContactTimestamp = now;
      
      return contactInfo;
    } catch (error) {
      console.error('WhatsApp Business Profile Service: Error obteniendo info de contacto:', error);
      throw error;
    }
  },
  
  /**
   * Obtiene los horarios de negocio
   * @param {boolean} [forceRefresh=false] - Si es true, ignora la caché
   * @returns {Promise<Object>} Horarios de negocio
   */
  async getBusinessHours(forceRefresh = false) {
    const now = Date.now();
    
    // Usar caché si está disponible y es reciente
    if (!forceRefresh && 
        businessHoursCache && 
        businessHoursTimestamp && 
        (now - businessHoursTimestamp < CACHE_TIMEOUT)) {
      console.log('WhatsApp Business Profile Service: Usando horarios en caché');
      return businessHoursCache;
    }
    
    try {
      // Obtener perfil completo y extraer solo los horarios
      const profile = await this.getBusinessProfile(forceRefresh);
      
      if (!profile.business) {
        return null;
      }
      
      const hours = profile.business.businessHours || null;
      
      // Guardar en caché
      businessHoursCache = hours;
      businessHoursTimestamp = now;
      
      return hours;
    } catch (error) {
      console.error('WhatsApp Business Profile Service: Error obteniendo horarios:', error);
      throw error;
    }
  },
  
  /**
   * Verifica si el perfil actual es una cuenta de negocio
   * @returns {Promise<boolean>} True si es una cuenta de negocio
   */
  async isBusinessAccount() {
    try {
      const profile = await this.getBusinessProfile();
      return profile && profile.business !== null && profile.isBusiness !== false;
    } catch (error) {
      console.error('WhatsApp Business Profile Service: Error verificando cuenta de negocio:', error);
      return false;
    }
  },
  
  /**
   * Limpia la caché del servicio
   */
  clearCache() {
    businessProfileCache = null;
    businessProfileTimestamp = null;
    businessContactCache = null;
    businessContactTimestamp = null;
    businessHoursCache = null;
    businessHoursTimestamp = null;
    console.log('WhatsApp Business Profile Service: Caché limpiado');
  },
  
  /**
   * Fuerza una actualización de todos los datos
   * @returns {Promise<Object>} Datos actualizados del perfil de negocio
   */
  async refreshAllData() {
    this.clearCache();
    return await this.getBusinessProfile(true);
  }
};

export default whatsappBusinessProfileService;
