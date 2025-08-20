import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

// ✅ Componente VoiceAISection - Refactorizado para multi-tenant
const VoiceAISection = () => {
  const [activeTab, setActiveTab] = useState('agentes');
  const [agentData, setAgentData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  // ✅ Pestañas simplificadas según requerimiento
  const tabs = [
    { id: 'agentes', label: 'Agentes', icon: 'bi-robot' },
    { id: 'proximamente', label: 'Próximamente', icon: 'bi-clock-history' }
  ];

  // ✅ Función para obtener datos del agente desde el backend
  const fetchAgentData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      
      // TODO: Reemplazar con agentId real del usuario
      const agentId = 'agent_ef3f776e01a472e9998ec21c50'; // Usar agentId real
      
      const response = await fetch(`${apiUrl}/api/retell/agent/${agentId}`, {
        method: 'GET',
        credentials: 'include', // Para cookies JWT
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setAgentData(result.data);
      } else {
        throw new Error(result.error || 'Error desconocido');
      }
      
    } catch (err) {
      console.error('Error fetching agent data:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ Cargar datos al montar el componente
  useEffect(() => {
    fetchAgentData();
  }, []);

  // ✅ Formatear proveedor de voz desde voice_id
  const formatVoiceProvider = (voiceId) => {
    if (!voiceId) return 'No configurado';
    
    if (voiceId.startsWith('11labs-')) return 'ElevenLabs';
    if (voiceId.startsWith('openai-')) return 'OpenAI';
    if (voiceId.startsWith('deepgram-')) return 'Deepgram';
    
    return 'Proveedor desconocido';
  };

  // ✅ Formatear velocidad de voz
  const formatVoiceSpeed = (speed) => {
    if (!speed) return 'Normal';
    if (speed < 0.8) return 'Lenta';
    if (speed > 1.2) return 'Rápida';
    return 'Normal';
  };

  // ✅ Formatear idioma
  const formatLanguage = (language) => {
    const languages = {
      'es-ES': 'Español (España)',
      'es-MX': 'Español (México)',
      'en-US': 'Inglés (Estados Unidos)',
      'en-GB': 'Inglés (Reino Unido)',
      'fr-FR': 'Francés',
      'de-DE': 'Alemán',
      'it-IT': 'Italiano',
      'pt-BR': 'Portugués (Brasil)'
    };
    
    return languages[language] || language || 'No especificado';
  };

  // ✅ Renderizar contenido de pestaña "Agentes"
  const renderAgentsTab = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Cargando información del agente...</p>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center">
            <i className="bi bi-exclamation-triangle text-red-500 text-xl mr-3"></i>
            <div>
              <h3 className="text-red-800 font-medium">Error al cargar datos</h3>
              <p className="text-red-600 text-sm mt-1">{error}</p>
              <button
                onClick={fetchAgentData}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
              >
                Reintentar
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!agentData) {
      return (
        <div className="text-center py-12">
          <i className="bi bi-robot text-gray-300 text-5xl mb-4"></i>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No hay agente configurado</h3>
          <p className="text-gray-600">Contacta al administrador para configurar tu agente de voz IA.</p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Header del agente */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center space-x-4">
            {/* Avatar del agente */}
            <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xl font-bold">
                {agentData.basic?.name?.charAt(0) || 'A'}
              </span>
            </div>
            
            {/* Información básica */}
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900">
                {agentData.basic?.name || 'Agente sin nombre'}
              </h2>
              <div className="flex items-center space-x-4 mt-2">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    agentData.basic?.isPublished ? 'bg-green-500' : 'bg-yellow-500'
                  }`}></div>
                  <span className="text-sm text-gray-600">
                    {agentData.basic?.isPublished ? 'Publicado' : 'Borrador'}
                  </span>
                </div>
                <span className="text-sm text-gray-500">
                  Versión {agentData.basic?.version || '0'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Grid de información */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Configuración de Voz */}
          <div className="group relative">
            <div className="bg-white border border-gray-200 rounded-lg p-6 transition-all duration-300 ease-in-out transform group-hover:-translate-y-1 group-hover:shadow-lg group-hover:bg-green-50/30">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <i className="bi bi-mic text-green-600 text-lg"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 group-hover:text-gray-900 transition-colors duration-300">Configuración de Voz</h3>
              </div>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Proveedor</label>
                  <p className="text-gray-900">{formatVoiceProvider(agentData.voice?.voiceId)}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Modelo</label>
                  <p className="text-gray-900">{agentData.voice?.model || 'No especificado'}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Velocidad</label>
                  <p className="text-gray-900">{formatVoiceSpeed(agentData.voice?.speed)}</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Idioma</label>
                  <p className="text-gray-900">{formatLanguage(agentData.voice?.language)}</p>
                </div>
              </div>
              
              {/* Línea de gradiente en hover */}
              <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 via-green-500 to-green-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-b-lg"></div>
            </div>
          </div>

          {/* Configuración de Audio */}
          <div className="group relative">
            <div className="bg-white border border-gray-200 rounded-lg p-6 transition-all duration-300 ease-in-out transform group-hover:-translate-y-1 group-hover:shadow-lg group-hover:bg-purple-50/30">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <i className="bi bi-volume-up text-purple-600 text-lg"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 group-hover:text-gray-900 transition-colors duration-300">Configuración de Audio</h3>
              </div>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Ambiente</label>
                  <p className="text-gray-900 capitalize">
                    {agentData.audio?.ambientSound?.replace('-', ' ') || 'Sin ambiente'}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Volumen</label>
                  <p className="text-gray-900">
                    {agentData.audio?.volume ? `${Math.round(agentData.audio.volume * 100)}%` : 'Normal'}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Interrupciones</label>
                  <p className="text-gray-900">
                    {agentData.audio?.interruptionSensitivity === 1 ? 'Normal' : 
                     agentData.audio?.interruptionSensitivity > 1 ? 'Alta' : 'Baja'}
                  </p>
                </div>
              </div>
              
              {/* Línea de gradiente en hover */}
              <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-purple-400 via-purple-500 to-purple-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-b-lg"></div>
            </div>
          </div>

          {/* Configuración de Conversación */}
          <div className="group relative">
            <div className="bg-white border border-gray-200 rounded-lg p-6 transition-all duration-300 ease-in-out transform group-hover:-translate-y-1 group-hover:shadow-lg group-hover:bg-orange-50/30">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <i className="bi bi-chat-dots text-orange-600 text-lg"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 group-hover:text-gray-900 transition-colors duration-300">Características</h3>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Respuestas automáticas</span>
                  <i className={`bi ${
                    agentData.conversation?.enableBackchannel ? 'bi-check-circle-fill text-green-500' : 'bi-circle text-gray-300'
                  }`}></i>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Palabras clave</label>
                  <p className="text-gray-900 text-sm">
                    {agentData.conversation?.boostedKeywords?.length > 0 
                      ? `${agentData.conversation.boostedKeywords.length} configuradas`
                      : 'Ninguna'}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600">Duración máxima</label>
                  <p className="text-gray-900">
                    {agentData.callSettings?.maxDuration 
                      ? `${Math.round(agentData.callSettings.maxDuration / 60)} minutos`
                      : 'Sin límite'}
                  </p>
                </div>
              </div>
              
              {/* Línea de gradiente en hover */}
              <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 via-orange-500 to-orange-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-b-lg"></div>
            </div>
          </div>
        </div>

        {/* Información técnica solo para super-admin */}
        {user?.role === 'superadmin' && agentData.technical && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              <i className="bi bi-gear mr-2"></i>
              Configuración Técnica
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block font-medium text-gray-600">Webhook URL</label>
                <p className="text-gray-900 font-mono text-xs break-all">
                  {agentData.technical.webhookUrl || 'No configurado'}
                </p>
              </div>
              
              <div>
                <label className="block font-medium text-gray-600">Motor de respuesta</label>
                <p className="text-gray-900">{agentData.technical.responseEngine || 'No especificado'}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ✅ Renderizar contenido de pestaña "Próximamente"
  const renderProximamenteTab = () => {
    return (
      <div className="text-center py-16">
        <div className="max-w-md mx-auto">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <i className="bi bi-lightning text-white text-2xl"></i>
          </div>
          
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Próximamente</h3>
          
          <p className="text-gray-600 mb-8">
            Estamos trabajando en nuevas funcionalidades para mejorar tu experiencia con Voz IA.
          </p>
          
          <div className="space-y-4 text-left bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="font-semibold text-gray-900 mb-3">Funcionalidades en desarrollo:</h4>
            
            {[
              { icon: 'bi-telephone-plus', text: 'Gestión de llamadas en tiempo real' },
              { icon: 'bi-graph-up', text: 'Analytics y métricas detalladas' },
              { icon: 'bi-phone', text: 'Configuración de números telefónicos' },
              { icon: 'bi-cpu', text: 'Gestión de modelos LLM personalizados' },
              { icon: 'bi-cloud-download', text: 'Grabaciones y transcripciones' }
            ].map((feature, index) => (
              <div key={index} className="flex items-center space-x-3 p-2">
                <i className={`${feature.icon} text-blue-600`}></i>
                <span className="text-gray-700">{feature.text}</span>
                <i className="bi bi-clock text-gray-400 ml-auto"></i>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ✅ Renderizar contenido según pestaña activa
  const renderTabContent = () => {
    switch (activeTab) {
      case 'agentes':
        return renderAgentsTab();
      case 'proximamente':
        return renderProximamenteTab();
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