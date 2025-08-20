import React, { useState } from 'react';

// --- Datos de Muestra para la Estructura del Menú ---
const mainSidebarItems = [
    { id: 'dashboard', icon: 'bi-speedometer2', text: 'Dashboards' },
    { 
      id: 'clients', 
      icon: 'bi-people', 
      text: 'Clientes',
      children: [
        { id: 'client_list', text: 'Lista de Clientes', icon: 'bi-list-ul' },
        { id: 'create_client', text: 'Crear Cliente', icon: 'bi-plus-circle' }
      ]
    },
    { 
      id: 'whatsapp', 
      icon: 'bi-whatsapp', 
      text: 'WhatsApp',
      children: [
        { 
          id: 'whatsapp_conversation', 
          text: 'Conversación', 
          icon: 'bi-chat-left-text',
          route: '/dashboard/whatsapp/conversation'
        }
      ]
    },
    { id: 'users', icon: 'bi-person-badge', text: 'Usuarios' },
    { id: 'modules', icon: 'bi-box-seam', text: 'Módulos' },
    { id: 'notifications', icon: 'bi-bell', text: 'Notificaciones' },
    { id: 'payments', icon: 'bi-credit-card', text: 'Pagos' },
    { id: 'documents', icon: 'bi-file-earmark-text', text: 'Documentos' },
    { id: 'dependencies', icon: 'bi-hdd-stack', text: 'Dependencias' },
    { id: 'plans', icon: 'bi-journal-check', text: 'Planes' },
    { id: 'flows', icon: 'bi-diagram-3', text: 'Flujos' },
    { id: 'voice_ai', icon: 'bi-mic', text: 'Voz IA' },
];

const logoutItemData = { id: 'logout', icon: 'bi-box-arrow-right', text: 'Cerrar Sesión' };


