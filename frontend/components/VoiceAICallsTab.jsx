import React, { useState } from 'react';
import VoiceAICallModal from './VoiceAICallModal';

// ✅ Componente CallsTab - Pestaña de Llamadas independiente
const VoiceAICallsTab = ({
  calls,
  loading,
  error,
  fetchCalls
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCall, setSelectedCall] = useState(null);
  const [showCallModal, setShowCallModal] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(null);

  // ✅ Configuración de paginación
  const callsPerPage = 10;
  const totalPages = Math.ceil((calls?.length || 0) / callsPerPage);
  const startIndex = (currentPage - 1) * callsPerPage;
  const paginatedCalls = calls?.slice(startIndex, startIndex + callsPerPage) || [];

  // ✅ Funciones de formateo
  const formatCallType = (callType) => {
    const types = {
      'inbound': { icon: '↓', color: 'text-green-600', label: 'Entrada' },
      'outbound': { icon: '↑', color: 'text-blue-600', label: 'Salida' },
      'web_call': { icon: '🌐', color: 'text-purple-600', label: 'Web' }
    };
    return types[callType] || { icon: '?', color: 'text-gray-600', label: 'Desconocido' };
  };

  const formatDuration = (durationMs) => {
    if (!durationMs) return '0s';
    const seconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${seconds}s`;
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Sin fecha';
    const date = new Date(timestamp);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatPhoneNumber = (call) => {
    if (call.call_type === 'inbound') return call.from_number || 'Sin número';
    if (call.call_type === 'outbound') return call.to_number || 'Sin número';
    if (call.call_type === 'web_call') return 'Browser';
    return 'N/A';
  };

  const formatCallStatus = (status) => {
    const statuses = {
      'completed': { icon: '✅', color: 'text-green-600', label: 'Completada' },
      'failed': { icon: '❌', color: 'text-red-600', label: 'Fallida' },
      'in_progress': { icon: '🔄', color: 'text-blue-600', label: 'En curso' },
      'canceled': { icon: '⏹️', color: 'text-gray-600', label: 'Cancelada' }
    };
    return statuses[status] || { icon: '?', color: 'text-gray-600', label: status };
  };

  // ✅ Manejar reproducción de audio
  const handleAudioPlay = (callId, recordingUrl) => {
    if (!recordingUrl) return;
    
    if (playingAudio === callId) {
      setPlayingAudio(null);
    } else {
      setPlayingAudio(callId);
      console.log('🎵 Reproduciendo audio para llamada:', callId, recordingUrl);
    }
  };

  // ✅ Abrir modal de detalles de llamada
  const handleViewCall = (call) => {
    setSelectedCall(call);
    setShowCallModal(true);
  };

  const handleCloseModal = () => {
    setSelectedCall(null);
    setShowCallModal(false);
  };

  // ✅ Estados de carga y error
  if (loading.calls) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando historial de llamadas...</p>
        </div>
      </div>
    );
  }

  if (error.calls) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center">
          <i className="bi bi-exclamation-triangle text-red-500 text-xl mr-3"></i>
          <div>
            <h3 className="text-red-800 font-medium">Error al cargar llamadas</h3>
            <p className="text-red-600 text-sm mt-1">{error.calls}</p>
            <button
              onClick={() => fetchCalls(50)}
              className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!calls || calls.length === 0) {
    return (
      <div className="text-center py-12">
        <i className="bi bi-telephone text-gray-300 text-5xl mb-4"></i>
        <h3 className="text-xl font-medium text-gray-900 mb-2">No hay llamadas disponibles</h3>
        <p className="text-gray-600 mb-4">
          Aún no se han registrado llamadas en tu cuenta de Retell.ai
        </p>
        <button
          onClick={() => fetchCalls(50)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Actualizar llamadas
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header con estadísticas */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Historial de Llamadas</h3>
            <p className="text-gray-600 text-sm">
              {calls.length} llamada{calls.length !== 1 ? 's' : ''} registrada{calls.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={() => fetchCalls(50)}
            className="px-3 py-2 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 text-sm"
          >
            <i className="bi bi-arrow-clockwise mr-1"></i>
            Actualizar
          </button>
        </div>
      </div>

      {/* Tabla de llamadas */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Para
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Duración
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Audio
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ver
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedCalls.map((call, index) => {
                const callType = formatCallType(call.call_type);
                const callStatus = formatCallStatus(call.call_status);
                const hasRecording = !!call.recording_url;
                
                return (
                  <tr key={call.call_id || index} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className={`text-lg ${callType.color}`}>{callType.icon}</span>
                        <span className="ml-2 text-sm text-gray-900">{callType.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatPhoneNumber(call)}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatDuration(call.duration_ms)}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatDate(call.start_timestamp)}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className={`text-lg ${callStatus.color}`}>{callStatus.icon}</span>
                        <span className="ml-2 text-sm text-gray-900">{callStatus.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleAudioPlay(call.call_id, call.recording_url)}
                        disabled={!hasRecording}
                        className={`text-lg ${
                          hasRecording 
                            ? 'text-blue-600 hover:text-blue-800 cursor-pointer' 
                            : 'text-gray-400 cursor-not-allowed'
                        }`}
                        title={hasRecording ? 'Reproducir audio' : 'Sin grabación disponible'}
                      >
                        {playingAudio === call.call_id ? '⏸️' : (hasRecording ? '▶️' : '🚫')}
                      </button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleViewCall(call)}
                        className="text-blue-600 hover:text-blue-800 text-lg"
                        title="Ver detalles"
                      >
                        👁️
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-700">
              Mostrando {startIndex + 1} a {Math.min(startIndex + callsPerPage, calls.length)} de {calls.length} llamadas
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ← Anterior
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1 border rounded-md text-sm ${
                    currentPage === page
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Siguiente →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de detalles de llamada */}
      {selectedCall && (
        <VoiceAICallModal
          call={selectedCall}
          calls={calls}
          onClose={handleCloseModal}
          onAudioPlay={handleAudioPlay}
          playingAudio={playingAudio}
          formatCallType={formatCallType}
          formatCallStatus={formatCallStatus}
          formatDuration={formatDuration}
          formatDate={formatDate}
          formatPhoneNumber={formatPhoneNumber}
        />
      )}
    </div>
  );
};

export default VoiceAICallsTab;