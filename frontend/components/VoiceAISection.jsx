import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRetell } from '../context/RetellContext';
import VoiceAIAgentsTab from './VoiceAIAgentsTab';
import VoiceAICallsTab from './VoiceAICallsTab';
import VoiceAIComingSoonTab from './VoiceAIComingSoonTab';

// ✅ Componente VoiceAISection - Refactorizado con RetellContext
const VoiceAISection = () => {
  const [activeTab, setActiveTab] = useState('agentes');
  const { user } = useAuth();
  const {
    // Estados de datos
    agentData,
    agentsList,
    serviceHealth,
    calls,
    isHealthy,
    hasData,
    
    // Estados de carga
    loading,
    error,
    
    // Funciones
    fetchAgentData,
    fetchAgentsList,
    fetchServiceHealth,
    fetchCalls,
    clearErrors
  } = useRetell();

  // ✅ Pestañas simplificadas según requerimiento
  const tabs = [
    { id: 'agentes', label: 'Agentes', icon: 'bi-robot' },
    { id: 'llamadas', label: 'Llamadas', icon: 'bi-telephone' },
    { id: 'proximamente', label: 'Próximamente', icon: 'bi-clock-history' }
  ];

  // ✅ Cargar datos al montar el componente
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Primero verificar salud del servicio
        await fetchServiceHealth();
        
        // Si hay agentes disponibles, cargar el primero
        const agents = await fetchAgentsList();
        if (agents && agents.length > 0) {
          // ✅ CORREGIDO: Usar agentId correcto del JSON
          const firstAgentId = agents[0]?.agent_id || 'agent_82399be5418eb3f9fe31cab5fe';
          await fetchAgentData(firstAgentId);
          await fetchCalls(50);
        }
      } catch (err) {
        console.error('[VoiceAISection] Error loading initial data:', err);
      }
    };

    // Solo cargar si no tenemos datos ya
    if (!serviceHealth) {
      loadInitialData();
    }
  }, [serviceHealth]); // ✅ Solo serviceHealth como dependencia

  // ✅ Función para reintentar carga de datos
  const handleRetry = async () => {
    clearErrors();
    try {
      await fetchServiceHealth();
      const agents = await fetchAgentsList();
      if (agents && agents.length > 0) {
        // ✅ CORREGIDO: Usar agentId correcto del JSON
        const firstAgentId = agents[0]?.agent_id || 'agent_82399be5418eb3f9fe31cab5fe';
        await fetchAgentData(firstAgentId);
        await fetchCalls(50);
      }
    } catch (err) {
      console.error('[VoiceAISection] Error retrying:', err);
    }
  };

  // ✅ Renderizar contenido según pestaña activa
  const renderTabContent = () => {
    switch (activeTab) {
      case 'agentes':
        return <VoiceAIAgentsTab
           agentData={agentData}
           agentsList={agentsList}
           loading={loading}
           error={error}
           user={user}
           onRetry={handleRetry}
           serviceHealth={serviceHealth}
           isHealthy={isHealthy}
         />;
      case 'llamadas':
         return <VoiceAICallsTab
           calls={calls}
           loading={loading}
           error={error}
           user={user}
           onRetry={handleRetry}
           fetchCalls={fetchCalls}
         />;
      case 'proximamente':
        return <VoiceAIComingSoonTab />;
      default:
        return null;
    }
  };

 return (
   <div className="space-y-6">
     {/* Header */}
     <div className="border-b border-gray-200">
       <h1 className="text-2xl font-bold text-gray-800 mb-4">
         Voz IA
       </h1>
       <p className="text-gray-600 mb-6">
         Gestiona tu servicio de voz artificial con Retell.ai
       </p>
       
       {/* Navegación por pestañas - NUEVO DISEÑO */}
       <div className="flex space-x-2 mb-4">
         {tabs.map((tab) => (
           <button
             key={tab.id}
             onClick={() => setActiveTab(tab.id)}
             className={`px-6 py-3 rounded-full font-medium text-sm transition-all duration-200 flex items-center space-x-2 ${
               activeTab === tab.id
                 ? 'bg-blue-600 text-white shadow-lg shadow-blue-200/50'
                 : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800'
             }`}
           >
             <i className={`${tab.icon} text-lg`}></i>
             <span>{tab.label}</span>
           </button>
         ))}
       </div>
     </div>

     {/* Contenido de la pestaña activa */}
     <div className="min-h-[400px]">
       {renderTabContent()}
     </div>
   </div>
 );
};

export default VoiceAISection;