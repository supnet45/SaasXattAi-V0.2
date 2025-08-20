import React, { useState } from 'react';

// ✅ Componente CallModal - Modal con pestañas Llamada/Contacto
const CallModal = ({
  call,
  calls,
  onClose,
  onAudioPlay,
  playingAudio,
  formatCallType,
  formatCallStatus,
  formatDuration,
  formatDate,
  formatPhoneNumber
}) => {
  const [activeModalTab, setActiveModalTab] = useState('llamada');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header del modal */}
        <div className="border-b border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              Detalles de Llamada
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-xl"
            >
              ✕
            </button>
          </div>
          
          {/* Pestañas del modal */}
          <div className="flex space-x-4 mt-4">
            <button
              onClick={() => setActiveModalTab('llamada')}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                activeModalTab === 'llamada'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              📞 Llamada
            </button>
            <button
              onClick={() => setActiveModalTab('contacto')}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                activeModalTab === 'contacto'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              👤 Contacto
            </button>
          </div>
        </div>

        {/* Contenido del modal */}
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          {activeModalTab === 'llamada' && (
            <div className="space-y-6">
              {/* Información básica de la llamada */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Información General</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">ID de Llamada:</span>
                      <span className="text-gray-900 font-mono">{call.call_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tipo:</span>
                      <span className="text-gray-900">{formatCallType(call.call_type).label}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Estado:</span>
                      <span className="text-gray-900">{formatCallStatus(call.call_status).label}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Duración:</span>
                      <span className="text-gray-900">{formatDuration(call.duration_ms)}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Números y Fecha</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Número:</span>
                      <span className="text-gray-900">{formatPhoneNumber(call)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Inicio:</span>
                      <span className="text-gray-900">{formatDate(call.start_timestamp)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Final:</span>
                      <span className="text-gray-900">{formatDate(call.end_timestamp)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Agente:</span>
                      <span className="text-gray-900">{call.agent_id || 'No especificado'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reproductor de audio */}
              {call.recording_url && (
                <div className="bg-blue-50 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">
                    <i className="bi bi-volume-up mr-2"></i>
                    Grabación de Audio
                  </h3>
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => onAudioPlay(call.call_id, call.recording_url)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
                    >
                      <span className="text-lg">
                        {playingAudio === call.call_id ? '⏸️' : '▶️'}
                      </span>
                      <span>{playingAudio === call.call_id ? 'Pausar' : 'Reproducir'}</span>
                    </button>
                    <div className="text-sm text-gray-600">
                      Duración: {formatDuration(call.duration_ms)}
                    </div>
                  </div>
                  
                  <div className="mt-4 p-3 bg-white rounded border text-sm text-gray-600">
                    <i className="bi bi-info-circle mr-1"></i>
                    La reproducción de audio estará disponible en la próxima versión
                  </div>
                </div>
              )}

              {/* Transcripción */}
              {call.transcript && (
                <div className="bg-green-50 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">
                    <i className="bi bi-chat-text mr-2"></i>
                    Transcripción
                  </h3>
                  <div className="bg-white rounded border p-4 max-h-60 overflow-y-auto">
                    <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                      {call.transcript}
                    </pre>
                  </div>
                </div>
              )}

              {/* Métricas adicionales */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {call.latency_ms && (
                  <div className="bg-purple-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {call.latency_ms}ms
                    </div>
                    <div className="text-sm text-gray-600">Latencia</div>
                  </div>
                )}
                
                {call.cost && (
                  <div className="bg-orange-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      ${call.cost}
                    </div>
                    <div className="text-sm text-gray-600">Costo</div>
                  </div>
                )}
                
                {call.user_sentiment && (
                  <div className="bg-green-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {call.user_sentiment}
                    </div>
                    <div className="text-sm text-gray-600">Sentimiento</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeModalTab === 'contacto' && (
            <div className="space-y-6">
              {/* Información del contacto */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">
                  <i className="bi bi-person mr-2"></i>
                  Información del Contacto
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Número de teléfono</label>
                    <p className="text-lg font-mono text-gray-900">{formatPhoneNumber(call)}</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Tipo de contacto</label>
                    <p className="text-gray-900">{formatCallType(call.call_type).label}</p>
                  </div>
                </div>
              </div>

              {/* Historial de llamadas con este número */}
              <div className="bg-blue-50 rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">
                  <i className="bi bi-clock-history mr-2"></i>
                  Historial con este Contacto
                </h3>
                
                {/* Estadísticas rápidas */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-xl font-bold text-blue-600">
                      {calls?.filter(c => 
                        formatPhoneNumber(c) === formatPhoneNumber(call)
                      ).length || 1}
                    </div>
                    <div className="text-sm text-gray-600">Total llamadas</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-xl font-bold text-green-600">
                      {calls?.filter(c => 
                        formatPhoneNumber(c) === formatPhoneNumber(call) && 
                        c.call_status === 'completed'
                      ).length || 0}
                    </div>
                    <div className="text-sm text-gray-600">Completadas</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-xl font-bold text-orange-600">
                      {formatDuration(
                        calls?.filter(c => formatPhoneNumber(c) === formatPhoneNumber(call))
                             .reduce((total, c) => total + (c.duration_ms || 0), 0) || 0
                      )}
                    </div>
                    <div className="text-sm text-gray-600">Duración total</div>
                  </div>
                </div>

                {/* Lista de llamadas recientes */}
                <div className="space-y-2">
                  <h4 className="font-medium text-gray-900">Llamadas recientes:</h4>
                  <div className="bg-white rounded border">
                    {calls?.filter(c => formatPhoneNumber(c) === formatPhoneNumber(call))
                          .slice(0, 5)
                          .map((c, index) => (
                      <div key={c.call_id || index} className="p-3 border-b border-gray-100 last:border-b-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <span className={`text-lg ${formatCallType(c.call_type).color}`}>
                              {formatCallType(c.call_type).icon}
                            </span>
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {formatDate(c.start_timestamp)}
                              </div>
                              <div className="text-xs text-gray-500">
                                {formatDuration(c.duration_ms)} • {formatCallStatus(c.call_status).label}
                              </div>
                            </div>
                          </div>
                          
                          {c.recording_url && (
                            <button
                              onClick={() => onAudioPlay(c.call_id, c.recording_url)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              ▶️
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notas del contacto */}
                <div className="mt-4 p-4 bg-yellow-50 rounded border border-yellow-200">
                  <h4 className="font-medium text-gray-900 mb-2">
                    <i className="bi bi-sticky mr-2"></i>
                    Notas
                  </h4>
                  <p className="text-sm text-gray-600 italic">
                    Las notas de contacto estarán disponibles en una futura versión.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer del modal */}
        <div className="border-t border-gray-200 p-4 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Cerrar
          </button>
          {call.recording_url && (
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 opacity-50 cursor-not-allowed"
              disabled
              title="Disponible en próxima versión"
            >
              Descargar Audio
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CallModal;