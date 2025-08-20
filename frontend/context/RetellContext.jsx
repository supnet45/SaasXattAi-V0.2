import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';

// Crear contexto
const RetellContext = createContext();

// Hook para usar el contexto
export const useRetell = () => {
  const context = useContext(RetellContext);
  if (!context) {
    throw new Error('useRetell debe usarse dentro de un RetellProvider');
  }
  return context;
};

// Estados iniciales
const initialState = {
  agentData: null,
  agentsList: [],
  calls: [],
  phoneNumbers: [],
  chat: [],
  concurrency: null, // Añadido concurrency al estado inicial
  loading: {
    agentData: false,
    agentsList: false,
    calls: false,
    phoneNumbers: false,
    health: false,
    chat: false,
    concurrency: false, // Añadido loading.concurrency
  },
  error: {
    agentData: null,
    agentsList: null,
    calls: null,
    phoneNumbers: null,
    health: null,
    chat: null,
    concurrency: null, // Añadido error.concurrency
  },
  lastFetch: {
    agentData: null,
    agentsList: null,
    calls: null,
    phoneNumbers: null
  },
  serviceHealth: null,
  isConfigured: false,
  hasApiKey: false
};

// Acciones del reducer
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_AGENT_DATA: 'SET_AGENT_DATA',
  SET_AGENT_DATA_ERROR: 'SET_AGENT_DATA_ERROR',
  SET_AGENTS_LIST: 'SET_AGENTS_LIST',
  SET_AGENTS_LIST_ERROR: 'SET_AGENTS_LIST_ERROR',
  SET_CALLS: 'SET_CALLS',
  SET_CALLS_ERROR: 'SET_CALLS_ERROR',
  SET_PHONE_NUMBERS: 'SET_PHONE_NUMBERS',
  SET_PHONE_NUMBERS_ERROR: 'SET_PHONE_NUMBERS_ERROR',
  SET_SERVICE_HEALTH: 'SET_SERVICE_HEALTH',
  SET_SERVICE_HEALTH_ERROR: 'SET_SERVICE_HEALTH_ERROR',
  SET_CHAT: 'SET_CHAT',
  SET_CHAT_ERROR: 'SET_CHAT_ERROR',
  SET_CONCURRENCY: 'SET_CONCURRENCY', // Añadido
  SET_CONCURRENCY_ERROR: 'SET_CONCURRENCY_ERROR', // Añadido
  CLEAR_ERRORS: 'CLEAR_ERRORS',
  RESET_STATE: 'RESET_STATE'
};

