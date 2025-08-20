import React, { useEffect, useState } from 'react';
import { useWhatsApp } from '../context/WhatsAppContext';
import 'bootstrap-icons/font/bootstrap-icons.css';

const WhatsAppStats = () => {
  const { status, sessionId } = useWhatsApp();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/sessions/${sessionId}/profile`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error(`Error del servidor: ${response.status}`);
      const data = await response.json();
      const profile = data.data !== undefined ? data.data : data;
      console.log('📊 [WhatsAppStats] Profile completo:', profile);
      console.log('📊 [WhatsAppStats] Stats extraídos:', profile.stats);
      setStats(profile.stats || null);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las estadísticas');
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Debounce para evitar múltiples peticiones
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (status === 'CONNECTED') fetchStats();
      else setStats(null);
    }, 500);
    
    return () => clearTimeout(timeout);
    // eslint-disable-next-line
  }, [status, sessionId]);

  return (
    <div className="space-y-4">
      {/* ✅ Header minimalista con enlace estilizado */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Estadísticas de WhatsApp</h3>
        
        {/* ✅ Enlace estilizado como en la imagen */}
        <button
          onClick={fetchStats}
          disabled={loading || status !== 'CONNECTED'}
          className="flex items-center text-teal-600 hover:text-teal-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 text-sm"
        >
          <i className={`bi bi-arrow-clockwise mr-1.5 transition-transform duration-200 ${loading ? 'animate-spin' : 'hover:rotate-180'}`}></i>
          {loading ? 'Actualizando' : 'Actualizar'}
        </button>
      </div>

      {/* Primera fila */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Chats"
          value={stats?.totalChats ?? 0}
          icon={<i className="bi bi-chat-dots text-3xl text-blue-500"></i>}
        />
        
        <StatCard
          label="No leídos"
          value={stats?.unreadChats ?? 0}
          icon={<i className="bi bi-envelope-exclamation text-3xl text-orange-500"></i>}
        />
      </div>

      {/* Segunda fila */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Directos"
          value={stats?.directChats ?? 0}
          icon={<i className="bi bi-people text-3xl text-green-500"></i>}
        />
        
        <StatCard
          label="Grupos"
          value={stats?.groups ?? 0}
          icon={<i className="bi bi-collection text-3xl text-purple-500"></i>}
        />
      </div>

      {/* Tercera fila */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Próximamente"
          value="--"
          icon={<i className="bi bi-chat-left-text text-3xl text-pink-500"></i>}
        />
        
        <div className="bg-white rounded-lg shadow p-6 flex items-center justify-center opacity-50">
          <p className="text-gray-400 text-sm">Disponible próximamente</p>
        </div>
      </div>

      {/* Estados de carga y error - más sutiles */}
      {loading && (
        <div className="text-center text-gray-500 py-2 text-sm">
          Actualizando estadísticas...
        </div>
      )}
      {error && (
        <div className="text-center text-red-500 py-2 text-sm">
          {error}
        </div>
      )}
    </div>
  );
};

// El resto del código StatCard se mantiene igual...
const getIconColor = (icon) => {
  const match = icon?.props?.className?.match(/text-(\w+)-500/);
  return match ? match[1] : 'orange';
};

const StatCard = ({ label, value, icon }) => {
  const iconColor = getIconColor(icon);
  const colorMap = {
    blue: 'from-blue-400 via-blue-500 to-blue-400',
    green: 'from-green-400 via-green-500 to-green-400',
    purple: 'from-purple-400 via-purple-500 to-purple-400',
    pink: 'from-pink-400 via-pink-500 to-pink-400',
    orange: 'from-orange-400 via-orange-500 to-orange-400',
    default: 'from-orange-400 via-orange-500 to-orange-400'
  };
  
  const gradient = colorMap[iconColor] || colorMap.default;
  const hoverTextColor = `group-hover:text-${iconColor || 'orange'}-600`;

  return (
    <div className="group relative">
      <div className={`
        bg-white rounded-lg shadow p-6 flex flex-col items-center
        transition-all duration-300 ease-in-out
        transform group-hover:-translate-y-1
        group-hover:shadow-lg
        group-hover:bg-${iconColor || 'orange'}-50/30
        h-full
      `}>
        <div className="mb-2 transition-transform duration-300 group-hover:scale-110">
          {icon}
        </div>
        <div className="text-xs text-gray-500 transition-colors duration-300 group-hover:text-gray-700">
          {label}
        </div>
        <div className={`text-2xl font-bold transition-colors duration-300 ${hoverTextColor}`}>
          {value}
        </div>
        
        <div className={`absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r ${gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
      </div>
    </div>
  );
};

export default WhatsAppStats;