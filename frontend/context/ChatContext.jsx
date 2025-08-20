import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';

/**
 * 📱 ChatContext - Contexto de Datos de Chat
 * 
 * Responsabilidades ÚNICAS:
 * 1. Gestionar datos de chats y mensajes
 * 2. Conectar con API backend
 * 3. Manejar estados de carga y error
 * 4. Proporcionar funciones de chat
 * 
 * ✅ COMPATIBLE CON NUEVA ARQUITECTURA:
 * - Zero lógica de navegación aquí
 * - Solo manejo de datos
 * - Compatible con useNavigation()
 * - Preserva toda la lógica original
 */

// ✅ ESTADO INICIAL
const initialState = {
  // Datos
  chats: [],
  messages: [],
  activeChatId: null,
  
  // Estados de carga
  loading: {
    chats: false,
    messages: false,
    sending: false
  },
  
  // Estados de error
  error: {
    chats: null,
    messages: null,
    sending: null
  },
  
  // Metadatos
  lastFetch: {
    chats: null,
    messages: null
  }
};

// ✅ ACCIONES DEL REDUCER
const ACTIONS = {
  // Chats
  SET_LOADING_CHATS: 'SET_LOADING_CHATS',
  SET_CHATS: 'SET_CHATS',
  SET_CHATS_ERROR: 'SET_CHATS_ERROR',
  
  // Mensajes
  SET_LOADING_MESSAGES: 'SET_LOADING_MESSAGES',
  SET_MESSAGES: 'SET_MESSAGES',
  SET_MESSAGES_ERROR: 'SET_MESSAGES_ERROR',
  
  // Chat activo
  SET_ACTIVE_CHAT: 'SET_ACTIVE_CHAT',
  
  // Envío de mensajes
  SET_SENDING: 'SET_SENDING',
  ADD_MESSAGE: 'ADD_MESSAGE',
  SET_SENDING_ERROR: 'SET_SENDING_ERROR',
  
  // Utilidades
  CLEAR_ERRORS: 'CLEAR_ERRORS',
  RESET_STATE: 'RESET_STATE'
};

// ✅ REDUCER PARA GESTIÓN DE ESTADO
const chatReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_LOADING_CHATS:
      return {
        ...state,
        loading: { ...state.loading, chats: action.payload },
        error: { ...state.error, chats: null }
      };

    case ACTIONS.SET_CHATS:
      return {
        ...state,
        chats: action.payload,
        loading: { ...state.loading, chats: false },
        error: { ...state.error, chats: null },
        lastFetch: { ...state.lastFetch, chats: new Date() }
      };

    case ACTIONS.SET_CHATS_ERROR:
      return {
        ...state,
        loading: { ...state.loading, chats: false },
        error: { ...state.error, chats: action.payload }
      };

    case ACTIONS.SET_LOADING_MESSAGES:
      return {
        ...state,
        loading: { ...state.loading, messages: action.payload },
        error: { ...state.error, messages: null }
      };

    case ACTIONS.SET_MESSAGES:
      return {
        ...state,
        messages: action.payload,
        loading: { ...state.loading, messages: false },
        error: { ...state.error, messages: null },
        lastFetch: { ...state.lastFetch, messages: new Date() }
      };

    case ACTIONS.SET_MESSAGES_ERROR:
      return {
        ...state,
        loading: { ...state.loading, messages: false },
        error: { ...state.error, messages: action.payload }
      };

    case ACTIONS.SET_ACTIVE_CHAT:
      return {
        ...state,
        activeChatId: action.payload,
        // Limpiar mensajes si cambia el chat
        messages: action.payload !== state.activeChatId ? [] : state.messages,
        error: { ...state.error, messages: null }
      };

    case ACTIONS.SET_SENDING:
      return {
        ...state,
        loading: { ...state.loading, sending: action.payload },
        error: { ...state.error, sending: null }
      };

    case ACTIONS.ADD_MESSAGE:
      return {
        ...state,
        messages: [...state.messages, action.payload],
        loading: { ...state.loading, sending: false }
      };

    case ACTIONS.SET_SENDING_ERROR:
      return {
        ...state,
        loading: { ...state.loading, sending: false },
        error: { ...state.error, sending: action.payload }
      };

    case ACTIONS.CLEAR_ERRORS:
      return {
        ...state,
        error: {
          chats: null,
          messages: null,
          sending: null
        }
      };

    case ACTIONS.RESET_STATE:
      return initialState;

    default:
      return state;
  }
};

// ✅ CONTEXTO
const ChatContext = createContext(null);