// Reducer para gestión de estado
const retellReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: { ...state.loading, [action.key]: action.payload }
      };
    case ACTIONS.SET_AGENT_DATA:
      return {
        ...state,
        agentData: action.payload,
        loading: { ...state.loading, agentData: false },
        error: { ...state.error, agentData: null },
        lastFetch: { ...state.lastFetch, agentData: new Date() }
      };
    case ACTIONS.SET_AGENT_DATA_ERROR:
      return {
        ...state,
        loading: { ...state.loading, agentData: false },
        error: { ...state.error, agentData: action.payload }
      };
    case ACTIONS.SET_AGENTS_LIST:
      return {
        ...state,
        agentsList: action.payload,
        loading: { ...state.loading, agentsList: false },
        error: { ...state.error, agentsList: null },
        lastFetch: { ...state.lastFetch, agentsList: new Date() }
      };
    case ACTIONS.SET_AGENTS_LIST_ERROR:
      return {
        ...state,
        loading: { ...state.loading, agentsList: false },
        error: { ...state.error, agentsList: action.payload }
      };
    case ACTIONS.SET_CALLS:
      return {
        ...state,
        calls: action.payload,
        loading: { ...state.loading, calls: false },
        error: { ...state.error, calls: null },
        lastFetch: { ...state.lastFetch, calls: new Date() }
      };
    case ACTIONS.SET_CALLS_ERROR:
      return {
        ...state,
        loading: { ...state.loading, calls: false },
        error: { ...state.error, calls: action.payload }
      };
    case ACTIONS.SET_PHONE_NUMBERS:
      return {
        ...state,
        phoneNumbers: action.payload,
        loading: { ...state.loading, phoneNumbers: false },
        error: { ...state.error, phoneNumbers: null },
        lastFetch: { ...state.lastFetch, phoneNumbers: new Date() }
      };
    case ACTIONS.SET_PHONE_NUMBERS_ERROR:
      return {
        ...state,
        loading: { ...state.loading, phoneNumbers: false },
        error: { ...state.error, phoneNumbers: action.payload }
      };
    case ACTIONS.SET_SERVICE_HEALTH:
      return {
        ...state,
        serviceHealth: action.payload,
        isConfigured: action.payload?.hasApiKey || false,
        hasApiKey: action.payload?.hasApiKey || false,
        loading: { ...state.loading, health: false },
        error: { ...state.error, health: null }
      };
    case ACTIONS.SET_SERVICE_HEALTH_ERROR:
      return {
        ...state,
        loading: { ...state.loading, health: false },
        error: { ...state.error, health: action.payload }
      };
    case ACTIONS.SET_CHAT:
      return {
        ...state,
        chat: action.payload,
        loading: { ...state.loading, chat: false },
        error: { ...state.error, chat: null }
      };
    case ACTIONS.SET_CHAT_ERROR:
      return {
        ...state,
        loading: { ...state.loading, chat: false },
        error: { ...state.error, chat: action.payload }
      };
    case ACTIONS.SET_CONCURRENCY:
      return {
        ...state,
        concurrency: action.payload,
        loading: { ...state.loading, concurrency: false },
        error: { ...state.error, concurrency: null }
      };
    case ACTIONS.SET_CONCURRENCY_ERROR:
      return {
        ...state,
        loading: { ...state.loading, concurrency: false },
        error: { ...state.error, concurrency: action.payload }
      };
    case ACTIONS.CLEAR_ERRORS:
      return {
        ...state,
        error: {
          agentData: null,
          agentsList: null,
          calls: null,
          phoneNumbers: null,
          health: null
        }
      };
    case ACTIONS.RESET_STATE:
      return initialState;
    default:
      return state;
  }
};

