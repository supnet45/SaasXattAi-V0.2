// =================================================================== 
// N8N TOGGLE CARD - Card ON/OFF para pestaña Conexión
// frontend/components/N8nToggleCard.jsx
// ===================================================================

import React, { useState } from 'react';
import { useN8n } from '../context/N8nContext';

const N8nToggleCard = () => {
  const {
    webhookConfig,
    isConfigured,
    isEnabled,
    isConnected,
    connectionStatus,
    lastActivity,
    isLoading,
    error,
    hasError,
    toggleWebhook,
    testConnection,
    configureWebhook,
    clearError
  } = useN8n();

  const [isToggling, setIsToggling] = useState(false);
  
  // ✅ NUEVO: Estados para configuración de webhook
  const [webhookUrl, setWebhookUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  /**
   * ✅ NUEVO: Validar formato de URL
   */
  const isValidUrl = (url) => {
    try {
      const urlObj = new URL(url);
      return ['http:', 'https:'].includes(urlObj.protocol);
    } catch {
      return false;
    }
  };

  /**
   * ✅ NUEVO: Guardar webhook URL
   */
  const handleSaveWebhook = async () => {
    if (!webhookUrl.trim() || !isValidUrl(webhookUrl)) {
      return;
    }

    setIsSaving(true);
    clearError();

    try {
      await configureWebhook(webhookUrl.trim());
      setWebhookUrl(''); // Limpiar input después de guardar
      console.log('✅ [N8nToggleCard] Webhook configurado exitosamente');
    } catch (error) {
      console.error('❌ [N8nToggleCard] Error configurando webhook:', error);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Manejar toggle ON/OFF
   */
  const handleToggle = async () => {
    if (!isConfigured) {
      console.warn('⚠️ [N8nToggleCard] Webhook no configurado');
      return;
    }

    setIsToggling(true);
    clearError();

    try {
      await toggleWebhook(!isEnabled);
      console.log(`✅ [N8nToggleCard] Toggle ${!isEnabled ? 'ON' : 'OFF'} exitoso`);
    } catch (error) {
      console.error('❌ [N8nToggleCard] Error en toggle:', error);
    } finally {
      setIsToggling(false);
    }
  };

  /**
   * Probar conexión manualmente
   */
  const handleTestConnection = async () => {
    if (!isConfigured || !isEnabled) {
      return;
    }

    try {
      await testConnection();
      console.log('✅ [N8nToggleCard] Test de conexión ejecutado');
    } catch (error) {
      console.error('❌ [N8nToggleCard] Error en test:', error);
    }
  };

  /**
   * Obtener estado visual del componente
   */
  const getStatusConfig = () => {
    if (!isConfigured) {
      return {
        status: 'not_configured',
        color: 'gray',
        bgColor: 'bg-gray-50',
        borderColor: 'border-gray-200',
        textColor: 'text-gray-700',
        dotColor: 'bg-gray-400',
        message: 'Webhook no configurado',
        description: 'Configure el webhook para comenzar'
      };
    }

    if (hasError) {
      return {
        status: 'error',
        color: 'red',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-700',
        dotColor: 'bg-red-500',
        message: 'Error de conexión',
        description: error || 'Error desconocido'
      };
    }

    if (isLoading || isToggling || connectionStatus === 'connecting') {
      return {
        status: 'loading',
        color: 'blue',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        textColor: 'text-blue-700',
        dotColor: 'bg-blue-500',
        message: 'Conectando...',
        description: 'Verificando estado del webhook'
      };
    }

    if (isEnabled && isConnected) {
      return {
        status: 'connected',
        color: 'green',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        textColor: 'text-green-700',
        dotColor: 'bg-green-500',
        message: 'Asistente Activo',
        description: 'Los mensajes se responden automáticamente'
      };
    }

    if (isConfigured && !isEnabled) {
      return {
        status: 'configured',
        color: 'yellow',
        bgColor: 'bg-yellow-50',
        borderColor: 'border-yellow-200',
        textColor: 'text-yellow-700',
        dotColor: 'bg-yellow-500',
        message: 'Asistente Desactivado',
        description: 'Active para que responda automáticamente'
      };
    }

    return {
      status: 'unknown',
      color: 'gray',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      textColor: 'text-gray-700',
      dotColor: 'bg-gray-400',
      message: 'Estado desconocido',
      description: 'Verifique la configuración'
    };
  };

  /**
   * Formatear timestamp para mostrar
   */
  const formatLastActivity = () => {
    if (!lastActivity) return 'Sin actividad reciente';

    const now = new Date();
    const activityTime = new Date(lastActivity.timestamp);
    const diffMs = now - activityTime;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffMins < 1) return 'Hace un momento';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours}h`;
    return activityTime.toLocaleDateString();
  };

  const statusConfig = getStatusConfig();

  return (
    <div className={`
      relative rounded-lg border-2 p-6 transition-all duration-300
      ${statusConfig.bgColor} ${statusConfig.borderColor}
      hover:shadow-md
    `}>
      
      {/* Header con título y estado */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="p-2 bg-white rounded-lg shadow-sm">
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            {/* Dot indicator */}
            <div className={`absolute -top-1 -right-1 w-4 h-4 ${statusConfig.dotColor} rounded-full border-2 border-white
              ${isLoading || isToggling ? 'animate-pulse' : ''}
            `} />
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Asistente IA</h3>
            <p className={`text-sm ${statusConfig.textColor}`}>
              {statusConfig.message}
            </p>
          </div>
        </div>

        {/* Toggle Switch */}
        {isConfigured && (
          <div className="flex items-center space-x-3">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only"
                checked={isEnabled}
                onChange={handleToggle}
                disabled={isLoading || isToggling}
              />
              <div className={`
                w-14 h-8 rounded-full transition-colors duration-300 ease-in-out
                ${isEnabled ? 'bg-green-500' : 'bg-gray-300'}
                ${(isLoading || isToggling) ? 'opacity-50 cursor-not-allowed' : ''}
              `}>
                <div className={`
                  w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ease-in-out
                  ${isEnabled ? 'translate-x-6' : 'translate-x-1'}
                  mt-1
                `} />
              </div>
              
              {/* Loading spinner overlay */}
              {(isLoading || isToggling) && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                </div>
              )}
            </label>

            <div className="text-xs font-medium">
              <div className={`${isEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                {isEnabled ? 'ON' : 'OFF'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Descripción del estado */}
      <div className="mb-4">
        <p className="text-sm text-gray-600">
          {statusConfig.description}
        </p>
      </div>

      {/* Información adicional */}
      <div className="space-y-2">
        {/* Última actividad */}
        <div className="flex justify-between items-center text-xs text-gray-500">
          <span>Última actividad:</span>
          <span className="font-medium">{formatLastActivity()}</span>
        </div>

        {/* Response time si está disponible */}
        {lastActivity?.responseTime && (
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>Tiempo de respuesta:</span>
            <span className="font-medium">{lastActivity.responseTime}ms</span>
          </div>
        )}

        {/* Botón de test si está habilitado */}
        {isConfigured && isEnabled && (
          <div className="pt-3">
            <button
              onClick={handleTestConnection}
              disabled={isLoading}
              className="w-full px-3 py-2 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Probando...' : 'Probar Conexión'}
            </button>
          </div>
        )}
      </div>

      {/* ✅ NUEVO: Campo para configurar webhook URL */}
      <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-md">
        <div className="flex items-center space-x-2 mb-3">
          <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
          <h4 className="text-sm font-medium text-gray-800">Configurar Webhook</h4>
        </div>

        {/* URL actual (si existe) */}
        {webhookConfig?.webhookUrl && webhookConfig.webhookUrl !== '***configured***' && (
          <div className="mb-3 p-2 bg-white border border-gray-200 rounded text-xs">
            <span className="text-gray-600">URL actual: </span>
            <span className="font-mono text-gray-800">{webhookConfig.webhookUrl}</span>
          </div>
        )}

        {webhookConfig?.webhookUrl === '***configured***' && (
          <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded text-xs">
            <span className="text-green-700">✅ Webhook configurado</span>
          </div>
        )}

        {/* Input para nueva URL */}
        <div className="space-y-3">
          <div>
            <input
              type="url"
              placeholder="https://webhook.site/..."
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              disabled={isSaving}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>
          
          <div className="flex space-x-2">
            <button
              onClick={handleSaveWebhook}
              disabled={!webhookUrl.trim() || isSaving || !isValidUrl(webhookUrl)}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-blue-600 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {isSaving ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Guardando...</span>
                </div>
              ) : (
                'Guardar'
              )}
            </button>
            
            {webhookUrl && (
              <button
                onClick={() => setWebhookUrl('')}
                disabled={isSaving}
                className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Validación visual */}
          {webhookUrl && !isValidUrl(webhookUrl) && (
            <div className="text-xs text-red-600">
              ⚠️ URL inválida. Debe comenzar con http:// o https://
            </div>
          )}
        </div>
      </div>

      {/* Error message si existe */}
      {hasError && error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-200 rounded-md">
          <p className="text-xs text-red-700">{error}</p>
          <button
            onClick={clearError}
            className="mt-1 text-xs text-red-600 hover:text-red-800 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Mensaje de no configurado */}
      {!isConfigured && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
          <p className="text-xs text-blue-700">
            Configure el webhook N8N para activar el asistente inteligente.
          </p>
        </div>
      )}
    </div>
  );
};

export default N8nToggleCard;