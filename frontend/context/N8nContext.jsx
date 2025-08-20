// =================================================================== 
// N8N CONTEXT - Estado global para gestión de webhooks N8N
// frontend/context/N8nContext.jsx
// ===================================================================

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';

// Crear el contexto
const N8nContext = createContext();

// Hook personalizado para usar el contexto
export const useN8n = () => {
  const context = useContext(N8nContext);
  if (!context) {
    throw new Error('useN8n debe ser usado dentro de N8nProvider');
  }
  return context;
};

// Provider del contexto N8N
export const N8nProvider = ({ children }) => {
  // Estados principales
  const [webhookConfig, setWebhookConfig] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // disconnected, connecting, connected, error
  const [lastActivity, setLastActivity] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Estados para diagnósticos
  const [diagnostics, setDiagnostics] = useState({
    lastTest: null,
    responseTime: null,
    errorCount: 0,
    successCount: 0
  });
  
  // Hook de autenticación
  const { user, isAuthenticated } = useAuth();

  /**
   * ✅ MODIFICADO: Configurar webhook URL - Adaptado a nuevas respuestas
   */
  const configureWebhook = useCallback(async (webhookUrl, settings = {}) => {
    if (!isAuthenticated) {
      throw new Error('Usuario no autenticado');
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/n8n/configure', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          webhookUrl,
          ...settings
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error configurando webhook');
      }

      // ✅ ACTUALIZADO: Parsing de nueva estructura de respuesta
      setWebhookConfig({
        webhookUrl: '***configured***', // No mostrar URL completa
        enabled: data.data.enabled,
        configured: data.data.configured,
        userId: data.data.userId,
        tenantId: data.data.tenantId,
        configuredAt: data.data.configuredAt
      });

      setConnectionStatus(data.data.enabled ? 'connected' : 'disconnected');

      console.log('✅ [N8nContext] Webhook configurado exitosamente');
      return data;

    } catch (error) {
      console.error('❌ [N8nContext] Error configurando webhook:', error);
      setError(error.message);
      setConnectionStatus('error');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  /**
   * Toggle ON/OFF del webhook
   */
  const toggleWebhook = useCallback(async (enabled) => {
    if (!isAuthenticated) {
      throw new Error('Usuario no autenticado');
    }

    setIsLoading(true);
    setError(null);
    setConnectionStatus('connecting');

    try {
      const response = await fetch('/api/n8n/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ enabled })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error en toggle webhook');
      }

      // Actualizar estado
      if (webhookConfig) {
        setWebhookConfig(prev => ({
          ...prev,
          enabled: data.data.enabled
        }));
      }

      setConnectionStatus(data.data.enabled ? 'connected' : 'disconnected');
      setLastActivity({
        action: enabled ? 'activated' : 'deactivated',
        timestamp: data.data.lastUpdated,
        status: 'success'
      });

      console.log(`✅ [N8nContext] Webhook ${enabled ? 'activado' : 'desactivado'} exitosamente`);
      return data;

    } catch (error) {
      console.error('❌ [N8nContext] Error en toggle:', error);
      setError(error.message);
      setConnectionStatus('error');
      setLastActivity({
        action: enabled ? 'activation_failed' : 'deactivation_failed',
        timestamp: new Date().toISOString(),
        status: 'error',
        error: error.message
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, webhookConfig]);

  /**
   * Probar conectividad del webhook
   */
  const testConnection = useCallback(async () => {
    if (!isAuthenticated) {
      throw new Error('Usuario no autenticado');
    }

    setIsLoading(true);
    setError(null);

    try {
      const startTime = Date.now();
      
      const response = await fetch('/api/n8n/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      const data = await response.json();
      const responseTime = Date.now() - startTime;

      if (!response.ok) {
        throw new Error(data.error || 'Error probando conectividad');
      }

      // Actualizar diagnósticos
      setDiagnostics(prev => ({
        ...prev,
        lastTest: {
          timestamp: data.data.timestamp,
          success: data.success,
          responseTime: data.data.responseTime || responseTime,
          status: data.data.status
        },
        responseTime: data.data.responseTime || responseTime,
        successCount: data.success ? prev.successCount + 1 : prev.successCount,
        errorCount: data.success ? prev.errorCount : prev.errorCount + 1
      }));

      setLastActivity({
        action: 'connection_test',
        timestamp: data.data.timestamp,
        status: data.success ? 'success' : 'error',
        responseTime: data.data.responseTime || responseTime
      });

      console.log('✅ [N8nContext] Test de conectividad completado:', data.success ? 'exitoso' : 'fallido');
      return data;

    } catch (error) {
      console.error('❌ [N8nContext] Error en test de conectividad:', error);
      setError(error.message);
      
      setDiagnostics(prev => ({
        ...prev,
        lastTest: {
          timestamp: new Date().toISOString(),
          success: false,
          error: error.message
        },
        errorCount: prev.errorCount + 1
      }));

      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  /**
   * ✅ MODIFICADO: Obtener estado actual del webhook - Adaptado a nueva estructura
   */
  const getStatus = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    try {
      const response = await fetch('/api/n8n/status', {
        method: 'GET',
        credentials: 'include'
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const status = data.data;
        
        // ✅ ACTUALIZADO: Parsing de nueva estructura de respuesta
        setWebhookConfig({
          webhookUrl: status.webhookUrl, // Ya viene como '***configured***' o null
          enabled: status.enabled,
          configured: status.configured,
          userId: status.userId,
          tenantId: status.tenantId,
          lastUpdated: status.lastUpdated,
          error: status.error
        });

        // ✅ ACTUALIZADO: Lógica de connectionStatus simplificada
        if (status.error) {
          setConnectionStatus('error');
          setError(status.error);
        } else if (!status.configured) {
          setConnectionStatus('not_configured');
        } else {
          setConnectionStatus(status.enabled ? 'connected' : 'disconnected');
        }

        // ✅ MANTENIDO: lastActivity (puede estar vacío en nueva implementación)
        if (status.lastActivity) {
          setLastActivity({
            action: status.lastActivity.event || status.lastActivity.action,
            timestamp: status.lastActivity.timestamp,
            status: status.lastActivity.status,
            responseTime: status.lastActivity.responseTime
          });
        }

        console.log('✅ [N8nContext] Estado obtenido exitosamente');
      }

    } catch (error) {
      console.error('❌ [N8nContext] Error obteniendo estado:', error);
      setError(error.message);
    }
  }, [isAuthenticated]);

  /**
   * Resetear configuración
   */
  const resetConfiguration = useCallback(() => {
    setWebhookConfig(null);
    setConnectionStatus('disconnected');
    setLastActivity(null);
    setError(null);
    setDiagnostics({
      lastTest: null,
      responseTime: null,
      errorCount: 0,
      successCount: 0
    });
    console.log('🔄 [N8nContext] Configuración reseteada');
  }, []);

  /**
   * Cargar estado inicial cuando el usuario se autentica
   */
  useEffect(() => {
    if (isAuthenticated && user) {
      console.log('🔄 [N8nContext] Usuario autenticado, cargando estado N8N...');
      getStatus();
    } else {
      resetConfiguration();
    }
  }, [isAuthenticated, user, getStatus, resetConfiguration]);

  /**
   * Funciones helper para estados
   */
  const isConfigured = webhookConfig !== null;
  const isEnabled = webhookConfig?.enabled || false;
  const isConnected = connectionStatus === 'connected';
  const hasError = error !== null || connectionStatus === 'error';

  // Valor del contexto
  const value = {
    // Estados principales
    webhookConfig,
    connectionStatus,
    lastActivity,
    isLoading,
    error,
    diagnostics,
    
    // Estados helper
    isConfigured,
    isEnabled,
    isConnected,
    hasError,
    
    // Acciones
    configureWebhook,
    toggleWebhook,
    testConnection,
    getStatus,
    resetConfiguration,
    
    // Limpiar error
    clearError: () => setError(null)
  };

  return (
    <N8nContext.Provider value={value}>
      {children}
    </N8nContext.Provider>
  );
};

export default N8nContext;