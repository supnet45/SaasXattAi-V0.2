import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Cache para evitar llamadas duplicadas
let callsCache = {
  data: null,
  timestamp: null,
  isLoading: false
};

// Configuración de cache (5 minutos)
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos en ms

// Queue para evitar llamadas simultáneas
let pendingCallsRequest = null;

// Configurar interceptor para manejo de errores específico para calls
const callsAxios = axios.create({
  baseURL: API_BASE,
  timeout: 10000, // 10 segundos timeout
});

callsAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('Error en callsService:', error);
    
    if (error.response?.status === 429) {
      // Rate limiting - usar cache si está disponible
      throw new Error('Demasiadas solicitudes. Inténtalo de nuevo en unos momentos.');
    } else if (error.response) {
      const message = error.response.data?.message || 'Error del servidor';
      throw new Error(message);
    } else if (error.request) {
      throw new Error('Error de conexión. Verifica tu conexión a internet.');
    } else {
      throw new Error('Error inesperado al procesar la solicitud.');
    }
  }
);

const callsService = {
  /**
   * Obtiene la lista de llamadas con cache y debouncing
   * @param {boolean} forceRefresh - Forzar actualización ignorando cache
   * @returns {Promise<Array>} Lista de llamadas
   */
  async listCalls(forceRefresh = false) {
    try {
      const now = Date.now();
      
      // Verificar cache válido
      if (!forceRefresh && 
          callsCache.data && 
          callsCache.timestamp && 
          (now - callsCache.timestamp) < CACHE_DURATION) {
        console.log('📦 Usando cache de llamadas');
        return callsCache.data;
      }

      // Si ya hay una petición en curso, esperar a que termine
      if (pendingCallsRequest) {
        console.log('⏳ Esperando petición de llamadas en curso...');
        return await pendingCallsRequest;
      }

      // Realizar nueva petición
      console.log('🔄 Obteniendo llamadas desde API...');
      callsCache.isLoading = true;

      pendingCallsRequest = callsAxios.get('/retell/calls')
        .then(response => {
          // Actualizar cache
          callsCache.data = response.data;
          callsCache.timestamp = now;
          callsCache.isLoading = false;
          
          console.log('✅ Llamadas obtenidas y cacheadas:', response.data?.length || 0);
          return response.data;
        })
        .catch(error => {
          callsCache.isLoading = false;
          
          // En caso de error, devolver cache si existe
          if (callsCache.data && !forceRefresh) {
            console.warn('⚠️ Error en API, usando cache:', error.message);
            return callsCache.data;
          }
          
          throw error;
        })
        .finally(() => {
          pendingCallsRequest = null;
        });

      return await pendingCallsRequest;

    } catch (error) {
      console.error('Error al listar llamadas:', error);
      throw error;
    }
  },

  /**
   * Obtiene los detalles de una llamada específica
   * @param {string} callId - ID de la llamada
   * @returns {Promise<Object>} Detalles de la llamada
   */
  async getCall(callId) {
    try {
      if (!callId) {
        throw new Error('ID de llamada requerido');
      }

      const response = await callsAxios.get(`/retell/calls/${callId}`);
      return response.data;
    } catch (error) {
      console.error(`Error al obtener llamada ${callId}:`, error);
      throw error;
    }
  },

  /**
   * Invalida el cache de llamadas
   */
  invalidateCache() {
    console.log('🗑️ Cache de llamadas invalidado');
    callsCache.data = null;
    callsCache.timestamp = null;
    callsCache.isLoading = false;
  },

  /**
   * Obtiene el estado del cache
   */
  getCacheInfo() {
    const now = Date.now();
    const isValid = callsCache.data && 
                   callsCache.timestamp && 
                   (now - callsCache.timestamp) < CACHE_DURATION;
    
    return {
      hasData: !!callsCache.data,
      isValid,
      age: callsCache.timestamp ? now - callsCache.timestamp : null,
      isLoading: callsCache.isLoading
    };
  }
};

export default callsService;
