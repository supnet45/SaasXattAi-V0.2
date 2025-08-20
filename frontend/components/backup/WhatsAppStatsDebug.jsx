import React, { useState, useEffect } from 'react';
import { useServiceStatus } from '../context/ServiceStatusContext';

// Componente de diagnóstico para estadísticas de WhatsApp
const WhatsAppStatsDebug = () => {
  const { whatsappStatus } = useServiceStatus();
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetch, setLastFetch] = useState(null);

  // API base URL
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // Función para obtener estadísticas directamente del backend
  const fetchStats = async () => {
    if (whatsappStatus !== 'ready' && whatsappStatus !== 'connected') {
      setError('WhatsApp no está conectado');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 [WhatsAppStatsDebug] Obteniendo estadísticas...');
      
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ [WhatsAppStatsDebug] Respuesta completa:', result);
      
      // Extraer solo las estadísticas
      const stats = result.data?.stats || result.stats || {};
      console.log('📊 [WhatsAppStatsDebug] Estadísticas extraídas:', stats);
      
      setStatsData({
        fullResponse: result,
        stats: stats,
        profileInfo: {
          pushname: result.data?.pushname,
          phoneNumber: result.data?.phoneNumber,
          platform: result.data?.platform
        }
      });
      setLastFetch(new Date().toLocaleTimeString());
      
    } catch (err) {
      console.error('❌ [WhatsAppStatsDebug] Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Auto-fetch cuando está conectado
  useEffect(() => {
    if (whatsappStatus === 'ready' || whatsappStatus === 'connected') {
      fetchStats();
    }
  }, [whatsappStatus]);

  // Función para renderizar una estadística individual
  const StatCard = ({ label, value, icon, color = 'blue' }) => (
    <div className={`p-3 bg-${color}-50 border border-${color}-200 rounded-lg`}>
      <div className="flex items-center">
        <div className={`mr-2 text-${color}-600`}>{icon}</div>
        <div>
          <p className={`text-xs text-${color}-700 font-medium`}>{label}</p>
          <p className={`text-xl font-bold text-${color}-900`}>
            {value !== undefined ? value : '?'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-yellow-800">
          🔍 Diagnóstico de Estadísticas WhatsApp
        </h3>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="px-3 py-1 bg-yellow-600 text-white rounded text-sm hover:bg-yellow-700 disabled:opacity-50"
        >
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>

      {/* Estado de conexión */}
      <div className="mb-4 p-3 bg-gray-100 rounded">
        <p className="text-sm">
          <strong>Estado WhatsApp:</strong> 
          <span className={`ml-2 px-2 py-1 rounded text-xs ${
            whatsappStatus === 'ready' ? 'bg-green-200 text-green-800' :
            whatsappStatus === 'connected' ? 'bg-blue-200 text-blue-800' :
            'bg-red-200 text-red-800'
          }`}>
            {whatsappStatus}
          </span>
        </p>
        {lastFetch && (
          <p className="text-xs text-gray-600 mt-1">
            Última actualización: {lastFetch}
          </p>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded">
          <p className="text-red-700 text-sm">❌ Error: {error}</p>
        </div>
      )}

      {/* Estadísticas */}
      {statsData && (
        <>
          {/* Información básica */}
          <div className="mb-4 p-3 bg-blue-50 rounded">
            <p className="text-sm text-blue-800 font-medium mb-2">📱 Información del Perfil:</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div><strong>Nombre:</strong> {statsData.profileInfo.pushname}</div>
              <div><strong>Teléfono:</strong> {statsData.profileInfo.phoneNumber}</div>
              <div><strong>Plataforma:</strong> {statsData.profileInfo.platform}</div>
            </div>
          </div>

          {/* Grid de estadísticas */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            <StatCard
              label="Total Chats"
              value={statsData.stats.totalChats}
              icon="💬"
              color="purple"
            />
            <StatCard
              label="Contactos"
              value={statsData.stats.totalContacts}
              icon="👥"
              color="green"
            />
            <StatCard
              label="Grupos"
              value={statsData.stats.groups}
              icon="👫"
              color="blue"
            />
            <StatCard
              label="Directos"
              value={statsData.stats.directChats}
              icon="💬"
              color="indigo"
            />
            <StatCard
              label="No Leídos"
              value={statsData.stats.unreadChats}
              icon="🔴"
              color="red"
            />
          </div>

          {/* Debug JSON */}
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
              🔧 Ver datos RAW (debug)
            </summary>
            <div className="mt-2 p-2 bg-gray-100 rounded text-xs">
              <pre className="whitespace-pre-wrap overflow-auto max-h-40">
                {JSON.stringify(statsData, null, 2)}
              </pre>
            </div>
          </details>
        </>
      )}

      {/* Estado de carga */}
      {loading && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-600"></div>
          <p className="text-sm text-yellow-700 mt-2">Cargando estadísticas...</p>
        </div>
      )}

      {/* Instrucciones */}
      {!statsData && !loading && !error && (
        <div className="text-center py-4 text-gray-600">
          <p className="text-sm">
            {whatsappStatus === 'ready' || whatsappStatus === 'connected' 
              ? 'Haz clic en "Actualizar" para cargar las estadísticas'
              : 'Conecta WhatsApp primero para ver las estadísticas'
            }
          </p>
        </div>
      )}
    </div>
  );
};

export default WhatsAppStatsDebug;
