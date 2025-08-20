/**
 * WhatsApp Recent Messages Service
 * 
 * Servicio para obtener mensajes recientes de WhatsApp para el panel de notificaciones
 */

import axios from 'axios';

// Configuración para caché
const CACHE_TIMEOUT = 30 * 1000; // 30 segundos
let messagesCache = null;
let messagesCacheTimestamp = null;

/**
 * Servicio para obtener y manipular mensajes recientes de WhatsApp
 */
const whatsappRecentMessagesService = {
  /**
   * Obtiene mensajes recientes para el panel de notificaciones
   * @param {boolean} [forceRefresh=false] - Si es true, ignora la caché
   * @param {Object} [options={}] - Opciones adicionales
   * @returns {Promise<Array>} Lista de mensajes recientes
   */
  async getRecentMessages(forceRefresh = false, options = {}) {
    const now = Date.now();
    
    // Usar caché si está disponible y es reciente
    if (!forceRefresh && 
        messagesCache && 
        messagesCacheTimestamp && 
        (now - messagesCacheTimestamp < CACHE_TIMEOUT)) {
      console.log('WhatsApp Recent Messages Service: Usando datos en caché');
      return messagesCache;
    }
    
    try {
      // Construir opciones de query
      const queryParams = new URLSearchParams();
      if (options.limit) queryParams.append('limit', options.limit);
      if (options.onlyUnread !== undefined) queryParams.append('onlyUnread', options.onlyUnread);
      if (options.includeMedia !== undefined) queryParams.append('includeMedia', options.includeMedia);
      
      const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
      
      // Obtener mensajes recientes
      const response = await axios.get(`/api/whatsapp/chat/recent${queryString}`);
      
      if (response.data.success && response.data.data.messages) {
        // Guardar en caché
        messagesCache = response.data.data.messages;
        messagesCacheTimestamp = now;
        
        console.log(`WhatsApp Recent Messages Service: ${messagesCache.length} mensajes obtenidos y almacenados en caché`);
        return messagesCache;
      } else {
        throw new Error('Formato de respuesta inválido');
      }
    } catch (error) {
      console.error('WhatsApp Recent Messages Service: Error obteniendo mensajes recientes:', error);
      
      // Si hay error pero tenemos cache, devolver cache expirada como fallback
      if (messagesCache) {
        console.warn('WhatsApp Recent Messages Service: Usando caché expirada como fallback');
        return messagesCache;
      }
      
      throw error;
    }
  },
  
  /**
   * Limpia la caché del servicio
   */
  clearCache() {
    messagesCache = null;
    messagesCacheTimestamp = null;
    console.log('WhatsApp Recent Messages Service: Caché limpiado');
  },
  
  /**
   * Fuerza una actualización de todos los datos
   * @returns {Promise<Array>} Datos actualizados de mensajes recientes
   */
  async refreshMessages(options = {}) {
    this.clearCache();
    return await this.getRecentMessages(true, options);
  }
};

export default whatsappRecentMessagesService;
