/**
 * WhatsApp Data Profile Service
 * 
 * Servicio especializado en la obtención y procesamiento de datos del perfil de WhatsApp.
 * Actúa como una capa sobre whatsapp.service.js para proporcionar métodos específicos
 * relacionados con información de perfil, manteniendo whatsapp.service como única fuente de verdad.
 */

import whatsappService from './whatsapp.service';

// Caché para evitar llamadas repetidas al API
let profileCache = null;
let profileCacheTimestamp = null;
const CACHE_TIMEOUT = 60000; // 1 minuto

/**
 * Servicio para obtener y manipular datos del perfil de WhatsApp
 */
const whatsappDataProfileService = {
  /**
   * Obtiene el perfil completo de WhatsApp con sistema de caché para evitar llamadas repetidas
   * @returns {Promise<Object>} Datos del perfil
   */
  async getProfile() {
    const now = Date.now();
    
    // Usar caché si está disponible y es reciente
    if (profileCache && profileCacheTimestamp && (now - profileCacheTimestamp < CACHE_TIMEOUT)) {
      console.log('WhatsApp Data Profile Service: Usando datos en caché');
      return profileCache;
    }
    
    try {
      console.log('WhatsApp Data Profile Service: Solicitando datos de perfil...');
      const response = await whatsappService.getProfile();
      
      if (response.status === 'success' && response.data) {
        // Guardar en caché
        profileCache = response.data;
        profileCacheTimestamp = now;
        
        console.log('WhatsApp Data Profile Service: Datos obtenidos y almacenados en caché');
        return profileCache;
      } else {
        throw new Error('Formato de respuesta inválido');
      }
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error obteniendo perfil:', error);
      throw error;
    }
  },
  
  /**
   * Verifica si la caché está disponible y válida
   * @returns {boolean} True si hay datos en caché válidos
   */
  hasCachedData() {
    const now = Date.now();
    return profileCache && profileCacheTimestamp && (now - profileCacheTimestamp < CACHE_TIMEOUT);
  },
  
  /**
   * Fuerza una actualización de los datos ignorando la caché
   * @returns {Promise<Object>} Datos del perfil actualizados
   */
  async refreshProfile() {
    // Invalidar caché actual
    profileCache = null;
    profileCacheTimestamp = null;
    
    // Obtener datos frescos
    return await this.getProfile();
  },
  
  /**
   * Obtiene solo la URL de la foto de perfil
   * @returns {Promise<string|null>} URL de la foto de perfil o null si no está disponible
   */
  async getProfilePictureUrl() {
    try {
      const profile = await this.getProfile();
      return profile.profilePicUrl || null;
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error obteniendo URL de foto:', error);
      return null;
    }
  },
  
  /**
   * Obtiene la información básica del perfil (nombre, número, plataforma)
   * @returns {Promise<Object>} Información básica del perfil
   */
  async getBasicInfo() {
    try {
      const profile = await this.getProfile();
      return {
        pushname: profile.pushname || 'Usuario',
        phoneNumber: profile.phoneNumber || 'No disponible',
        platform: profile.platform || 'WhatsApp Web'
      };
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error obteniendo info básica:', error);
      throw error;
    }
  },
  
  /**
   * Obtiene las estadísticas del perfil (chats, contactos, etc.)
   * @returns {Promise<Object>} Estadísticas del perfil
   */
  async getStats() {
    try {
      const profile = await this.getProfile();
      return profile.stats || {
        totalChats: 0,
        unreadChats: 0,
        totalContacts: 0,
        groups: 0,
        directChats: 0
      };
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error obteniendo estadísticas:', error);
      throw error;
    }
  },
  
  /**
   * Determina si la cuenta es de tipo negocio
   * @returns {Promise<boolean>} True si es una cuenta de negocio
   */
  async isBusinessAccount() {
    try {
      const profile = await this.getProfile();
      return profile.platform && profile.platform.toLowerCase().includes('business');
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error verificando tipo de cuenta:', error);
      return false;
    }
  },

  /**
   * Extrae información específica de negocios del perfil
   * Nota: Esta función trabaja con los datos disponibles en el perfil actual,
   * ya que no hay un endpoint específico para datos de negocio
   * 
   * @returns {Promise<Object|null>} Información de negocio o null si no está disponible
   */
  async getBusinessInfo() {
    try {
      const profile = await this.getProfile();
      const isBusinessAccount = await this.isBusinessAccount();
      
      if (!isBusinessAccount) {
        return null;
      }
      
      // Extraer datos de negocio del perfil existente
      // En una implementación futura, estos datos podrían venir de un endpoint específico
      return {
        businessName: profile.pushname || 'Negocio',
        businessPhone: profile.phoneNumber || 'No disponible',
        businessStatus: 'Activo', // Simulado
        businessDescription: null, // No disponible en el perfil actual
        businessAddress: null,     // No disponible en el perfil actual
        businessEmail: null,       // No disponible en el perfil actual
        businessWebsite: null,     // No disponible en el perfil actual
        businessHours: null,       // No disponible en el perfil actual
        businessCategory: null     // No disponible en el perfil actual
      };
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error obteniendo info de negocio:', error);
      return null;
    }
  },
  
  /**
   * Obtiene el estado del perfil
   * Nota: Actualmente retorna un valor simulado ya que el perfil actual no incluye el estado
   * 
   * @returns {Promise<string>} Estado del perfil
   */
  async getStatus() {
    try {
      await this.getProfile(); // Asegurar que tenemos datos de perfil
      
      // En una implementación futura, esto vendría del perfil o de un endpoint específico
      return "Disponible"; // Valor simulado
    } catch (error) {
      console.error('WhatsApp Data Profile Service: Error obteniendo estado:', error);
      return "No disponible";
    }
  }
};

export default whatsappDataProfileService;
