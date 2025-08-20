// ===================================================================
// AdminSidePanel.jsx - CON FONDOS CIRCULARES PERFECTOS
// ===================================================================

import React from 'react';
import { Home, MessageSquare, Phone, Settings, Activity } from 'lucide-react';
import VoiceAISection from './VoiceAISection';

const AdminSidePanel = ({ onSelectItem, activeSection }) => {
  // Configuración de items del sidebar
  const sidebarItems = [
    { id: "dashboard", icon: Home, text: "Dashboard", color: "blue" },
    { id: "conversacion", icon: MessageSquare, text: "Conversación", color: "green" },
    { id: "whatsapp", icon: () => (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/>
        </svg>
      ), 
      text: "WhatsApp", 
      color: "emerald" 
    },
    { 
      id: "vozia", 
      icon: () => (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/>
        </svg>
      ), 
      text: "Voz IA", 
      color: "orange" 
    },
    { id: "diagnosticos", icon: Activity, text: "Diagnósticos", color: "purple" },
    { id: "settings", icon: Settings, text: "Ajustes", color: "gray" },
  ];

  // Función para obtener estilos del botón
  const getButtonStyles = (item, isActive) => {
    const baseStyles = "relative group flex items-center justify-center transition-all duration-200 ease-in-out";
    const sizeStyles = "w-12 h-12";
    const shapeStyles = "rounded-full";
    
    if (isActive) {
      // Estado activo con colores personalizados por item
      const activeColors = {
        blue: "bg-blue-100 text-blue-600 shadow-lg shadow-blue-200/50",
        green: "bg-green-100 text-green-600 shadow-lg shadow-green-200/50", 
        emerald: "bg-emerald-100 text-emerald-600 shadow-lg shadow-emerald-200/50",
        orange: "bg-orange-100 text-orange-600 shadow-lg shadow-orange-200/50",
        purple: "bg-purple-100 text-purple-600 shadow-lg shadow-purple-200/50",
        gray: "bg-gray-100 text-gray-600 shadow-lg shadow-gray-200/50"
      };
      
      return `${baseStyles} ${sizeStyles} ${shapeStyles} ${activeColors[item.color] || activeColors.gray}`;
    } else {
      // Estado normal con hover
      return `${baseStyles} ${sizeStyles} ${shapeStyles} text-gray-500 hover:bg-gray-100 hover:text-gray-700 hover:shadow-md hover:scale-105`;
    }
  };

  // Función para obtener estilos del icono
  const getIconStyles = (isActive) => {
    return `w-5 h-5 transition-all duration-200 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`;
  };

  // ✅ ACTUALIZAR: Pestañas con iconos de Bootstrap en lugar de emojis
  const tabs = [
    { 
      id: 'conexion', 
      label: 'Conexión', 
      icon: 'bi-link-45deg' // Reemplaza el emoji 🔗
    },
    { 
      id: 'perfil', 
      label: 'Perfil y Estadísticas', 
      icon: 'bi-person-circle' // Reemplaza el emoji 👤
    }
  ];

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 shadow-sm">
      {/* Header del sidebar */}
      <div className="flex items-center justify-center h-16 border-b border-gray-200">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
          <span className="text-white font-bold text-sm">SA</span>
        </div>
      </div>

      {/* Navegación por pestañas - NUEVO DISEÑO MODERNO */}
      <div className="flex space-x-2 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-3 rounded-full font-medium text-sm transition-all duration-200 flex items-center space-x-2 ${
              activeTab === tab.id
                ? 'bg-green-600 text-white shadow-lg shadow-green-200/50'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800'
            }`}
          >
            <i className={`${tab.icon} text-lg`}></i>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Navigation items */}
      <nav className="flex-1 flex flex-col items-center py-6 space-y-4">
        {sidebarItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeSection === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onSelectItem(item.id)}
              className={getButtonStyles(item, isActive)}
              title={item.text}
              aria-label={item.text}
            >
              <IconComponent className={getIconStyles(isActive)} />
              
              {/* Tooltip mejorado */}
              <div className="absolute left-full ml-3 px-2 py-1 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50">
                {item.text}
                {/* Flecha del tooltip */}
                <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
              </div>

              {/* Indicador de estado activo */}
              {isActive && (
                <div className="absolute -right-1 top-1/2 transform -translate-y-1/2 w-1 h-6 bg-current rounded-full opacity-60"></div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer del sidebar - Avatar usuario */}
      <div className="flex items-center justify-center pb-6">
        <div className="relative group">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-gray-200 hover:border-gray-300 transition-colors cursor-pointer">
            <img 
              src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face" 
              alt="Usuario"
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Tooltip para el avatar */}
          <div className="absolute left-full ml-3 px-2 py-1 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50">
            Mi Perfil
            <div className="absolute right-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-r-gray-900"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSidePanel;

// ================================================================================
// ALTERNATIVA MINIMALISTA (si prefieres algo más simple)
// ===================================================================// ===================================================================

/*
// Versión más simple con círculos perfectos
const SimpleAdminSidePanel = ({ onSelectItem, activeSection }) => {SidePanel = ({ onSelectItem, activeSection }) => {
  const items = [
    { id: "dashboard", icon: Home },
    { id: "conversacion", icon: MessageSquare },ageSquare },
    { id: "whatsapp", icon: Phone },
    { id: "diagnosticos", icon: Activity },y },
    { id: "settings", icon: Settings },{ id: "settings", icon: Settings },
  ];  ];

  return (
    <div className="flex flex-col items-center py-6 space-y-4 bg-white h-full">nter py-6 space-y-4 bg-white h-full">
      {items.map(({ id, icon: Icon }) => (p(({ id, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onSelectItem(id)}=> onSelectItem(id)}
          className={`
            w-12 h-12 rounded-full flex items-center justify-centerstify-center
            transition-all duration-200 hover:scale-105-200 hover:scale-105
            ${activeSection === id 
              ? 'bg-blue-100 text-blue-600 shadow-lg' 
              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
            }}
          `} `}
        >
          <Icon size={20} />ize={20} />
        </button>/button>
      ))}
    </div></div>
  ););
};
*/

// ====================================================================================================
// ESTILOS CSS ADICIONALES (opcional)
// ===================================================================// ===================================================================

/*
Si quieres agregar animaciones más suaves, puedes agregar estos estilos CSS:Si quieres agregar animaciones más suaves, puedes agregar estos estilos CSS:

.sidebar-button {
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}}

.sidebar-button:hover {
  transform: translateY(-1px) scale(1.05); transform: translateY(-1px) scale(1.05);
}}

.sidebar-button:active {
  transform: translateY(0) scale(0.95); transform: translateY(0) scale(0.95);
}}

.tooltip-arrow {
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1)); filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.1));
}
*/
// ===================================================================
// FIN DE LOS ESTILOS ADICIONALES