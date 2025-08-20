import React from 'react';

// ✅ Componente AgentsTab - TODA la lógica de Agentes extraída
const VoiceAIAgentsTab = ({
  agentData,
  agentsList,
  loading,
  error,
  user,
  onRetry,
  serviceHealth,
  isHealthy
}) => {

  // ✅ Funciones de formateo (movidas desde VoiceAISection)
  const formatVoiceProvider = (voiceId) => {
    if (!voiceId) return 'No configurado';
    if (voiceId.startsWith('11labs-')) return 'ElevenLabs';
    if (voiceId.startsWith('openai-')) return 'OpenAI';
    if (voiceId.startsWith('deepgram-')) return 'Deepgram';
    return 'Proveedor desconocido';
  };

  const formatVoiceSpeed = (speed) => {
    if (!speed) return 'Normal';
    if (speed < 0.8) return 'Lenta';
    if (speed > 1.2) return 'Rápida';
    return 'Normal';
  };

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

  // ✅ Estado de carga
  if (loading.agentData || loading.health) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando información del servicio...</p>
        </div>
      </div>
    );
  }

  // ✅ Error de salud del servicio
  if (error.health) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center">
          <i className="bi bi-exclamation-triangle text-red-500 text-xl mr-3"></i>
          <div>
            <h3 className="text-red-800 font-medium">Error de conexión con Retell.ai</h3>
            <p className="text-red-600 text-sm mt-1">{error.health}</p>
            <button
              onClick={onRetry}
              className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
            >
              Reintentar conexión
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ✅ Servicio no configurado
  if (!isHealthy) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <div className="flex items-center">
          <i className="bi bi-exclamation-triangle text-yellow-500 text-xl mr-3"></i>
          <div>
            <h3 className="text-yellow-800 font-medium">Servicio no configurado</h3>
            <p className="text-yellow-600 text-sm mt-1">
              El servicio de Retell.ai no está configurado correctamente. Contacta al administrador.
            </p>
            <div className="mt-3 text-xs text-yellow-700 bg-yellow-100 p-2 rounded">
              <p><strong>Estado del servicio:</strong></p>
              <ul className="list-disc list-inside mt-1">
                <li>API Key: {serviceHealth?.hasApiKey ? <><i className="bi bi-check-circle-fill text-green-500"></i> Configurada</> : <><i className="bi bi-x-circle-fill text-red-500"></i> Faltante</>}</li>
                <li>LLM ID: {serviceHealth?.hasLlmId ? <><i className="bi bi-check-circle-fill text-green-500"></i> Configurado</> : <><i className="bi bi-x-circle-fill text-red-500"></i> Faltante</>}</li>
                <li>Conectividad: {serviceHealth?.apiConnectivity ? <><i className="bi bi-check-circle-fill text-green-500"></i> OK</> : <><i className="bi bi-x-circle-fill text-red-500"></i> Error</>}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ✅ Error de datos del agente
  if (error.agentData) {
    return (
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
        <div className="flex items-center">
          <i className="bi bi-robot text-orange-500 text-xl mr-3"></i>
          <div>
            <h3 className="text-orange-800 font-medium">Error al cargar datos del agente</h3>
            <p className="text-orange-600 text-sm mt-1">{error.agentData}</p>
            <button
              onClick={onRetry}
              className="mt-3 px-4 py-2 bg-orange-600 text-white rounded-md text-sm hover:bg-orange-700"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ✅ No hay datos del agente
  if (!agentData) {
    return (
      <div className="text-center py-12">
        <i className="bi bi-robot text-gray-300 text-5xl mb-4"></i>
        <h3 className="text-xl font-medium text-gray-900 mb-2">No hay agente configurado</h3>
        <p className="text-gray-600 mb-4">
          Tu servicio de Retell.ai está activo, pero no tienes un agente asignado.
        </p>
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Verificar configuración
        </button>
      </div>
    );
  }

  // ✅ Mostrar datos del agente (TODO EL CONTENIDO ORIGINAL)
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
          
          {/* Botón de actualizar */}
          <button
            onClick={onRetry}
            className="px-3 py-2 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 text-sm"
          >
            <i className="bi bi-arrow-clockwise mr-1"></i>
            Actualizar
          </button>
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
                <p className="text-gray-900">{formatVoiceProvider(agentData.voice?.id)}</p>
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
                <p className="text-gray-900">{formatLanguage(agentData.audio?.language)}</p>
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
                  {agentData.audio?.ambientSoundFormatted || agentData.audio?.ambientSound?.replace('-', ' ') || 'Sin ambiente'}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-600">Volumen</label>
                <p className="text-gray-900">
                  {agentData.audio?.volumeFormatted || (agentData.audio?.volume ? `${Math.round(agentData.audio.volume * 100)}%` : 'Normal')}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-600">Interrupciones</label>
                <p className="text-gray-900">
                  {agentData.audio?.interruptionFormatted || (agentData.audio?.interruptionSensitivity === 1 ? 'Normal' : 
                   agentData.audio?.interruptionSensitivity > 1 ? 'Alta' : 'Baja')}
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
                  {agentData.callSettings?.maxDurationFormatted || 
                   (agentData.callSettings?.maxDuration 
                    ? `${Math.round(agentData.callSettings.maxDuration / 60)} minutos`
                    : 'Sin límite')}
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

export default VoiceAIAgentsTab;