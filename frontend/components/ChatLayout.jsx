import React from 'react';
import { useNavigation, VIEW_TYPES } from './ChatNavigationProvider';
import { ChatListView, ChatDetailView, ChatSplitView } from './ChatViews';

// ✅ RENDERIZADOR DE VISTA MÓVIL
const MobileViewRenderer = ({ currentView, isTransitioning }) => {
  switch (currentView) {
    case VIEW_TYPES.CHAT_LIST:
      return (
        <TransitionWrapper isTransitioning={isTransitioning}>
          <ChatListView variant="mobile-full" />
        </TransitionWrapper>
      );
      
    case VIEW_TYPES.CHAT_DETAIL:
      return (
        <TransitionWrapper isTransitioning={isTransitioning}>
          <ChatDetailView variant="mobile-full" />
        </TransitionWrapper>
      );
      
    default:
      return (
        <TransitionWrapper isTransitioning={isTransitioning}>
          <ChatListView variant="mobile-full" />
        </TransitionWrapper>
      );
  }
};

// ✅ RENDERIZADOR DE VISTA TABLET CON ANCHOS MEJORADOS
const TabletViewRenderer = ({ currentView, isTransitioning }) => {
  switch (currentView) {
    case VIEW_TYPES.CHAT_LIST:
      return (
        <TransitionWrapper isTransitioning={isTransitioning}>
          <ChatListView variant="tablet-full" />
        </TransitionWrapper>
      );
    case VIEW_TYPES.CHAT_SPLIT:
      return (
        <TransitionWrapper isTransitioning={isTransitioning} className="contents">
          <div className="w-80 flex-shrink-0">{/* ✅ AUMENTADO: 320px en tablet */}
            <ChatListView variant="tablet-sidebar" />
          </div>
          <div className="flex-1">
            <ChatDetailView variant="tablet-main" />
          </div>
        </TransitionWrapper>
      );
    default:
      return (
        <TransitionWrapper isTransitioning={isTransitioning}>
          <ChatListView variant="tablet-full" />
        </TransitionWrapper>
      );
  }
};

// ✅ RENDERIZADOR DE VISTA DESKTOP CON ANCHOS MEJORADOS
const DesktopViewRenderer = ({ isTransitioning }) => {
  return (
    <TransitionWrapper isTransitioning={isTransitioning} className="contents">
      <div className="w-96 flex-shrink-0">{/* ✅ AUMENTADO: 384px en desktop */}
        <ChatListView variant="desktop-sidebar" />
      </div>
      <div className="flex-1">
        <ChatDetailView variant="desktop-main" />
      </div>
    </TransitionWrapper>
  );
};

// ✅ COMPONENTE DE TRANSICIÓN CON VARIABLES ACTUALIZADAS
const TransitionWrapper = ({ isTransitioning, children, className = "" }) => {
  const { device } = useNavigation();

  return (
    <div
      className={`
        transition-all duration-300 ease-in-out
        ${isTransitioning ? 'opacity-90 scale-[0.98]' : 'opacity-100 scale-100'}
        ${className}
      `}
      style={{
        // ✅ VARIABLES ACTUALIZADAS
        '--chat-list-width-tablet': '320px',
        '--chat-list-width-desktop': '384px',
        '--transition-duration': '300ms'
      }}
    >
      {children}
    </div>
  );
};

// ✅ CONTENEDOR RESPONSIVE PRINCIPAL CON VARIABLES CSS ACTUALIZADAS
const ResponsiveContainer = ({ currentView, device, children }) => {
  const getContainerClasses = () => {
    const baseClasses = "h-screen bg-white shadow-lg overflow-hidden";
    switch (currentView) {
      case VIEW_TYPES.CHAT_LIST:
        return `${baseClasses} flex flex-col`;
      case VIEW_TYPES.CHAT_DETAIL:
        return `${baseClasses} flex flex-col`;
      case VIEW_TYPES.CHAT_SPLIT:
        return `${baseClasses} flex flex-row`; // ✅ CAMBIO: flex row en lugar de grid
      default:
        return `${baseClasses} flex flex-col`;
    }
  };

  return (
    <div
      className={getContainerClasses()}
      data-view={currentView}
      data-device={device}
      style={{
        // ✅ ANCHOS ACTUALIZADOS PARA MEJOR EXPERIENCIA
        '--chat-list-width-tablet': '320px',
        '--chat-list-width-desktop': '384px',
        '--transition-duration': '300ms'
      }}
    >
      {children}
    </div>
  );
};

// ✅ COMPONENTE PRINCIPAL
export const ChatLayout = () => {
  const {
    currentView,
    device,
    isTransitioning,
    isMobile,
    isTablet,
    isDesktop
  } = useNavigation();

  const renderContent = () => {
    if (isMobile) {
      return (
        <MobileViewRenderer 
          currentView={currentView}
          isTransitioning={isTransitioning}
        />
      );
    }
    
    if (isTablet) {
      return (
        <TabletViewRenderer 
          currentView={currentView}
          isTransitioning={isTransitioning}
        />
      );
    }
    
    if (isDesktop) {
      return (
        <DesktopViewRenderer 
          isTransitioning={isTransitioning}
        />
      );
    }
    
    return (
      <MobileViewRenderer 
        currentView={currentView}
        isTransitioning={isTransitioning}
      />
    );
  };

  if (process.env.NODE_ENV === 'development') {
    console.log('🎨 [ChatLayout] Rendering:', {
      currentView,
      device,
      isTransitioning,
      timestamp: new Date().toISOString()
    });
  }

  return (
    <ResponsiveContainer 
      currentView={currentView}
      device={device}
    >
      {renderContent()}
    </ResponsiveContainer>
  );
};

// ✅ COMPONENTE DE ERROR BOUNDARY
export class ChatLayoutErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🚨 [ChatLayout] Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center max-w-md">
            <div className="text-red-500 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">
              Error en el Layout del Chat
            </h3>
            <p className="text-gray-500 text-sm mb-4">
              Algo salió mal al renderizar la interfaz del chat.
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            >
              Recargar Página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const ChatLayoutWithErrorBoundary = () => (
  <ChatLayoutErrorBoundary>
    <ChatLayout />
  </ChatLayoutErrorBoundary>
);

export default ChatLayoutWithErrorBoundary;