// Provider component
export const RetellProvider = ({ children }) => {
  const [state, dispatch] = useReducer(retellReducer, initialState);
  const { isAuthenticated, token } = useAuth();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // Función helper para hacer requests
  const makeRequest = useCallback(async (endpoint, options = {}) => {
    if (!isAuthenticated) {
      throw new Error('Usuario no autenticado');
    }
    // ✅ Usar cookies como fallback si no hay token
    const authToken = token || null; // El backend maneja cookies automáticamente
    const response = await fetch(`${apiUrl}/api/retell${endpoint}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`,
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }, [apiUrl, token, isAuthenticated]);

  // Función para obtener salud del servicio
  const fetchServiceHealth = useCallback(async (retries = 3, backoff = 1000) => {
    dispatch({ type: ACTIONS.SET_LOADING, key: 'health', payload: true });
    try {
      const result = await makeRequest('/health');
      dispatch({ type: ACTIONS.SET_SERVICE_HEALTH, payload: result.data });
      return result.data;
    } catch (error) {
      if (error.message.includes('503') && retries > 0) {
        await new Promise(resolve => setTimeout(resolve, backoff));
        return fetchServiceHealth(retries - 1, backoff * 2);
      }
      console.error('[RetellContext] Error fetching service health:', error);
      dispatch({ type: ACTIONS.SET_SERVICE_HEALTH_ERROR, payload: error.message });
      throw error;
    }
  }, [makeRequest]);

  // Función para obtener datos de un agente específico
  const fetchAgentData = useCallback(async (agentId) => {
    if (!agentId) {
      throw new Error('AgentId es requerido');
    }
    dispatch({ type: ACTIONS.SET_LOADING, key: 'agentData', payload: true });
    try {
      const result = await makeRequest(`/agent/${agentId}`);
      if (result.success) {
        // ✅ Transformar datos crudos a formato esperado por el componente
        const transformedData = {
          basic: {
            name: result.data.agent_name || 'Agente sin nombre',
            isPublished: result.data.is_published || false,
            version: result.data.version || 0
          },
          voice: {
            id: result.data.voice_id,
            model: result.data.voice_id?.split('-')[1] || 'No especificado',
            speed: 1.0
          },
          audio: {
            language: result.data.language,
            ambientSound: 'office',
            volume: 1.0,
            interruptionSensitivity: 1
          },
          conversation: {
            enableBackchannel: true,
            boostedKeywords: []
          },
          callSettings: {
            maxDuration: null
          }
        };

        dispatch({ type: ACTIONS.SET_AGENT_DATA, payload: transformedData });
        return transformedData;
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
    } catch (error) {
      console.error('[RetellContext] Error fetching agent data:', error);
      dispatch({ type: ACTIONS.SET_AGENT_DATA_ERROR, payload: error.message });
      throw error;
    }
  }, [makeRequest]);

  // Función para obtener lista de agentes
  const fetchAgentsList = useCallback(async (limit = 50, retries = 3, backoff = 1000) => {
    dispatch({ type: ACTIONS.SET_LOADING, key: 'agentsList', payload: true });
    try {
      const result = await makeRequest(`/agents?limit=${limit}`);
      if (result.success) {
        dispatch({ type: ACTIONS.SET_AGENTS_LIST, payload: result.data || [] });
        return result.data || [];
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
    } catch (error) {
      if (error.message.includes('429') && retries > 0) {
        await new Promise(resolve => setTimeout(resolve, backoff));
        return fetchAgentsList(limit, retries - 1, backoff * 2);
      }
      console.error('[RetellContext] Error fetching agents list:', error);
      dispatch({ type: ACTIONS.SET_AGENTS_LIST_ERROR, payload: error.message });
      throw error;
    }
  }, [makeRequest]);

  // Función para obtener llamadas
  const fetchCalls = useCallback(async (limit = 50) => {
    dispatch({ type: ACTIONS.SET_LOADING, key: 'calls', payload: true });
    try {
      const result = await makeRequest(`/calls?limit=${limit}`);
      if (result.success) {
        dispatch({ type: ACTIONS.SET_CALLS, payload: result.data || [] });
        return result.data || [];
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
    } catch (error) {
      console.error('[RetellContext] Error fetching calls:', error);
      if (error.message.includes('TOKEN_REQUIRED')) {
        dispatch({ type: ACTIONS.SET_CALLS_ERROR, payload: 'Autenticación requerida. Por favor, inicia sesión nuevamente.' });
      } else {
        dispatch({ type: ACTIONS.SET_CALLS_ERROR, payload: error.message });
      }
      return [];
    }
  }, [makeRequest]);

  // Función para obtener números telefónicos
  const fetchPhoneNumbers = useCallback(async () => {
    dispatch({ type: ACTIONS.SET_LOADING, key: 'phoneNumbers', payload: true });
    try {
      const result = await makeRequest('/phone-numbers');
      if (result.success) {
        dispatch({ type: ACTIONS.SET_PHONE_NUMBERS, payload: result.data || [] });
        return result.data || [];
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
    } catch (error) {
      console.error('[RetellContext] Error fetching phone numbers:', error);
      dispatch({ type: ACTIONS.SET_PHONE_NUMBERS_ERROR, payload: error.message });
      throw error;
    }
  }, [makeRequest]);

  // ✅ Función para obtener conversaciones de chat
  const fetchChat = useCallback(async (limit = 50) => {
    dispatch({ type: ACTIONS.SET_LOADING, key: 'chat', payload: true });
    
    try {
      const result = await makeRequest(`/chat?limit=${limit}`);
      
      if (result.success) {
        dispatch({ type: ACTIONS.SET_CHAT, payload: result.data || [] });
        return result.data || [];
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
    } catch (error) {
      console.error('[RetellContext] Error fetching chat:', error);
      dispatch({ type: ACTIONS.SET_CHAT_ERROR, payload: error.message });
      throw error;
    }
  }, [makeRequest]);

  // ✅ Función para obtener información de concurrencia
  const fetchConcurrency = useCallback(async () => {
    dispatch({ type: ACTIONS.SET_LOADING, key: 'concurrency', payload: true });
    
    try {
      const result = await makeRequest('/concurrency');
      
      if (result.success) {
        dispatch({ type: ACTIONS.SET_CONCURRENCY, payload: result.data });
        return result.data;
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
    } catch (error) {
      console.error('[RetellContext] Error fetching concurrency:', error);
      dispatch({ type: ACTIONS.SET_CONCURRENCY_ERROR, payload: error.message });
      throw error;
    }
  }, [makeRequest]);

  // Función para crear un nuevo agente
  const createAgent = useCallback(async (agentData) => {
    try {
      const result = await makeRequest('/agents', {
        method: 'POST',
        body: JSON.stringify(agentData)
      });
      if (result.success) {
        await fetchAgentsList();
        return result.data;
      } else {
        throw new Error(result.error || 'Error creando agente');
      }
    } catch (error) {
      console.error('[RetellContext] Error creating agent:', error);
      throw error;
    }
  }, [makeRequest, fetchAgentsList]);

  // Función para eliminar agente
  const deleteAgent = useCallback(async (agentId) => {
    try {
      const result = await makeRequest(`/agents/${agentId}`, {
        method: 'DELETE'
      });
      if (result.success) {
        await fetchAgentsList();
        return result.data;
      } else {
        throw new Error(result.error || 'Error eliminando agente');
      }
    } catch (error) {
      console.error('[RetellContext] Error deleting agent:', error);
      throw error;
    }
  }, [makeRequest, fetchAgentsList]);

  // Función para limpiar errores
  const clearErrors = useCallback(() => {
    dispatch({ type: ACTIONS.CLEAR_ERRORS });
  }, []);

  // Función para refrescar todo
  const refreshAll = useCallback(async () => {
    try {
      await Promise.allSettled([
        fetchServiceHealth(),
        fetchAgentsList(),
        fetchCalls(),
        fetchPhoneNumbers()
      ]);
    } catch (error) {
      console.error('[RetellContext] Error refreshing all data:', error);
    }
  }, [fetchServiceHealth, fetchAgentsList, fetchCalls, fetchPhoneNumbers]);

  // Efecto para cargar datos iniciales
  useEffect(() => {
    if (isAuthenticated && !state.serviceHealth && !state.loading.health) {
      console.log('[RetellContext] Usuario autenticado, cargando datos iniciales...');
      fetchServiceHealth();
    } else if (!isAuthenticated) {
      console.log('[RetellContext] Usuario no autenticado, reseteando estado...');
      dispatch({ type: ACTIONS.RESET_STATE });
    }
  }, [isAuthenticated, state.serviceHealth, state.loading.health]);

  // Estados derivados
  const isHealthy = state.serviceHealth?.hasApiKey && state.serviceHealth?.apiConnectivity;
  const hasData = !!state.agentData;
  const hasAgents = state.agentsList.length > 0;

  // Valor del contexto
  const value = {
    ...state,
    isHealthy,
    hasData,
    hasAgents,
    fetchServiceHealth,
    fetchAgentData,
    fetchAgentsList,
    fetchCalls,
    fetchPhoneNumbers,
    fetchChat,
    createAgent,
    deleteAgent,
    clearErrors,
    refreshAll
  };

  return (
    <RetellContext.Provider value={value}>
      {children}
    </RetellContext.Provider>
  );
};