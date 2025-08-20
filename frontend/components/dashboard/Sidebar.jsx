import React from 'react';
import { useRouter } from 'next/router';
import { Home, MessageSquare, Phone, Settings, LogOut, ChevronLeft, ChevronRight } from 'lucide-react';

const sidebarItems = [
  { id: "dashboard", icon: <Home size={20} />, text: "Dashboard" },
  { id: "conversacion", icon: <MessageSquare size={20} />, text: "Conversación" },
  { id: "whatsapp", icon: <Phone size={20} />, text: "WhatsApp" },
  { id: "settings", icon: <Settings size={20} />, text: "Ajustes" },
];

function MenuItem({ item, active, collapsed, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center w-full h-12 px-4 rounded-lg transition-colors
        ${active 
          ? 'bg-blue-500 text-white shadow-md' 
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}
        ${collapsed ? 'justify-center' : ''}`}
    >
      {item.icon}
      {!collapsed && <span className="ml-3 font-medium">{item.text}</span>}
    </button>
  );
}

export default function Sidebar({ activeId, onSelect, collapsed, setCollapsed }) {
  const router = useRouter();

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };
  
  return (
    <aside className={`flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ease-in-out ${collapsed ? 'w-20' : 'w-64'}`}>
      <div className="flex items-center justify-between p-4 border-b border-gray-200 h-16">
        {!collapsed && <span className="text-xl font-bold text-gray-800">XattAi</span>}
        <button onClick={() => setCollapsed(!collapsed)} className="p-2 rounded-lg hover:bg-gray-100">
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>
      
      <nav className="flex-1 px-2 py-4 space-y-2">
        {sidebarItems.map((item) => (
          <MenuItem
            key={item.id}
            item={item}
            active={activeId === item.id}
            collapsed={collapsed}
            onClick={() => onSelect(item.id)}
          />
        ))}
      </nav>
      
      <div className="px-2 py-4 border-t border-gray-200">
        <MenuItem
          item={{ id: "logout", icon: <LogOut size={20} />, text: "Salir" }}
          collapsed={collapsed}
          onClick={handleLogout}
        />
      </div>
    </aside>
  );
}