// ✅ PROVIDER PRINCIPAL
export const ChatProvider = ({ children, sessionId }) => {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  // ✅ FUNCIÓN MEJORADA: Obtener chats con información de actividad
  const fetchChatsWithActivity = useCallback(async () => {
    if (!sessionId) {
      console.warn('⚠️ [ChatContext] No sessionId provided');
      return;
    }

    dispatch({ type: ACTIONS.SET_LOADING_CHATS, payload: true });
    
    try {
      console.log('🔍 [ChatContext] Fetching chats with activity for session:', sessionId);
      
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      
      // ✅ Intentar endpoint optimizado primero
      let url = `${API_URL}/api/whatsapp/sessions/${sessionId}/chats/optimized`;
      let urlWithLimit = `${url}?limit=1000`;
      
      console.log("📡 [ChatContext] Intentando endpoint optimizado:", urlWithLimit);

      let response = await fetch(urlWithLimit, {
        credentials: 'include',
      });
      
      // ✅ Si el endpoint optimizado no existe, usar el normal
      if (!response.ok && response.status === 404) {
        console.log("📡 [ChatContext] Endpoint optimizado no disponible, usando endpoint normal");
        url = `${API_URL}/api/whatsapp/sessions/${sessionId}/chats`;
        urlWithLimit = `${url}?limit=1000`;
        
        response = await fetch(urlWithLimit, {
          credentials: 'include',
        });
      }
      
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      
      const result = await response.json();
      console.log("📡 [ChatContext] Respuesta del servidor:", result);

      // ✅ Normalizar el array de chats
      const rawChats = result?.data || result || [];
      
      // ✅ Enriquecer chats con información de actividad si no viene del backend
      const enrichedChats = rawChats.map(chat => {
        // Si ya tiene información de actividad del backend, usarla
        if (chat.activityStatus) {
          return chat;
        }
        
        // Si no, calcular localmente
        const now = Date.now();
        const lastActivity = chat.lastMessage?.timestamp || 0;
        const timeDiff = now - lastActivity;
        
        let activityStatus = 'offline';
        if (chat.isGroup) {
          activityStatus = 'group';
        } else if (timeDiff < 5 * 60 * 1000) {
          activityStatus = 'recently_active';
        } else if (timeDiff < 30 * 60 * 1000) {
          activityStatus = 'active';
        } else if (timeDiff < 2 * 60 * 60 * 1000) {
          activityStatus = 'inactive';
        }
        
        return {
          ...chat,
          activityStatus,
          lastActivity: lastActivity,
          isRecentlyActive: activityStatus === 'recently_active',
          statusIndicator: activityStatus
        };
      });
      
      dispatch({ type: ACTIONS.SET_CHATS, payload: enrichedChats });
      
    } catch (error) {
      console.error('🚨 [ChatContext] Error fetching chats with activity:', error);
      dispatch({ 
        type: ACTIONS.SET_CHATS_ERROR, 
        payload: error.message || 'Error al cargar los chats'
      });
    }
  }, [sessionId]);

  // ✅ FUNCIÓN: Obtener lista de chats (usa la versión con actividad)
  const fetchChats = useCallback(async () => {
    return fetchChatsWithActivity();
  }, [fetchChatsWithActivity]);

  // ✅ FUNCIÓN: Obtener mensajes de un chat (CORREGIDA)
  const fetchMessages = useCallback(async (chatId) => {
    if (!sessionId || !chatId) {
      console.warn('⚠️ [ChatContext] Missing sessionId or chatId');
      return;
    }

    dispatch({ type: ACTIONS.SET_LOADING_MESSAGES, payload: true });
    
    try {
      console.log('🔍 [ChatContext] Fetching messages for chat:', chatId);
      
      // ✅ FIX: Usar el mismo patrón que fetchChats con fetch directo
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const url = `${API_URL}/api/whatsapp/sessions/${sessionId}/chats/${chatId}/messages`;
      console.log("📡 [ChatContext] Haciendo petición a:", url);

      const response = await fetch(url, {
        credentials: 'include',
      });
      
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      
      const result = await response.json();
      console.log("📡 [ChatContext] Respuesta completa del backend:", result);
      
      // ✅ Extraer mensajes del formato del backend
      const messages = result?.data || result || [];
      
      console.log('✅ [ChatContext] Messages fetched:', messages?.length || 0);
      dispatch({ type: ACTIONS.SET_MESSAGES, payload: messages });
      
    } catch (error) {
      console.error('🚨 [ChatContext] Error fetching messages:', error);
      dispatch({ 
        type: ACTIONS.SET_MESSAGES_ERROR, 
        payload: error.message || 'Error al cargar los mensajes'
      });
    }
  }, [sessionId]);

  // ✅ FUNCIÓN: Seleccionar chat (compatible con nueva arquitectura)
  const selectChat = useCallback((chatId) => {
    console.log('🔍 [ChatContext] Selecting chat:', chatId);
    
    // Actualizar chat activo
    dispatch({ type: ACTIONS.SET_ACTIVE_CHAT, payload: chatId });
    
    // Cargar mensajes del chat
    if (chatId) {
      fetchMessages(chatId);
    }
  }, [fetchMessages]);

  // ✅ FUNCIÓN: Enviar mensaje (TOTALMENTE CORREGIDA)
  const sendMessage = useCallback(async (messageText) => {
    if (!sessionId || !state.activeChatId || !messageText.trim()) {
      console.warn('⚠️ [ChatContext] Cannot send message: missing data');
      return;
    }

    dispatch({ type: ACTIONS.SET_SENDING, payload: true });
    
    try {
      console.log('🔍 [ChatContext] Sending message:', messageText);
      
      // ✅ FIX: URL y body correctos según backend
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const url = `${API_URL}/api/whatsapp/sessions/${sessionId}/message`;
      console.log("📡 [ChatContext] Enviando mensaje a:", url);

      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          to: state.activeChatId,
          message: messageText.trim()
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log("✅ [ChatContext] Mensaje enviado, respuesta completa:", result);
      
      // ✅ FIX 3: Mapear correctamente la respuesta del backend
      let messageId;
      if (result.success && result.data) {
        messageId = result.data.messageId;
      } else if (result.id) {
        messageId = result.id;
      } else if (result._serialized) {
        messageId = result._serialized;
      } else {
        messageId = `temp_${Date.now()}`;
      }
      
      const newMessage = {
        id: messageId,
        body: messageText.trim(),
        fromMe: true,
        timestamp: Date.now(),
        status: 'sent',
        senderName: 'Tú',
        hasMedia: false
      };
      
      dispatch({ type: ACTIONS.ADD_MESSAGE, payload: newMessage });
      console.log('✅ [ChatContext] Message sent successfully with ID:', messageId);
      
    } catch (error) {
      console.error('🚨 [ChatContext] Error sending message:', error);
      dispatch({ 
        type: ACTIONS.SET_SENDING_ERROR, 
        payload: error.message || 'Error al enviar el mensaje'
      });
    }
  }, [sessionId, state.activeChatId]);

  // ✅ FUNCIÓN: Limpiar errores
  const clearErrors = useCallback(() => {
    dispatch({ type: ACTIONS.CLEAR_ERRORS });
  }, []);

  // ✅ FUNCIÓN: Reset completo
  const resetChat = useCallback(() => {
    dispatch({ type: ACTIONS.RESET_STATE });
  }, []);

  // ✅ EFECTO: Cargar chats iniciales
  useEffect(() => {
    if (sessionId) {
      fetchChats();
    }
  }, [sessionId, fetchChats]);

  // ✅ EFECTO: Debug logging en desarrollo
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔍 [ChatContext] State updated:', {
        chatsCount: state.chats?.length || 0,
        messagesCount: state.messages?.length || 0,
        activeChatId: state.activeChatId,
        loading: state.loading,
        errors: state.error
      });
    }
  }, [state]);

  // ✅ VALOR DEL CONTEXTO
  const contextValue = {
    // Estados
    chats: state.chats,
    messages: state.messages,
    activeChatId: state.activeChatId,
    loading: state.loading,
    error: state.error,
    lastFetch: state.lastFetch,
    
    // Funciones principales
    fetchChats,
    fetchMessages,
    selectChat,
    sendMessage,
    
    // Utilidades
    clearErrors,
    resetChat,
    
    // Computed values
    activeChat: Array.isArray(state.chats) ? state.chats.find(chat => chat.chatId === state.activeChatId) || null : null,
    hasChats: Array.isArray(state.chats) && state.chats.length > 0,
    hasMessages: Array.isArray(state.messages) && state.messages.length > 0,
    isLoading: state.loading.chats || state.loading.messages || state.loading.sending,
    hasErrors: !!(state.error.chats || state.error.messages || state.error.sending)
  };

  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
};

// ✅ HOOK PARA USAR EL CONTEXTO
export const useChat = () => {
  const context = useContext(ChatContext);
  
  if (!context) {
    throw new Error('useChat debe ser usado dentro de ChatProvider');
  }
  
  return context;
};

// ✅ EXPORTACIONES ADICIONALES
export { ACTIONS as ChatActions };
export default ChatProvider;