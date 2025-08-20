import React from 'react';
import { useWhatsApp } from '../context/WhatsAppContext';

const WhatsAppQRCode = () => {
  const { 
    // Asumimos que el contexto ahora provee un estado unificado y más limpio
    status, // p.ej. 'LOADING', 'DISCONNECTED', 'AWAITING_QR', 'SHOWING_QR', 'CONNECTED', 'ERROR'
    sessionId,
    qrCode,
    errorMessage,
    requestNewQR,
    logout, // Asumimos que el contexto también provee una función de logout
    socketConnected,
  } = useWhatsApp();

  if (status === 'LOADING') {
    return (
      <div className="group relative bg-white rounded-lg shadow-sm p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 via-blue-500 to-blue-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        <h3 className="text-lg font-medium mb-4 text-gray-800">Estado de WhatsApp</h3>
        <div className="flex flex-col items-center justify-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <p className="mt-4 text-gray-600">Verificando estado...</p>
        </div>
      </div>
    );
  }

  if (status === 'CONNECTED') {
    return (
      <div className="group relative bg-white rounded-lg shadow-sm p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 via-green-500 to-green-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        <h3 className="text-lg font-medium mb-4 text-gray-800">WhatsApp Business</h3>
        <div className="bg-green-50/50 border border-green-100 rounded-lg p-4 flex items-start transition-colors duration-300 group-hover:bg-green-50">
          <div className="flex-shrink-0">
            <i className="bi bi-check-circle text-green-400 text-xl"></i>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-green-800">WhatsApp Conectado</h3>
            <p className="mt-2 text-sm text-green-700">
              Tu cuenta de WhatsApp Business está correctamente vinculada y lista para usar.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ✅ Lógica de renderizado simplificada para estados "no conectados"
  const renderDisconnectedContent = () => {
    if (!socketConnected) {
      return <p className="text-gray-500 text-sm">Conectando al servidor...</p>;
    }
    return (
      <>
        <p className="text-gray-600 mb-4 text-center">
          La sesión de WhatsApp está desconectada.
        </p>
        <button onClick={requestNewQR} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
          Vincular con Código QR
        </button>
      </>
    );
  };

  return (
    <div className="group relative bg-white rounded-lg shadow-sm p-6 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 via-blue-500 to-blue-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      <h3 className="text-lg font-medium mb-4 text-gray-800">Vincular WhatsApp Business</h3>
      
      {/* ✅ Info de estado */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg text-xs text-gray-600 border border-gray-100 transition-colors duration-300 group-hover:bg-gray-50/80">
        <strong>Estado:</strong> <span className="font-mono bg-gray-200 px-1 rounded">{status}</span> | 
        <strong> Sesión:</strong> {sessionId || 'cargando...'} |
        <strong> Socket:</strong> <span className={socketConnected ? 'text-green-600 font-bold' : 'text-red-600'}>{socketConnected ? 'Conectado' : 'Desconectado'}</span>
      </div>
      
      {status === 'AWAITING_QR' && (
        <div className="flex flex-col items-center justify-center py-8 px-4 bg-blue-50/30 rounded-lg transition-colors duration-300 group-hover:bg-blue-50/50">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 group-hover:border-blue-600 transition-colors duration-300"></div>
          <p className="mt-4 text-gray-700 transition-colors duration-300 group-hover:text-gray-800">Esperando código QR del backend...</p>
          <p className="mt-2 text-xs text-gray-600 transition-colors duration-300">
            Socket conectado: {socketConnected ? '✅' : '❌'}
          </p>
        </div>
      )}
      
      {status === 'ERROR' && (
        <div className="bg-red-50/80 border border-red-100 p-4 rounded-lg mb-4 transition-all duration-300 group-hover:bg-red-50 group-hover:border-red-200">
          <div className="flex">
            <div className="flex-shrink-0">
              <i className="bi bi-x-circle text-red-400 group-hover:text-red-500 transition-colors duration-300 text-lg"></i>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800 group-hover:text-red-900 transition-colors duration-300">Error</h3>
              <p className="text-sm text-red-700 mt-2 group-hover:text-red-800 transition-colors duration-300">
                {errorMessage || 'Ha ocurrido un error inesperado.'}
              </p>
              <button
                type="button"
                onClick={requestNewQR}
                disabled={!socketConnected}
                className="mt-4 inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 disabled:opacity-50 transition-colors duration-300"
              >
                Reintentar
              </button>
            </div>
          </div>
        </div>
      )}
      
      {status === 'SHOWING_QR' && (
        <>
          {qrCode ? (
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 border border-gray-100 rounded-lg shadow-inner transition-all duration-300 group-hover:shadow-sm group-hover:border-blue-100">
                <img 
                  src={qrCode} 
                  alt="Código QR" 
                  className="w-64 h-64 transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <p className="mt-4 text-sm text-gray-600 text-center">
                Escanea el código QR con tu teléfono
              </p>
              <button
                onClick={requestNewQR}
                disabled={!socketConnected}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                Regenerar QR
              </button>
            </div>
          ) : (
            <p>Recibido evento de QR, pero no hay imagen. Esto no debería ocurrir.</p>
          )}
        </>
      )}

      {['DISCONNECTED'].includes(status) && (
        <div className="flex flex-col items-center justify-center py-8">
          {renderDisconnectedContent()}
        </div>
      )}
      
      <div className="mt-6 bg-blue-50 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <i className="bi bi-info-circle text-blue-400 text-lg"></i>
          </div>
          <div className="ml-3 flex-1 md:flex md:justify-between">
            <p className="text-sm text-blue-700">
              Para vincular tu WhatsApp Business, escanea el código QR usando la aplicación de WhatsApp en tu teléfono.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppQRCode;