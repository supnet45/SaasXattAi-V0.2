import React, { useState, useEffect } from 'react';
import { X, RefreshCw, Search } from 'lucide-react';
import { usePermissions } from '../context/AuthContext';
import 'bootstrap-icons/font/bootstrap-icons.css';

// Componente LogsDetailModal
const LogsDetailModal = ({ isOpen, onClose, serviceName, logsData, loading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl h-[500px] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">Logs de {serviceName}</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                <p className="text-gray-600">Cargando logs...</p>
              </div>
            </div>
          ) : logsData && logsData.entries && logsData.entries.length > 0 ? (
            <div className="space-y-4">
              {logsData.entries.map((log, index) => (
                <div key={index} className="border-b border-gray-200 pb-2">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-800">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        log.level === 'ERROR'
                          ? 'text-red-600'
                          : log.level === 'WARN'
                          ? 'text-yellow-600'
                          : 'text-green-600'
                      }`}
                    >
                      {log.level}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{log.message}</p>
                  <pre className="text-xs text-gray-500 mt-1">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600">No hay logs disponibles</p>
          )}
        </div>
      </div>
    </div>
  );
};

// Componente DiagnosticsModal
const DiagnosticsModal = ({ isOpen, onClose }) => {
  const [diagnosticsData, setDiagnosticsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [detailedLogs, setDetailedLogs] = useState(null);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const { canViewLogs, canRefreshDiagnostics, canExportReports, role } = usePermissions();


  // ✅ FIX: Solo loggear UNA VEZ cuando el componente se monta o el rol cambia
  useEffect(() => {
    console.log('🔍 [DiagnosticsModal] Permisos del usuario:', {
      role,
      canViewLogs: canViewLogs(),
      canRefreshDiagnostics: canRefreshDiagnostics(),
      canExportReports: canExportReports(),
    });
  }, [role]); // ✅ Solo depender del rol, no de las funciones

  // Fetch diagnostics data
  const fetchDiagnostics = async () => {
    setLoading(true);
    setError(null);
    try {
      // ✅ CORREGIDO: Usar cookies en lugar de localStorage para JWT
      const response = await fetch('/api/diagnostics', {
        credentials: 'include', // ✅ IMPORTANTE: Incluir cookies HttpOnly
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      
      const data = await response.json();
      if (data.success) {
        setDiagnosticsData(data);
      } else {
        setError(data.error || 'Error obteniendo diagnósticos');
      }
    } catch (err) {
      setError('Error conectando con el servidor');
      console.error('Error fetching diagnostics:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch logs detallados de un servicio
  const fetchDetailedLogs = async (serviceName) => {
    if (!canViewLogs()) {
      console.warn('🚫 Usuario no tiene permisos para ver logs detallados');
      return;
    }
    setLoadingLogs(true);
    setSelectedService(serviceName);
    setShowLogsModal(true);
    try {
      // ✅ CORREGIDO: Usar cookies en lugar de localStorage
      const response = await fetch(`/api/diagnostics/${serviceName}/logs`, {
        credentials: 'include', // ✅ IMPORTANTE: Incluir cookies HttpOnly
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      
      const logsData = await response.json();
      if (logsData.success) {
        setDetailedLogs(logsData);
      } else {
        throw new Error(logsData.error || 'Error obteniendo logs');
      }
    } catch (error) {
      console.error('Error fetching detailed logs:', error);
      setDetailedLogs({
        service: serviceName,
        totalEntries: 0,
        entries: [],
        generatedAt: new Date().toISOString(),
        error: error.message,
      });
    } finally {
      setLoadingLogs(false);
    }
  };

  // Export diagnostics data
  const exportDiagnostics = async () => {
    if (!canExportReports()) {
      console.warn('🚫 Usuario no tiene permisos para exportar reportes');
      return;
    }
    try {
      // ✅ CORREGIDO: Usar cookies en lugar de localStorage
      const response = await fetch('/api/diagnostics/export', {
        credentials: 'include', // ✅ IMPORTANTE: Incluir cookies HttpOnly
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'diagnostics_export.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting diagnostics:', error);
      setError('Error exportando datos');
    }
  };

  // Load data when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchDiagnostics();
    }
  }, [isOpen]);

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (showLogsModal) {
          setShowLogsModal(false);
        } else if (isOpen) {
          onClose();
        }
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose, showLogsModal]);

  if (!isOpen) return null;

  return (
    <>
      {/* Modal Principal */}
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl h-[700px] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <i className="bi bi-activity text-2xl text-blue-600"></i>
              <h2 className="text-xl font-semibold text-gray-800">
                Diagnósticos del Sistema
              </h2>
              {diagnosticsData && (
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    diagnosticsData.status === 'healthy'
                      ? 'bg-green-100 text-green-800'
                      : diagnosticsData.status === 'warning'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {diagnosticsData.status === 'healthy'
                    ? 'Saludable'
                    : diagnosticsData.status === 'warning'
                    ? 'Advertencia'
                    : 'Error'}
                </span>
              )}
              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                {role || 'guest'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {canRefreshDiagnostics() && (
                <button
                  onClick={fetchDiagnostics}
                  disabled={loading}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  title="Actualizar diagnósticos (Solo SuperAdmin)"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              )}
              {canExportReports() && (
                <button
                  onClick={exportDiagnostics}
                  className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Exportar reporte"
                >
                  <i className="bi bi-download w-4 h-4"></i>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            {loading && !diagnosticsData ? (
              <LoadingState />
            ) : error ? (
              <ErrorState error={error} onRetry={fetchDiagnostics} />
            ) : diagnosticsData ? (
              <DiagnosticsContent
                data={diagnosticsData}
                onViewLogs={fetchDetailedLogs}
                canViewLogs={canViewLogs()}
              />
            ) : null}
          </div>
          {/* Footer */}
          {diagnosticsData && (
            <div className="p-4 border-t border-gray-100 bg-gray-50 text-sm text-gray-600">
              <div className="flex justify-between items-center">
                <span>Última verificación: {new Date(diagnosticsData.timestamp).toLocaleTimeString()}</span>
                <span>Tiempo de respuesta: {diagnosticsData.responseTime}ms</span>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Modal de Logs Detallados */}
      {showLogsModal && (
        <LogsDetailModal
          isOpen={showLogsModal}
          onClose={() => setShowLogsModal(false)}
          serviceName={selectedService}
          logsData={detailedLogs}
          loading={loadingLogs}
        />
      )}
    </>
  );
};

// Componente DiagnosticsContent
const DiagnosticsContent = ({ data, onViewLogs, canViewLogs }) => {
  // ✅ VALIDACIÓN DEFENSIVA
  if (!data || !data.performance) {
    return (
      <div className="text-center text-gray-500 py-8">
        <p>No hay datos de diagnósticos disponibles</p>
      </div>
    );
  }

  // ✅ FUNCIÓN HELPER para extraer datos con fallback
  const getServiceData = (service, defaultName) => {
    const serviceData = data.performance[service] || data.services[service];
    if (!serviceData) {
      console.warn(`⚠️ [DiagnosticsModal] Servicio ${service} no encontrado en datos`);
      return {
        name: defaultName,
        status: 'error',
        metric: 'No disponible'
      };
    }
    return serviceData;
  };

  return (
    <div className="space-y-6">
      {/* Performance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <PerformanceCard
          name={getServiceData('redis', 'Redis Cache').name}
          status={getServiceData('redis', 'Redis Cache').status}
          metric={getServiceData('redis', 'Redis Cache').metric}
          service="redis"
          onViewLogs={onViewLogs}
          canViewLogs={canViewLogs}
        />
        <PerformanceCard
          name={getServiceData('database', 'Base de Datos').name}
          status={getServiceData('database', 'Base de Datos').status}
          metric={getServiceData('database', 'Base de Datos').metric}
          service="database"
          onViewLogs={onViewLogs}
          canViewLogs={canViewLogs}
        />
        <PerformanceCard
          name={getServiceData('whatsapp', 'WhatsApp').name}
          status={getServiceData('whatsapp', 'WhatsApp').status}
          metric={getServiceData('whatsapp', 'WhatsApp').metric}
          service="whatsapp"
          onViewLogs={onViewLogs}
          canViewLogs={canViewLogs}
        />
        <PerformanceCard
          name={getServiceData('socketio', 'Socket.IO').name}
          status={getServiceData('socketio', 'Socket.IO').status}
          metric={getServiceData('socketio', 'Socket.IO').metric}
          service="socketio"
          onViewLogs={onViewLogs}
          canViewLogs={canViewLogs}
        />
        <PerformanceCard
          name={getServiceData('auth', 'Autenticación').name}
          status={getServiceData('auth', 'Autenticación').status}
          metric={getServiceData('auth', 'Autenticación').metric}
          service="auth"
          onViewLogs={onViewLogs}
          canViewLogs={canViewLogs}
        />
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.services && Object.entries(data.services).map(([key, service]) => (
          <ServiceCard 
            key={key} 
            service={service}
            serviceKey={key}
            onViewLogs={onViewLogs}
            canViewLogs={canViewLogs}
          />
        ))}
      </div>

      {/* System Summary */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Resumen del Sistema</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Servicios verificados:</span>
            <span className="ml-2 font-medium">{data.metadata?.checksExecuted || 0}</span>
          </div>
          <div>
            <span className="text-gray-600">Servicios saludables:</span>
            <span className="ml-2 font-medium text-green-600">{data.metadata?.checksSuccessful || 0}</span>
          </div>
          <div>
            <span className="text-gray-600">Tiempo total:</span>
            <span className="ml-2 font-medium">{data.metadata?.totalResponseTime || 0}ms</span>
          </div>
          <div>
            <span className="text-gray-600">Timestamp:</span>
            <span className="ml-2 font-medium">
              {data.metadata?.timestamp ? new Date(data.metadata.timestamp).toLocaleTimeString() : 'N/A'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Componente PerformanceCard
const PerformanceCard = ({ name, status, metric, service, onViewLogs, canViewLogs }) => {
  const getStatusColors = (status) => {
    switch (status) {
      case 'healthy':
        return {
          cardBg: 'bg-green-50',
          border: 'border-green-200',
          text: 'text-green-800',
          icon: 'text-green-500',
          gradient: 'from-green-400 via-green-500 to-green-400',
          hoverBg: 'group-hover:bg-green-100/50',
        };
      case 'warning':
        return {
          cardBg: 'bg-yellow-50',
          border: 'border-yellow-200',
          text: 'text-yellow-800',
          icon: 'text-yellow-500',
          gradient: 'from-yellow-400 via-yellow-500 to-yellow-400',
          hoverBg: 'group-hover:bg-yellow-100/50',
        };
      case 'error':
        return {
          cardBg: 'bg-red-50',
          border: 'border-red-200',
          text: 'text-red-800',
          icon: 'text-red-500',
          gradient: 'from-red-400 via-red-500 to-red-400',
          hoverBg: 'group-hover:bg-red-100/50',
        };
      default:
        return {
          cardBg: 'bg-gray-50',
          border: 'border-gray-200',
          text: 'text-gray-800',
          icon: 'text-gray-500',
          gradient: 'from-gray-400 via-gray-500 to-gray-400',
          hoverBg: 'group-hover:bg-gray-100/50',
        };
    }
  };

  const colors = getStatusColors(status);
  const iconClass = service === 'redis' ? 'bi-hdd-stack' :
                   service === 'database' ? 'bi-database' :
                   service === 'whatsapp' ? 'bi-whatsapp' :
                   service === 'socketio' ? 'bi-broadcast' :
                   service === 'auth' ? 'bi-shield-lock' : 'bi-gear';

  return (
    <div className="group relative">
      <div
        className={`
          ${colors.cardBg} rounded-lg ${colors.border} border-2 p-6 
          transition-all duration-300 ease-in-out
          transform group-hover:-translate-y-1 group-hover:shadow-lg
          ${colors.hoverBg} h-full
        `}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <i className={`${iconClass} text-3xl ${colors.icon} transition-transform duration-300 group-hover:scale-110`}></i>
            <span className={`font-medium text-sm ${colors.text} transition-colors duration-300`}>{name}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-xl">
              {status === 'healthy' ? <i className="bi bi-check-circle-fill text-green-500"></i> : status === 'warning' ? <i className="bi bi-exclamation-triangle-fill text-yellow-500"></i> : <i className="bi bi-x-circle-fill text-red-500"></i>}
            </div>
            {canViewLogs && (
              <button
                onClick={() => onViewLogs(service)}
                className="p-1 text-gray-400 hover:text-blue-600 hover:bg-white/50 rounded transition-all duration-200 opacity-0 group-hover:opacity-100"
                title="Ver logs detallados (Solo SuperAdmin)"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        <div className={`text-2xl font-bold ${colors.text} transition-colors duration-300`}>
          {metric}
        </div>
        <div className={`absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r ${colors.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-b-lg`}></div>
      </div>
    </div>
  );
};

// Componente ServiceCard
const ServiceCard = ({ service, serviceKey, onViewLogs, canViewLogs }) => {
  const getStatusColors = (status) => {
    switch (status) {
      case 'healthy':
        return {
          cardBg: 'bg-white',
          border: 'border-green-200',
          text: 'text-green-600',
          icon: 'text-green-500',
          gradient: 'from-green-400 via-green-500 to-green-400',
          hoverBg: 'group-hover:bg-green-50/30',
          dot: 'bg-green-500',
        };
      case 'warning':
        return {
          cardBg: 'bg-white',
          border: 'border-yellow-200',
          text: 'text-yellow-600',
          icon: 'text-yellow-500',
          gradient: 'from-yellow-400 via-yellow-500 to-yellow-400',
          hoverBg: 'group-hover:bg-yellow-50/30',
          dot: 'bg-yellow-500',
        };
      case 'error':
        return {
          cardBg: 'bg-white',
          border: 'border-red-200',
          text: 'text-red-600',
          icon: 'text-red-500',
          gradient: 'from-red-400 via-red-500 to-red-400',
          hoverBg: 'group-hover:bg-red-50/30',
          dot: 'bg-red-500',
        };
      default:
        return {
          cardBg: 'bg-white',
          border: 'border-gray-200',
          text: 'text-gray-600',
          icon: 'text-gray-500',
          gradient: 'from-gray-400 via-gray-500 to-gray-400',
          hoverBg: 'group-hover:bg-gray-50/30',
          dot: 'bg-gray-500',
        };
    }
  };

  const colors = getStatusColors(service.status);
  const iconClass = service.icon || 'bi-gear';

  return (
    <div className="group relative">
      <div
        className={`
          ${colors.cardBg} rounded-lg ${colors.border} border-2 p-4 
          transition-all duration-300 ease-in-out
          transform group-hover:-translate-y-1 group-hover:shadow-lg
          ${colors.hoverBg}
        `}
      >
        <div className="flex items-center gap-3 mb-3">
          <i className={`${iconClass} text-2xl ${colors.icon} transition-transform duration-300 group-hover:scale-110`}></i>
          <div className="flex-1">
            <h3 className="font-medium text-gray-800 group-hover:text-gray-900 transition-colors duration-300">
              {service.name}
            </h3>
            <p className={`text-sm ${colors.text} transition-colors duration-300`}>
              {service.message}
            </p>
          </div>
          <div className={`w-3 h-3 rounded-full ${colors.dot} transition-transform duration-300 group-hover:scale-125`} />
        </div>
        {service.details && (
          <div className="text-xs text-gray-600 space-y-1 transition-colors duration-300 group-hover:text-gray-700">
            {Object.entries(service.details).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').toLowerCase()}:</span>
                <span className="font-medium">
                  {typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value}
                </span>
              </div>
            ))}
          </div>
        )}
        {canViewLogs && (
          <button
            onClick={() => onViewLogs(serviceKey)}
            className="mt-2 p-1 text-gray-400 hover:text-blue-600 hover:bg-white/50 rounded transition-all duration-200 opacity-0 group-hover:opacity-100"
            title="Ver logs detallados (Solo SuperAdmin)"
          >
            <Search className="w-4 h-4" />
          </button>
        )}
        <div
          className={`absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r ${colors.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-b-lg`}
        ></div>
      </div>
    </div>
  );
};

// Componentes LoadingState y ErrorState
const LoadingState = () => (
  <div className="flex items-center justify-center h-64">
    <div className="text-center">
      <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
      <p className="text-gray-600">Ejecutando diagnósticos...</p>
    </div>
  </div>
);

const ErrorState = ({ error, onRetry }) => (
  <div className="flex items-center justify-center h-64">
    <div className="text-center">
      <i className="bi bi-exclamation-triangle text-4xl mb-4 text-yellow-500"></i>
      <p className="text-gray-800 mb-4">{error}</p>
      <button
        onClick={onRetry}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        Reintentar
      </button>
    </div>
  </div>
);

// Componente DiagnosticsSidebarItem
export const DiagnosticsSidebarItem = ({ onClick, isActive }) => {
  return (
    <button
      onClick={onClick}
      className={`w-full p-3 rounded-lg transition-colors flex items-center justify-center group relative ${
        isActive
          ? 'bg-blue-100 text-blue-600'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
      }`}
      title="Diagnósticos del Sistema"
    >
      <i className="bi bi-activity w-5 h-5"></i>
      <div className="absolute left-full ml-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
        Diagnósticos
      </div>
    </button>
  );
};

export default DiagnosticsModal;