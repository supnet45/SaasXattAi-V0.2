import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Configurar axios para WhatsApp
const whatsappAxios = axios.create({
  baseURL: API_BASE,
  timeout: 10000, // 10 segundos timeout
});

// Interceptor para agregar token de autenticación y manejar errores
whatsappAxios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

whatsappAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('Error en whatsappService:', error);
    
    if (error.response?.status === 401) {
      // Error de autenticación
      localStorage.removeItem('token'); // Eliminar token inválido
      throw new Error('Sesión expirada. Por favor, inicia sesión nuevamente.');
    } else if (error.response?.status === 429) {
      // Rate limiting
      throw new Error('Demasiadas solicitudes. Inténtalo de nuevo en unos momentos.');
    } else if (error.response) {
      const message = error.response.data?.message || error.response.data?.error || 'Error del servidor';
      throw new Error(message);
    } else if (error.request) {
      throw new Error('Error de conexión. Verifica tu conexión a internet.');
    } else {
      throw new Error('Error inesperado al procesar la solicitud.');
    }
  }
);

const whatsappService = {
  /**
   * Obtiene el estado de WhatsApp
   * @returns {Promise<Object>} Estado de WhatsApp
   */
  async getStatus() {
    try {
      const response = await whatsappAxios.get('/whatsapp/status');
      return response.data;
    } catch (error) {
      console.error('Error obteniendo estado de WhatsApp:', error);
      throw error;
    }
  },

  /**
   * Obtiene el perfil de WhatsApp
   * @returns {Promise<Object>} Datos del perfil
   */
  async getProfile() {
    try {
      // Usar el endpoint proxy en Next.js
      const response = await whatsappAxios.get('/api/whatsapp/profile');
      console.log('Respuesta completa del perfil de WhatsApp:', JSON.stringify(response.data, null, 2));
      return response.data;
    } catch (error) {
      console.error('Error obteniendo perfil de WhatsApp:', error);
      throw error;
    }
  },

  /**
   * Solicita un nuevo código QR
   * @returns {Promise<Object>} Resultado de la solicitud
   */
  async requestQR() {
    try {
      const response = await whatsappAxios.post('/whatsapp/qr');
      return response.data;
    } catch (error) {
      console.error('Error solicitando código QR:', error);
      throw error;
    }
  },

  /**
   * Envía un mensaje de WhatsApp
   * @param {string} to - Número de destino (con prefijo internacional)
   * @param {string} message - Mensaje a enviar
   * @returns {Promise<Object>} Resultado del envío
   */
  async sendMessage(to, message) {
    try {
      const response = await whatsappAxios.post('/whatsapp/message', { to, message });
      return response.data;
    } catch (error) {
      console.error('Error enviando mensaje de WhatsApp:', error);
      throw error;
    }
  },

  /**
   * Cierra la sesión de WhatsApp
   * @returns {Promise<Object>} Resultado del cierre de sesión
   */
  async logout() {
    try {
      const response = await whatsappAxios.post('/whatsapp/logout');
      return response.data;
    } catch (error) {
      console.error('Error cerrando sesión de WhatsApp:', error);
      throw error;
    }
  }
};

export default whatsappService;
