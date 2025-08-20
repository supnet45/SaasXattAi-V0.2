import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import { useChat } from '../context/ChatContext';

// ✅ TIPOS DE DISPOSITIVO (BREAKPOINTS OPTIMIZADOS PARA FILTROS)
const DEVICE_TYPES = {
  MOBILE: 'mobile',    // < 768px
  TABLET: 'tablet',    // 768px - 1200px (aumentado para dar más espacio)
  DESKTOP: 'desktop'   // > 1200px (laptops y monitores grandes)
};

// ✅ TIPOS DE VISTA
const VIEW_TYPES = {
  CHAT_LIST: 'chat-list',       // Lista de chats
  CHAT_DETAIL: 'chat-detail',   // Vista de mensajes
  CHAT_SPLIT: 'chat-split'      // Vista dividida (desktop)
};

// ✅ ESTADO INICIAL (MODO WHATSAPP WEB)
const initialState = {
  device: DEVICE_TYPES.DESKTOP,
  currentView: VIEW_TYPES.CHAT_SPLIT, // ✅ Por defecto vista dividida
  navigationHistory: [],
  canGoBack: false,
  isTransitioning: false
};

// ✅ ACCIONES DEL REDUCER
const ACTIONS = {
  SET_DEVICE: 'SET_DEVICE',
  NAVIGATE_TO: 'NAVIGATE_TO',
  GO_BACK: 'GO_BACK',
  SET_TRANSITIONING: 'SET_TRANSITIONING'
};

// ✅ REDUCER PARA GESTIÓN DE ESTADO (LAPTOPS = DESKTOP)
const navigationReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.SET_DEVICE:
      const newDevice = action.payload;
      
      // ✅ VISTA DIVIDIDA EN DESKTOP (laptops incluidos)
      let newView = state.currentView;
      if (newDevice === DEVICE_TYPES.DESKTOP) {
        newView = VIEW_TYPES.CHAT_SPLIT; // Laptops y monitores
      } else if (newDevice === DEVICE_TYPES.TABLET) {
        // Solo tablets reales: una vista a la vez
        newView = state.activeChatId ? VIEW_TYPES.CHAT_DETAIL : VIEW_TYPES.CHAT_LIST;
      } else {
        // Mobile: comportamiento estándar
        newView = state.activeChatId ? state.currentView : VIEW_TYPES.CHAT_LIST;
      }

      return {
        ...state,
        device: newDevice,
        currentView: newView
      };

    case ACTIONS.NAVIGATE_TO:
      const { view, addToHistory = true } = action.payload;
      
      const newHistory = addToHistory 
        ? [...state.navigationHistory, state.currentView]
        : state.navigationHistory;
      
      return {
        ...state,
        currentView: view,
        navigationHistory: newHistory,
        canGoBack: newHistory.length > 0
      };

    case ACTIONS.GO_BACK:
      if (state.navigationHistory.length === 0) return state;
      
      const previousView = state.navigationHistory[state.navigationHistory.length - 1];
      const newHistoryBack = state.navigationHistory.slice(0, -1);
      
      return {
        ...state,
        currentView: previousView,
        navigationHistory: newHistoryBack,
        canGoBack: newHistoryBack.length > 0
      };

    case ACTIONS.SET_TRANSITIONING:
      return {
        ...state,
        isTransitioning: action.payload
      };

    default:
      return state;
  }
};

// ✅ CONTEXTO DE NAVEGACIÓN
const ChatNavigationContext = createContext(null);

// ✅ HOOK PARA DETECTAR DISPOSITIVO (BREAKPOINTS ACTUALIZADOS)
const useDeviceDetection = () => {
  const getDeviceType = useCallback((width) => {
    if (width < 768) return DEVICE_TYPES.MOBILE;
    if (width < 1200) return DEVICE_TYPES.TABLET; // ✅ AUMENTADO: mejor para filtros
    return DEVICE_TYPES.DESKTOP; // Pantallas grandes con espacio suficiente
  }, []);

  const getCurrentDevice = useCallback(() => {
    if (typeof window === 'undefined') return DEVICE_TYPES.DESKTOP;
    return getDeviceType(window.innerWidth);
  }, [getDeviceType]);

  return { getCurrentDevice, getDeviceType };
};