// --- Componente Reutilizable para un Ítem del Menú ---
const MenuItem = ({ item, isActive, isCollapsed, onClick, onMouseEnter, onMouseLeave }) => {
    const baseClasses = "group relative flex items-center w-full p-3 rounded-lg transition-colors duration-200";
    const activeClasses = "text-orange-500"; // Color naranja para ítems activos
    const hoverClasses = "group-hover:text-orange-500"; // Color naranja en hover
    const inactiveClasses = `text-gray-400 ${hoverClasses}`;
    const justificationClass = isCollapsed ? 'justify-center' : (item.children ? 'justify-between' : 'justify-start');

    return (
        <li className="my-1">
            <a
                href="#"
                className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses} ${justificationClass}`}
                onClick={(e) => onClick(item, e)}
            >
                <div className="flex items-center">
                    <i className={`bi ${item.icon} text-xl ${isActive ? activeClasses : hoverClasses}`}></i>
                    {!isCollapsed && (
                        <span className={`ml-4 font-medium ${isActive ? activeClasses : hoverClasses}`}>
                            {item.text}
                        </span>
                    )}
                </div>
                {!isCollapsed && item.children && <i className="bi bi-chevron-right ml-auto"></i>}

                {isCollapsed && (
                    <span className="absolute left-full ml-3 px-2 py-1 text-sm bg-xatt-dark text-white rounded-md whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity z-20">
                        {item.text}
                    </span>
                )}
            </a>
        </li>
    );
};


// --- Componente Principal de la Barra Lateral ---
const Sidebar = ({ onSelectItem }) => {
    const [isCollapsed, setIsCollapsed] = useState(false); // Cambiado a false para que esté expandido por defecto
    const [activePanel, setActivePanel] = useState('primary');
    const [secondaryPanelData, setSecondaryPanelData] = useState({ title: '', items: [] });
    const [activeItemId, setActiveItemId] = useState('dashboard');
    const [hoveredItem, setHoveredItem] = useState(null);

    const handleItemClick = (item, e) => {
        e.preventDefault();
        e.stopPropagation();
        
        // Si el ítem tiene hijos, mostrar el submenú
        if (item.children) {
            setSecondaryPanelData({ title: item.text, items: item.children });
            setActivePanel('secondary');
            setActiveItemId(item.id);
        } 
        // Si el ítem tiene una ruta definida, navegar a ella
        else if (item.route) {
            window.location.href = item.route;
        }
        // Si no tiene hijos ni ruta, manejar como un ítem normal
        else {
            setActiveItemId(item.id);
            if (onSelectItem) {
                onSelectItem(item.id);
            }
            if (activePanel === 'secondary') {
                setActivePanel('primary');
            }
        }
    };

    const handleBackClick = () => {
        setActivePanel('primary');
    };

    const noScrollbarStyles = `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    `;

    const containerClasses = `
        relative flex-shrink-0 bg-[#3C3C3B] transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-20' : 'w-64'}
    `;

    // Efecto para manejar el hover en el ítem de WhatsApp
    React.useEffect(() => {
        if (hoveredItem === 'whatsapp' && isCollapsed) {
            setIsCollapsed(false);
        }
    }, [hoveredItem, isCollapsed]);

    return (
        <>
            <style>{noScrollbarStyles}</style>
            <div className={containerClasses}>
                <div className="relative w-full h-full overflow-hidden">
                    {/* --- Sidebar Principal --- */}
                    <aside className={`w-full h-full flex flex-col text-white absolute top-0 left-0 transition-transform duration-300 ease-in-out ${activePanel === 'primary' ? 'translate-x-0' : '-translate-x-full'}`}>
                        <div className={`flex items-center h-16 px-4 border-b border-gray-700 flex-shrink-0 ${isCollapsed ? 'justify-center' : 'justify-start'}`}>
                            {!isCollapsed && <h1 className="text-2xl font-bold font-montserrat">XattAi</h1>}
                        </div>
                        {/* **FIX**: La navegación ahora ocupa el espacio disponible, empujando el footer hacia abajo */}
                        <nav className="flex-grow p-2 overflow-y-auto no-scrollbar">
                            <ul>
                                {mainSidebarItems.map((item, index) => (
                                    <MenuItem
                                        key={item.id || `sep-${index}`}
                                        item={item}
                                        isActive={activeItemId === item.id}
                                        isCollapsed={isCollapsed}
                                        onClick={handleItemClick}
                                        onMouseEnter={(item) => setHoveredItem(item.id)}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    />
                                ))}
                            </ul>
                        </nav>
                        {/* **FIX**: El footer ahora está separado y se mantendrá en la parte inferior */}
                        <footer className="p-2 border-t border-gray-700 flex-shrink-0">
                            <ul>
                                <MenuItem
                                    item={logoutItemData}
                                    isActive={activeItemId === logoutItemData.id}
                                    isCollapsed={isCollapsed}
                                    onClick={handleItemClick}
                                    isLogout={true} // Aplica el efecto de gradiente
                                />
                            </ul>
                        </footer>
                    </aside>

                    {/* --- Sidebar Secundaria --- */}
                    <aside className={`w-full h-full flex flex-col text-white absolute top-0 left-0 transition-transform duration-300 ease-in-out ${activePanel === 'secondary' ? 'translate-x-0' : '-translate-x-full'}`}>
                        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-700 flex-shrink-0">
                            {!isCollapsed && (
                                <h2
                                    className="text-xl font-bold font-montserrat"
                                    style={{
                                        backgroundImage: 'linear-gradient(to right, #3b82f6, #ef4444)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                    }}
                                >
                                    {secondaryPanelData.title}
                                </h2>
                            )}
                            <button onClick={handleBackClick} className="text-gray-400 hover:text-white ml-auto">
                                <i className="bi bi-arrow-left text-2xl"></i>
                            </button>
                        </div>
                        <nav className="flex-grow p-2 overflow-y-auto no-scrollbar">
                            <ul>
                                {secondaryPanelData.items.map(item => (
                                    <MenuItem
                                        key={item.id}
                                        item={item}
                                        isActive={activeItemId === item.id}
                                        isCollapsed={isCollapsed}
                                        onClick={handleItemClick}
                                    />
                                ))}
                            </ul>
                        </nav>
                    </aside>
                </div>
            </div>
        </>
    );
};

export default Sidebar;
