import React, { useState, useEffect } from 'react';

// Componente independiente que obtiene datos directamente del backend
// Sin usar contextos para aislar problemas de sincronización
const DirectBackendStats = () => {
  const [rawData, setRawData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const fetchDirectData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('🎯 [DirectBackendStats] Fetch directo al backend...');
      
      // Fetch directo sin contextos
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        cache: 'no-cache'
      });

      console.log('🎯 [DirectBackendStats] Status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log('🎯 [DirectBackendStats] Data recibida:', data);
      
      setRawData(data);
      
    } catch (err) {
      console.error('🎯 [DirectBackendStats] Error:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-fetch al montar (con bandera para evitar múltiples llamadas)
  useEffect(() => {
    let isMounted = true;
    
    // Solo ejecutar una vez al montar el componente
    if (isMounted && !rawData && !isLoading && !error) {
      fetchDirectData();
    }
    
    return () => {
      isMounted = false;
    };
  }, []); // Dependencias vacías para ejecutar solo al montar

  const formatNumber = (num) => {
    if (typeof num === 'number') {
      return num.toLocaleString();
    }
    return num || '0';
  };

  return (
    <div className="mt-4 p-4 bg-green-50 border-2 border-green-300 rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-green-800">
          🎯 Datos Directos del Backend (sin contextos)
        </h3>
        <button
          onClick={fetchDirectData}
          disabled={isLoading}
          className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
        >
          {isLoading ? '⏳' : '🔄'} Recargar
        </button>
      </div>

      {error && (
        <div className="mb-3 p-2 bg-red-100 border border-red-300 rounded">
          <p className="text-red-700 text-sm">❌ {error}</p>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-4">
          <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
          <p className="text-sm text-green-700 mt-1">Cargando datos...</p>
        </div>
      )}

      {rawData && (
        <div>
          {/* Información básica */}
          <div className="mb-4 p-3 bg-white rounded border">
            <h4 className="font-semibold text-green-800 mb-2">📱 Perfil</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="font-medium">Nombre:</span> {rawData.data?.pushname}</div>
              <div><span className="font-medium">Teléfono:</span> +{rawData.data?.phoneNumber}</div>
              <div><span className="font-medium">Plataforma:</span> {rawData.data?.platform}</div>
              <div><span className="font-medium">Foto:</span> {rawData.data?.profilePicUrl ? '✅' : '❌'}</div>
            </div>
          </div>

          {/* Estadísticas en formato de tabla limpia */}
          <div className="mb-4 p-3 bg-white rounded border">
            <h4 className="font-semibold text-green-800 mb-2">📊 Estadísticas RAW</h4>
            {rawData.data?.stats ? (
              <div className="grid grid-cols-1 gap-2 text-sm">
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="font-medium">Total de Chats:</span>
                  <span className="text-lg font-bold text-blue-600">
                    {formatNumber(rawData.data.stats.totalChats)}
                  </span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="font-medium">Total de Contactos:</span>
                  <span className="text-lg font-bold text-green-600">
                    {formatNumber(rawData.data.stats.totalContacts)}
                  </span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="font-medium">Grupos:</span>
                  <span className="text-lg font-bold text-purple-600">
                    {formatNumber(rawData.data.stats.groups)}
                  </span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="font-medium">Chats Directos:</span>
                  <span className="text-lg font-bold text-indigo-600">
                    {formatNumber(rawData.data.stats.directChats)}
                  </span>
                </div>
                <div className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="font-medium">No Leídos:</span>
                  <span className="text-lg font-bold text-red-600">
                    {formatNumber(rawData.data.stats.unreadChats)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-red-600">❌ No hay datos de estadísticas en la respuesta</p>
            )}
          </div>

          {/* JSON completo colapsable */}
          <details className="mb-2">
            <summary className="cursor-pointer text-sm text-green-700 hover:text-green-900 font-medium">
              🔧 Ver JSON completo de la respuesta
            </summary>
            <div className="mt-2 p-3 bg-gray-100 rounded border text-xs">
              <pre className="whitespace-pre-wrap overflow-auto max-h-60">
                {JSON.stringify(rawData, null, 2)}
              </pre>
            </div>
          </details>

          {/* Diagnóstico de la estructura */}
          <div className="p-3 bg-blue-50 rounded border text-xs">
            <p className="font-medium text-blue-800 mb-1">🔍 Diagnóstico de estructura:</p>
            <ul className="space-y-1 text-blue-700">
              <li>• Status: {rawData.status || 'undefined'}</li>
              <li>• Tiene data: {rawData.data ? '✅' : '❌'}</li>
              <li>• Tiene stats: {rawData.data?.stats ? '✅' : '❌'}</li>
              <li>• Tipo de stats: {typeof rawData.data?.stats}</li>
              <li>• Keys en stats: {rawData.data?.stats ? Object.keys(rawData.data.stats).join(', ') : 'none'}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default DirectBackendStats;