// ✅ PROVIDER PRINCIPAL CON BREAKPOINTS ACTUALIZADOS
export const ChatNavigationProvider = ({ children }) => {
  const [state, dispatch] = useReducer(navigationReducer, {
    ...initialState,
    device: typeof window !== 'undefined' ? (() => {
      const width = window.innerWidth;
      if (width < 768) return DEVICE_TYPES.MOBILE;
      if (width < 1200) return DEVICE_TYPES.TABLET; // ✅ ACTUALIZADO
      return DEVICE_TYPES.DESKTOP;
    })() : DEVICE_TYPES.DESKTOP,
    // ✅ VISTA DIVIDIDA EN PANTALLAS GRANDES (>1200px)
    currentView: typeof window !== 'undefined' && window.innerWidth >= 1200
      ? VIEW_TYPES.CHAT_SPLIT 
      : VIEW_TYPES.CHAT_LIST
  });

  const { activeChatId } = useChat();
  const { getCurrentDevice } = useDeviceDetection();

  // ✅ EFECTO: Detectar cambios de tamaño de pantalla
  useEffect(() => {
    const handleResize = () => {
      const newDevice = getCurrentDevice();
      if (newDevice !== state.device) {
        dispatch({
          type: ACTIONS.SET_DEVICE,
          payload: newDevice // Solo el string
        });
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [state.device, getCurrentDevice, activeChatId]);

  // ✅ EFECTO: Reaccionar a cambios de chat activo (LAPTOPS = DESKTOP)
  useEffect(() => {
    const hasActiveChat = !!activeChatId;

    if (state.isTransitioning) return;

    console.log('🔍 [ChatNavigationProvider] Cambio de chat activo:', {
      device: state.device,
      activeChatId,
      currentView: state.currentView
    });

    // ✅ DESKTOP (LAPTOPS INCLUIDOS): Siempre vista dividida
    if (state.device === DEVICE_TYPES.DESKTOP) {
      if (state.currentView !== VIEW_TYPES.CHAT_SPLIT) {
        dispatch({
          type: ACTIONS.NAVIGATE_TO,
          payload: { view: VIEW_TYPES.CHAT_SPLIT, addToHistory: false }
        });
      }
    } 
    // ✅ TABLET/MOBILE: Una vista a la vez
    else {
      if (hasActiveChat && state.currentView === VIEW_TYPES.CHAT_LIST) {
        dispatch({
          type: ACTIONS.NAVIGATE_TO,
          payload: { view: VIEW_TYPES.CHAT_DETAIL }
        });
      } else if (!hasActiveChat && state.currentView === VIEW_TYPES.CHAT_DETAIL) {
        dispatch({
          type: ACTIONS.NAVIGATE_TO,
          payload: { view: VIEW_TYPES.CHAT_LIST, addToHistory: false }
        });
      }
    }
  }, [activeChatId, state.device, state.currentView, state.isTransitioning]);

  // ✅ FUNCIONES DE NAVEGACIÓN
  const navigateTo = useCallback((view, options = {}) => {
    if (state.isTransitioning) return;

    dispatch({ type: ACTIONS.SET_TRANSITIONING, payload: true });

    requestAnimationFrame(() => {
      dispatch({ type: ACTIONS.NAVIGATE_TO, payload: { view, ...options } });

      setTimeout(() => {
        dispatch({ type: ACTIONS.SET_TRANSITIONING, payload: false });
      }, 300);
    });
  }, [state.isTransitioning]);

  const goBack = useCallback(() => {
    if (!state.canGoBack || state.isTransitioning) return;

    dispatch({ type: ACTIONS.SET_TRANSITIONING, payload: true });

    requestAnimationFrame(() => {
      dispatch({ type: ACTIONS.GO_BACK });

      setTimeout(() => {
        dispatch({ type: ACTIONS.SET_TRANSITIONING, payload: false });
      }, 300);
    });
  }, [state.canGoBack, state.isTransitioning]);

  const navigateToChat = useCallback(() => {
    if (state.device === DEVICE_TYPES.MOBILE) {
      navigateTo(VIEW_TYPES.CHAT_DETAIL);
    }
  }, [state.device, navigateTo]);

  const navigateToChatList = useCallback(() => {
    if (state.device === DEVICE_TYPES.MOBILE) {
      navigateTo(VIEW_TYPES.CHAT_LIST);
    }
  }, [state.device, navigateTo]);

  // ✅ UTILIDADES DE ESTADO
  const isMobile = state.device === DEVICE_TYPES.MOBILE;
  const isTablet = state.device === DEVICE_TYPES.TABLET;
  const isDesktop = state.device === DEVICE_TYPES.DESKTOP;
  
  const shouldShowChatList = state.currentView === VIEW_TYPES.CHAT_LIST || 
                             state.currentView === VIEW_TYPES.CHAT_SPLIT;
  
  const shouldShowChatDetail = state.currentView === VIEW_TYPES.CHAT_DETAIL || 
                               state.currentView === VIEW_TYPES.CHAT_SPLIT;

  // ✅ VALOR DEL CONTEXTO
  const contextValue = {
    device: state.device,
    currentView: state.currentView,
    canGoBack: state.canGoBack,
    isTransitioning: state.isTransitioning,
    isMobile,
    isTablet,
    isDesktop,
    shouldShowChatList,
    shouldShowChatDetail,
    navigateTo,
    navigateToChat,
    navigateToChatList,
    goBack,
    VIEW_TYPES,
    DEVICE_TYPES
  };

  return (
    <ChatNavigationContext.Provider value={contextValue}>
      {children}
    </ChatNavigationContext.Provider>
  );
};

// ✅ HOOK PARA USAR NAVEGACIÓN
export const useNavigation = () => {
  const context = useContext(ChatNavigationContext);
  
  if (!context) {
    throw new Error('useNavigation debe ser usado dentro de ChatNavigationProvider');
  }
  
  return context;
};

// ✅ EXPORTACIONES ADICIONALES
export { VIEW_TYPES, DEVICE_TYPES };