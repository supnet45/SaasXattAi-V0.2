import React, { useState, useEffect } from 'react';
import { useWhatsApp } from '../context/WhatsAppContext';
import { AlertCircle } from 'react-feather';

// ✅ Agregar estos componentes aquí:
const Skeleton = ({ className }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${className}`}></div>
);

const RefreshCw = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const User = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const CheckCircle = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const Phone = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
          d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
);

const WhatsAppProfile = () => {
  const { status, isReady, sessionId } = useWhatsApp();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [imgError, setImgError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    setImgError(false);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/sessions/${sessionId}/profile`, {
        credentials: 'include' // ✅ Necesario para enviar cookies
      });
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();
      setProfile(data.data !== undefined ? data.data : data);
    } catch (err) {
      // Si es error 500, reintentar hasta 3 veces con delay
      if (err.message.includes('500') && retryCount < 3) {
        setTimeout(() => setRetryCount(retryCount + 1), 1200 * (retryCount + 1));
      } else {
        setError(err.message || 'No se pudo cargar el perfil');
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "CONNECTED" && isReady) {
      fetchProfile();
    }
    if (status !== "CONNECTED") {
      setProfile(null);
      setRetryCount(0);
    }
    // eslint-disable-next-line
  }, [status, isReady, retryCount]);

  // ✅ Si el estado principal está cargando o no está conectado, mostrar el estado correspondiente.
  // Esto mejora la experiencia del usuario durante la conexión inicial.
  if (loading) {
    return (
      <div className="p-4">
        <div className="flex items-center space-x-3">
          <Skeleton className="w-12 h-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600 mb-2">{error}</p>
          <button
            onClick={fetchProfile}
            disabled={status !== 'CONNECTED'}
            className="text-xs bg-red-50 text-red-700 px-2 py-1 rounded hover:bg-red-100 disabled:opacity-50"
          >
            <RefreshCw className="w-3 h-3 inline mr-1" />
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-4 text-gray-500 flex items-center">
        <AlertCircle className="w-4 h-4 mr-2" />
        No hay datos de perfil disponibles
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-500 to-teal-400 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-white font-medium text-lg">Perfil de WhatsApp</h2>
          <div className="flex items-center bg-white/10 px-2 py-1 rounded-full">
            <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
            <span className="text-white text-xs font-medium">Conectado</span>
          </div>
        </div>
      </div>
      
      <div className="p-5">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-3">
            {profile && profile.profilePicUrl && !imgError ? (
              <img
                src={profile.profilePicUrl}
                alt="Perfil"
                className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
                onError={() => {
                  console.log("📋 [PROFILE] Error al cargar la imagen de perfil, mostrando fallback.");
                  setImgError(true);
                }}
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center shadow-md">
                <User className="w-8 h-8 text-gray-500" />
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 bg-green-500 rounded-full p-1 border-2 border-white">
              <CheckCircle className="w-4 h-4 text-white" />
            </div>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-800 mt-2">
            {profile?.pushname || profile?.name || 'Sin nombre'}
          </h3>
          <p className="text-gray-500 text-sm flex items-center">
            <Phone className="w-3.5 h-3.5 mr-1" />
            {profile?.number || profile?.phoneNumber || 'Sin número'}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <i className="bi bi-chat-dots text-blue-500 text-lg"></i>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estado de la sesión</p>
                <p className="text-sm font-medium">Activo</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500">Última conexión</p>
              <p className="text-sm font-medium">Hace 5 min</p>
            </div>
          </div>

          <div className="flex justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg mr-3">
                <i className="bi bi-check-circle text-green-500 text-lg"></i>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estado de la cuenta</p>
                <p className="text-sm font-medium">Verificada</p>
              </div>
            </div>
            <button
              onClick={fetchProfile}
              disabled={status !== 'CONNECTED' || loading}
              className="text-sm text-teal-600 hover:text-teal-700 font-medium disabled:opacity-50 flex items-center"
            >
              {loading ? (
                <>
                  <i className="bi bi-arrow-clockwise animate-spin mr-2 text-teal-500"></i>
                  Actualizando...
                </>
              ) : (
                <>
                  <i className="bi bi-arrow-clockwise mr-1"></i>
                  Actualizar
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppProfile;