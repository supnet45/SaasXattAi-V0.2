import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Phone, Video, MoreVertical, Search } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useNavigation } from './ChatNavigationProvider';

/**
 * 🎯 ChatViews - Componentes Especializados de UI
 * 
 * Responsabilidades ÚNICAS:
 * 1. ChatListView: Lista de chats adaptativa por dispositivo
 * 2. ChatDetailView: Vista de mensajes con header responsive
 * 3. Conectar con contextos existentes (ChatContext)
 * 4. UI optimizada por variante (mobile/tablet/desktop)
 * 
 * ✅ ESTRATEGIA:
 * - Componentes especializados por contexto de uso
 * - Zero lógica de navegación (delegada a useNavigation)
 * - Reutilización máxima de lógica existente
 * - Performance optimizado por variante
 */

// ✅ UTILIDADES DE FORMATO
const formatTimestamp = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatMessageDate = (timestamp) => {
  const date = new Date(timestamp);
  const now = new Date();
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  const diffDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
  
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  return date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
};

// ✅ NUEVAS UTILIDADES PARA PRESENCIA
const getPresenceColor = (status) => {
  switch (status) {
    case 'recently_active':
    case 'online':
      return 'bg-green-500';
    case 'active':
    case 'recently':
      return 'bg-yellow-500';
    case 'inactive':
    case 'away':
      return 'bg-orange-500';
    case 'offline':
      return 'bg-gray-400';
    default:
      return 'bg-gray-300';
  }
};

const getPresenceText = (chat) => {
  if (chat.isGroup) {
    return `${chat.participantsCount || 0} participantes`;
  }
  if (!chat.lastMessage?.timestamp) return 'Sin actividad';
  const now = Date.now();
  const lastActivity = chat.lastMessage.timestamp;
  const timeDiff = now - lastActivity;
  if (timeDiff < 5 * 60 * 1000) return 'Activo recientemente';
  else if (timeDiff < 30 * 60 * 1000) return 'Activo hace poco';
  else if (timeDiff < 2 * 60 * 60 * 1000) return 'Activo hace 1 hora';
  else if (timeDiff < 24 * 60 * 60 * 1000) return 'Visto hoy';
  else if (timeDiff < 7 * 24 * 60 * 60 * 1000) return 'Visto esta semana';
  else return 'Inactivo';
};

const getActivityStatus = (chat) => {
  if (chat.isGroup) return 'group';
  if (!chat.lastMessage?.timestamp) return 'offline';
  const now = Date.now();
  const lastActivity = chat.lastMessage.timestamp;
  const timeDiff = now - lastActivity;
  if (timeDiff < 5 * 60 * 1000) return 'recently_active';
  if (timeDiff < 30 * 60 * 1000) return 'active';
  if (timeDiff < 2 * 60 * 60 * 1000) return 'inactive';
  return 'offline';
};

// ✅ COMPONENTE PARA AVATAR CON INDICADOR DE PRESENCIA
const Avatar = ({ src, name, size = "w-10 h-10", className = "", showPresence = false, presenceStatus = null }) => {
  const [imageError, setImageError] = useState(false);
  const [loading, setLoading] = useState(true);

  // Generar initials del nombre
  const getInitials = (name) => {
    if (!name) return '?';
    const words = name.split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name[0]?.toUpperCase() || '?';
  };

  const handleImageLoad = () => {
    setLoading(false);
  };

  const handleImageError = () => {
    setImageError(true);
    setLoading(false);
  };

  // Determinar tamaño del indicador de presencia
  const getPresenceSize = () => {
    if (size.includes('w-12') || size.includes('h-12')) return 'w-3 h-3';
    if (size.includes('w-10') || size.includes('h-10')) return 'w-2.5 h-2.5';
    return 'w-2 h-2';
  };

  const getPresencePosition = () => {
    if (size.includes('w-12') || size.includes('h-12')) return '-bottom-0.5 -right-0.5';
    if (size.includes('w-10') || size.includes('h-10')) return '-bottom-0.5 -right-0.5';
    return '-bottom-0 -right-0';
  };

  // Si no hay src o hubo error, mostrar avatar con initials
  if (!src || imageError) {
    return (
      <div className={`relative ${className}`}>
        <div className={`${size} bg-gray-600 rounded-full flex items-center justify-center text-white font-semibold text-sm`}>
          {getInitials(name)}
        </div>
        {/* ✅ INDICADOR DE PRESENCIA */}
        {showPresence && presenceStatus && presenceStatus !== 'group' && (
          <div 
            className={`absolute ${getPresencePosition()} ${getPresenceSize()} ${getPresenceColor(presenceStatus)} rounded-full border-2 border-white`}
            title={`Estado: ${presenceStatus}`}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div className={`${size} rounded-full overflow-hidden bg-gray-200`}>
        {loading && (
          <div className={`${size} bg-gray-300 animate-pulse rounded-full`} />
        )}
        <img
          src={src}
          alt={`Avatar de ${name}`}
          className={`${size} object-cover rounded-full ${loading ? 'hidden' : 'block'}`}
          onLoad={handleImageLoad}
          onError={handleImageError}
          loading="lazy"
        />
      </div>
      {/* ✅ INDICADOR DE PRESENCIA */}
      {showPresence && presenceStatus && presenceStatus !== 'group' && (
        <div 
          className={`absolute ${getPresencePosition()} ${getPresenceSize()} ${getPresenceColor(presenceStatus)} rounded-full border-2 border-white`}
          title={`Estado: ${presenceStatus}`}
        />
      )}
    </div>
  );
};

// ✅ COMPONENTE DE DEBUG TEMPORAL
const DebugPanel = ({ variant, ...debugData }) => {
  if (process.env.NODE_ENV !== 'development') return null;
  
  return (
    <div className="bg-yellow-50 border border-yellow-200 p-2 m-2 rounded text-xs">
      <h4 className="font-bold text-yellow-800 mb-1">🐛 DEBUG ({variant})</h4>
      <div className="space-y-1 text-yellow-700">
        {Object.entries(debugData).map(([key, value]) => (
          <div key={key}>
            <strong>{key}:</strong> {typeof value === 'object' ? JSON.stringify(value).substring(0, 50) + '...' : String(value)}
          </div>
        ))}
      </div>
    </div>
  );
};

// ✅ HEADER MÓVIL PARA CHAT (con avatar)
const MobileChatHeader = ({ chat, onBack, variant }) => {
  if (!chat) return null;

  const headerClasses = variant === 'mobile-full' 
    ? "flex items-center p-4 bg-green-600 text-white border-b"
    : "flex items-center p-3 bg-green-600 text-white border-b";

  return (
    <div className={headerClasses}>
      <button 
        onClick={onBack}
        className="mr-3 p-1 hover:bg-green-700 rounded transition-colors"
        title="Volver a chats"
      >
        <ChevronLeft size={24} />
      </button>
      
      <div className="flex items-center flex-1">
        {/* ✅ AVATAR CON INDICADOR DE PRESENCIA */}
        <Avatar 
          src={chat.profilePic || chat.avatar} 
          name={chat.name}
          size="w-10 h-10"
          className="mr-3"
          showPresence={true}
          presenceStatus={getActivityStatus(chat)}
        />
        
        <div className="flex-1">
          <h3 className="font-semibold text-white truncate">{chat.name}</h3>
          <p className="text-xs text-green-100">
            {getPresenceText(chat)}
          </p>
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        <button className="p-2 hover:bg-green-700 rounded transition-colors">
          <Video size={20} />
        </button>
        <button className="p-2 hover:bg-green-700 rounded transition-colors">
          <Phone size={20} />
        </button>
        <button className="p-2 hover:bg-green-700 rounded transition-colors">
          <MoreVertical size={20} />
        </button>
      </div>
    </div>
  );
};

// ✅ COMPONENTE DE FILTROS DE PRESENCIA CON OVERFLOW MENU - STICKY FIXED
const PresenceFilters = ({ activeFilter, onFilterChange, chatCounts }) => {
  const [showOverflow, setShowOverflow] = useState(false);
  const overflowRef = useRef(null);

  // ✅ FILTROS VISIBLES SIEMPRE (Todos, Activos, No leídos)
  const visibleFilters = [
    { 
      id: 'all', 
      label: 'Todos', 
      count: chatCounts.all, 
      icon: <div className="w-2 h-2 rounded-full bg-gray-500" />
    },
    { 
      id: 'active', 
      label: 'Activos', 
      count: chatCounts.active, 
      icon: <div className="w-2 h-2 rounded-full bg-green-500" />
    },
    { 
      id: 'unread', 
      label: 'No leídos', 
      count: chatCounts.unread, 
      icon: <div className="w-2 h-2 rounded-full bg-red-500" />
    }
  ];

  // ✅ FILTROS OCULTOS EN OVERFLOW (Recientes, Grupos)
  const hiddenFilters = [
    { 
      id: 'recent', 
      label: 'Recientes', 
      count: chatCounts.recent, 
      icon: <div className="w-2 h-2 rounded-full bg-yellow-500" />
    },
    { 
      id: 'groups', 
      label: 'Grupos', 
      count: chatCounts.groups, 
      icon: <div className="w-2 h-2 rounded-full bg-blue-500" />
    }
  ];

  // ✅ CERRAR MENU AL HACER CLICK FUERA
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (overflowRef.current && !overflowRef.current.contains(event.target)) {
        setShowOverflow(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ✅ MANEJAR SELECCIÓN DE FILTRO OCULTO
  const handleHiddenFilterSelect = (filterId) => {
    onFilterChange(filterId);
    setShowOverflow(false);
  };

  // ✅ VERIFICAR SI EL FILTRO ACTIVO ESTÁ OCULTO
  const activeHiddenFilter = hiddenFilters.find(f => f.id === activeFilter);

  return (
    <div className="sticky top-16 px-3 py-2 border-b border-gray-200 bg-gray-50 z-20">
      <div className="flex items-center space-x-2">
        {/* ✅ FILTROS VISIBLES SIEMPRE */}
        <div className="flex space-x-1 flex-1">
          {visibleFilters.map(filter => (
            <button
              key={filter.id}
              onClick={() => onFilterChange(filter.id)}
              className={`
                flex items-center space-x-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium
                transition-all duration-200 flex-shrink-0
                ${activeFilter === filter.id 
                  ? 'bg-blue-500 text-white shadow-sm' 
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                }
              `}
            >
              {/* ✅ ICONO PLANO SIMPLE */}
              {filter.icon}
              
              {/* ✅ TEXTO DEL FILTRO */}
              <span className="truncate">{filter.label}</span>
              
              {/* ✅ CONTADOR SIMPLE */}
              {filter.count > 0 && (
                <span className={`
                  px-1.5 py-0.5 rounded-full text-xs font-bold leading-none
                  ${activeFilter === filter.id 
                    ? 'bg-white/20 text-white' 
                    : 'bg-gray-100 text-gray-600'
                  }
                `}>
                  {filter.count > 99 ? '99+' : filter.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ✅ BOTÓN DE OVERFLOW (...) */}
        <div className="relative" ref={overflowRef}>
          <button
            onClick={() => setShowOverflow(!showOverflow)}
            className={`
              flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold
              transition-all duration-200 flex-shrink-0
              ${showOverflow || activeHiddenFilter
                ? 'bg-blue-500 text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }
            `}
            title="Más filtros"
          >
            {/* ✅ INDICADOR VISUAL SI HAY FILTRO ACTIVO OCULTO */}
            {activeHiddenFilter ? (
              <div className="flex items-center space-x-1">
                {activeHiddenFilter.icon}
              </div>
            ) : (
              <span>⋯</span>
            )}
          </button>

          {/* ✅ MENU DROPDOWN PARA FILTROS OCULTOS */}
          {showOverflow && (
            <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-30 min-w-32">
              {hiddenFilters.map(filter => (
                <button
                  key={filter.id}
                  onClick={() => handleHiddenFilterSelect(filter.id)}
                  className={`
                    w-full flex items-center justify-between px-3 py-2 text-sm
                    hover:bg-gray-100 transition-colors first:rounded-t-lg last:rounded-b-lg
                    ${activeFilter === filter.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}
                  `}
                >
                  <div className="flex items-center space-x-2">
                    {filter.icon}
                    <span>{filter.label}</span>
                  </div>
                  {filter.count > 0 && (
                    <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs font-bold">
                      {filter.count > 99 ? '99+' : filter.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ✅ VERSIÓN ALTERNATIVA: FILTROS EN DROPDOWN PARA ESPACIOS MUY REDUCIDOS
const CompactPresenceFilters = ({ activeFilter, onFilterChange, chatCounts }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const filters = [
    { id: 'all', label: 'Todos', count: chatCounts.all, color: 'bg-gray-500', icon: '💬' },
    { id: 'active', label: 'Activos', count: chatCounts.active, color: 'bg-green-500', icon: '🟢' },
    { id: 'recent', label: 'Recientes', count: chatCounts.recent, color: 'bg-yellow-500', icon: '🟡' },
    { id: 'groups', label: 'Grupos', count: chatCounts.groups, color: 'bg-blue-500', icon: '👥' },
    { id: 'unread', label: 'No leídos', count: chatCounts.unread, color: 'bg-red-500', icon: '🔴' }
  ];

  const activeFilterData = filters.find(f => f.id === activeFilter) || filters[0];

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFilterSelect = (filterId) => {
    onFilterChange(filterId);
    setIsOpen(false);
  };

  return (
    <div className="sticky top-16 px-3 py-2 border-b border-gray-200 bg-gray-50 z-20" ref={dropdownRef}>
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`
            w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium
            transition-all duration-200 
            ${isOpen 
              ? 'bg-blue-500 text-white shadow-sm' 
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }
          `}
        >
          <div className="flex items-center space-x-2">
            <span>{activeFilterData.icon}</span>
            <span>{activeFilterData.label}</span>
            {activeFilterData.count > 0 && (
              <span className={`
                px-2 py-0.5 rounded-full text-xs font-bold
                ${isOpen 
                  ? 'bg-white/20 text-white' 
                  : 'bg-gray-100 text-gray-600'
                }
              `}>
                {activeFilterData.count}
              </span>
            )}
          </div>
          <svg 
            className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-30">
            {filters.map(filter => (
              <button
                key={filter.id}
                onClick={() => handleFilterSelect(filter.id)}
                className={`
                  w-full flex items-center justify-between px-3 py-2 text-sm
                  hover:bg-gray-100 transition-colors first:rounded-t-lg last:rounded-b-lg
                  ${activeFilter === filter.id ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}
                `}
              >
                <div className="flex items-center space-x-2">
                  <span>{filter.icon}</span>
                  <span>{filter.label}</span>
                </div>
                {filter.count > 0 && (
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs font-bold">
                    {filter.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ✅ CHAT LIST VIEW - Componente Especializado
export const ChatListView = ({ variant = 'mobile-full' }) => {
  const { chats, activeChatId, selectChat, loading, fetchChats } = useChat();
  const { navigateToChat, isMobile } = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [presenceFilter, setPresenceFilter] = useState('all');

  // ✅ FILTRADO DE CHATS MEJORADO CON PRESENCIA
  const { filteredChats, chatCounts } = useMemo(() => {
    let baseChats = chats || [];
    // Filtrar por búsqueda
    if (searchQuery.trim()) {
      baseChats = baseChats.filter(chat =>
        chat.name && chat.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    // Calcular conteos para filtros
    const counts = {
      all: baseChats.length,
      active: baseChats.filter(chat => {
        const status = getActivityStatus(chat);
        return status === 'recently_active' || status === 'active';
      }).length,
      recent: baseChats.filter(chat => {
        const status = getActivityStatus(chat);
        return status === 'recently_active';
      }).length,
      groups: baseChats.filter(chat => chat.isGroup).length,
      unread: baseChats.filter(chat => chat.unreadCount > 0).length
    };
    // Filtrar por presencia
    let filtered = baseChats;
    switch (presenceFilter) {
      case 'active':
        filtered = baseChats.filter(chat => {
          const status = getActivityStatus(chat);
          return status === 'recently_active' || status === 'active';
        });
        break;
      case 'recent':
        filtered = baseChats.filter(chat => {
          const status = getActivityStatus(chat);
          return status === 'recently_active';
        });
        break;
      case 'groups':
        filtered = baseChats.filter(chat => chat.isGroup);
        break;
      case 'unread':
        filtered = baseChats.filter(chat => chat.unreadCount > 0);
        break;
      default:
        filtered = baseChats;
    }
    return { filteredChats: filtered, chatCounts: counts };
  }, [chats, searchQuery, presenceFilter]);

  // ✅ HANDLE CHAT SELECT
  const handleChatClick = (chatId) => {
    console.log('🔍 [ChatListView] Seleccionando chat:', chatId, 'variant:', variant);
    selectChat(chatId);
    if (isMobile) {
      navigateToChat();
    }
  };

  // ✅ CLASES CSS SEGÚN VARIANTE
  const getContainerClasses = () => {
    const baseClasses = "bg-gray-50 flex flex-col h-full";
    switch (variant) {
      case 'mobile-full':
        return `w-full ${baseClasses}`;
      case 'tablet-full':
        return `w-full ${baseClasses}`;
      case 'tablet-sidebar':
        return `w-full ${baseClasses} border-r border-gray-200`;
      case 'desktop-sidebar':
        return `w-full ${baseClasses} border-r border-gray-200`;
      default:
        return `w-full ${baseClasses}`;
    }
  };

  // ✅ LOADING STATE
  if (loading.chats) {
    return (
      <div className={getContainerClasses()}>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500">Cargando chats...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={getContainerClasses()}>
      {/* ✅ HEADER CON BÚSQUEDA - STICKY FIXED */}
      <div className="sticky top-0 p-4 border-b bg-gray-50 z-20">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-gray-800">Chats</h2>
          <button
            onClick={fetchChats}
            disabled={loading.chats}
            className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 disabled:opacity-50 transition-colors"
            title="Actualizar chats"
          >
            {loading.chats ? "Actualizando..." : "↻"}
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar o empezar un chat nuevo"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* ✅ FILTROS DE PRESENCIA - STICKY FIXED CON TOP CORRECTO */}
      <PresenceFilters 
        activeFilter={presenceFilter}
        onFilterChange={setPresenceFilter}
        chatCounts={chatCounts}
      />

      {/* ✅ DEBUG PANEL */}
      <DebugPanel 
        variant={variant}
        totalChats={chats?.length || 0}
        filteredChats={filteredChats?.length || 0}
        activeChatId={activeChatId}
        loading={loading.chats}
      />

      {/* ✅ LISTA DE CHATS CON AVATARES E INDICADORES - SCROLLEABLE */}
      <div className="overflow-y-auto flex-1">
        {filteredChats.length > 0 ? filteredChats.map(chat => (
          <div
            key={chat.chatId}
            onClick={() => handleChatClick(chat.chatId)}
            className={`p-4 cursor-pointer hover:bg-gray-100 border-b border-gray-100 transition-colors ${activeChatId === chat.chatId ? 'bg-blue-100' : ''}`}
          >
            <div className="flex items-center space-x-3">
              {/* ✅ AVATAR DEL CHAT CON PRESENCIA */}
              <Avatar 
                src={chat.profilePic || chat.avatar} 
                name={chat.name}
                size="w-12 h-12"
                showPresence={true}
                presenceStatus={getActivityStatus(chat)}
              />
              {/* ✅ INFORMACIÓN DEL CHAT */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-gray-900 truncate">{chat.name}</span>
                  <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                    {formatTimestamp(chat.lastMessage?.timestamp)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-600 truncate">
                    {chat.lastMessage?.body || 'Sin mensajes aún.'}
                  </p>
                  {/* ✅ BADGE DE MENSAJES NO LEÍDOS */}
                  {chat.unreadCount > 0 && (
                    <span className="bg-green-500 text-white text-xs rounded-full px-2 py-1 ml-2 flex-shrink-0">
                      {chat.unreadCount}
                    </span>
                  )}
                </div>
                {/* ✅ TEXTO DE PRESENCIA */}
                <div className="text-xs text-gray-400 mt-1">
                  {getPresenceText(chat)}
                </div>
              </div>
            </div>
          </div>
        )) : (
          <div className="p-4 text-center text-gray-500">
            <p className="mb-3">No se encontraron conversaciones.</p>
            <button
              onClick={fetchChats}
              disabled={loading.chats}
              className="px-4 py-2 bg-green-500 text-white text-sm rounded hover:bg-green-600 disabled:opacity-50 transition-colors"
            >
              {loading.chats ? "Cargando..." : "Cargar chats"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ✅ CHAT DETAIL VIEW - Componente Especializado
export const ChatDetailView = ({ variant = 'mobile-full' }) => {
  const { messages, loading, activeChatId, chats, error, sendMessage } = useChat();
  const { goBack, isMobile, isTransitioning } = useNavigation();
  const messagesEndRef = useRef(null);
  const [messageText, setMessageText] = useState('');

  // ✅ Scroll automático
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "auto" });
    }
  }, [activeChatId]);

  useEffect(() => {
    if (!messagesEndRef.current) return;
    const container = messagesEndRef.current.parentElement;
    const isNearBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
    if (isNearBottom) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const activeChat = Array.isArray(chats) ? chats.find(c => c.chatId === activeChatId) : null;
  const shouldShowMobileHeader = isMobile && variant.includes('mobile');

  // ✅ AGRUPACIÓN DE MENSAJES
  const groupedMessages = useMemo(() => {
    if (!messages || !Array.isArray(messages)) {
      return {};
    }
    return messages.reduce((groups, msg) => {
      const dateKey = formatMessageDate(msg.timestamp);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(msg);
      return groups;
    }, {});
  }, [messages]);

  // ✅ HANDLE ENVÍO DE MENSAJE
  const handleSendMessage = () => {
    if (messageText.trim() && activeChatId) {
      console.log('🔍 [ChatDetailView] Enviando mensaje:', messageText);
      sendMessage(messageText);
      setMessageText('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  // ✅ CLASES CSS SEGÚN VARIANTE
  const getContainerClasses = () => {
    const baseClasses = "flex flex-col bg-gray-100";
    
    switch (variant) {
      case 'mobile-full':
        return `w-full h-full ${baseClasses}`;
      case 'tablet-main':
        return `flex-1 h-full ${baseClasses}`;
      case 'desktop-main':
        return `flex-1 h-full ${baseClasses}`;
      default:
        return `flex-1 h-full ${baseClasses}`;
    }
  };

  // ✅ LOADING STATE
  if (isTransitioning || loading.messages) {
    return (
      <div className="flex flex-col h-full">
        {shouldShowMobileHeader && activeChat && (
          <MobileChatHeader chat={activeChat} onBack={goBack} variant={variant} />
        )}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            <p className="text-gray-500 mt-3">Cargando mensajes...</p>
          </div>
        </div>
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Cargando..."
              disabled={true}
              className="flex-1 p-3 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100"
            />
            <button
              disabled={true}
              className="px-5 py-3 bg-gray-400 text-white rounded-full cursor-not-allowed flex-shrink-0"
            >
              Enviar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ✅ SIN CHAT ACTIVO
  if (!activeChatId) {
    return (
      <div className={getContainerClasses()}>
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
          <svg className="w-24 h-24 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <h3 className="text-xl font-semibold text-gray-700">Bienvenido al Chat</h3>
          <p className="text-gray-500 mt-2">Selecciona una conversación para comenzar.</p>
        </div>
      </div>
    );
  }

  // ✅ ERROR STATE
  if (error.messages) {
    return (
      <div className={getContainerClasses()}>
        {shouldShowMobileHeader && activeChat && (
          <MobileChatHeader chat={activeChat} onBack={goBack} variant={variant} />
        )}
        
        {!shouldShowMobileHeader && (
          <div className="p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
            <h3 className="font-bold text-lg">{activeChat?.name}</h3>
          </div>
        )}
        
        <DebugPanel 
          variant={variant}
          activeChatId={activeChatId}
          error={error.messages}
          messagesLength={messages?.length || 0}
        />
        
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md text-center">
            <div className="text-red-600 mb-2">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-red-800 mb-2">Error al cargar mensajes</h3>
            <p className="text-red-700 text-sm mb-4">{error.messages}</p>
          </div>
        </div>
      </div>
    );
  }

  // ✅ VISTA PRINCIPAL DE MENSAJES
  return (
    <div className={getContainerClasses()}>
      {/* ✅ HEADER MÓVIL O DESKTOP */}
      {shouldShowMobileHeader && activeChat && (
        <MobileChatHeader chat={activeChat} onBack={goBack} variant={variant} />
      )}
      
      {!shouldShowMobileHeader && activeChat && (
        <div className="p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Avatar 
              src={activeChat?.profilePic || activeChat?.avatar}
              name={activeChat?.name}
              size="w-8 h-8"
              showPresence={true}
              presenceStatus={getActivityStatus(activeChat)}
            />
            <div>
              <h3 className="font-bold text-lg">{activeChat?.name}</h3>
              <div className="text-xs text-gray-400">
                {getPresenceText(activeChat)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ DEBUG PANEL */}
      <DebugPanel 
        variant={variant}
        activeChatId={activeChatId}
        messagesLength={messages?.length || 0}
        groupedMessagesCount={Object.keys(groupedMessages).length}
      />
      
      {/* ✅ ÁREA DE MENSAJES */}
      <div className="flex-1 p-6 overflow-y-auto">
        {(!messages || messages.length === 0) ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-gray-400 mb-2">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                </svg>
              </div>
              <p className="text-gray-500">No hay mensajes en esta conversación</p>
              <p className="text-xs text-gray-400 mt-1">O hubo un error al cargarlos</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {Object.entries(groupedMessages).map(([date, msgs]) => (
              <React.Fragment key={date}>
                <div className="flex justify-center my-4">
                  <span className="px-3 py-1 bg-white text-xs text-gray-600 rounded-lg shadow-sm">{date}</span>
                </div>
                {msgs.map(msg => (
                  <div key={msg.id} className={`flex items-end gap-2 ${msg.fromMe ? 'justify-end' : 'justify-start'}`}>
                    {/* ✅ AVATAR PARA MENSAJES DE OTROS (solo en grupos) */}
                    {!msg.fromMe && activeChat?.isGroup && (
                      <Avatar 
                        src={msg.senderProfilePic} 
                        name={msg.senderName}
                        size="w-8 h-8"
                        className="mb-2"
                        showPresence={true}
                        presenceStatus="group"
                      />
                    )}
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl shadow-sm ${msg.fromMe ? 'bg-blue-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none'}`}>
                      {!msg.fromMe && activeChat?.isGroup && (
                        <p className="text-xs font-bold mb-1 text-blue-600">{msg.senderName}</p>
                      )}
                      <p>{msg.body}</p>
                      <div className="flex items-center justify-end gap-1 mt-1">
                        <p className="text-xs opacity-75">{formatTimestamp(msg.timestamp)}</p>
                        {/* ✅ INDICADORES DE ESTADO PARA MENSAJES ENVIADOS */}
                        {msg.fromMe && (
                          <span className="text-xs opacity-75">
                            {msg.status === 'sent' && '✓'}
                            {msg.status === 'delivered' && '✓✓'}
                            {msg.status === 'read' && <span className="text-blue-300">✓✓</span>}
                            {msg.status === 'pending' && '⏳'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </React.Fragment>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
      
      {/* ✅ INPUT DE MENSAJE */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex gap-2">
          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Escribe un mensaje..."
            className="flex-1 p-3 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={!activeChatId}
          />
          <button
            onClick={handleSendMessage}
            className="px-5 py-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed flex-shrink-0"
            disabled={!activeChatId || !messageText.trim()}
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
};

// ✅ CHAT SPLIT VIEW
export const ChatSplitView = ({ variant = 'desktop' }) => {
  return (
    <div className="flex h-full">
      <ChatListView variant={`${variant}-sidebar`} />
      <ChatDetailView variant={`${variant}-main`} />
    </div>
  );
};

// ✅ EXPORTACIONES PRINCIPALES
export default {
  ChatListView,
  ChatDetailView,
  ChatSplitView
};