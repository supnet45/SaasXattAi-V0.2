import React, { useState, useEffect } from 'react';
import { useServiceStatus } from '../context/ServiceStatusContext';
import callsService from '../services/calls.service';
import phoneNumberService from '../services/phoneNumber.service';

const ToolsSection = () => {
    const { whatsappStatus, retellStatus, addNotification } = useServiceStatus();
    const [systemMetrics, setSystemMetrics] = useState({
        totalCalls: 0,
        activeCalls: 0,
        phoneNumbers: 0,
        lastUpdate: null
    });
    const [isLoading, setIsLoading] = useState(true);

    // Cargar métricas del sistema
    const loadSystemMetrics = async () => {
        setIsLoading(true);
        try {
            // Obtener llamadas
            const calls = await callsService.listCalls();
            const activeCalls = calls.filter(call => 
                call.call_status === 'in-progress' || 
                call.call_status === 'ringing'
            ).length;

            // Obtener números telefónicos
            const phoneNumbers = await phoneNumberService.listPhoneNumbers();

            setSystemMetrics({
                totalCalls: calls.length,
                activeCalls,
                phoneNumbers: phoneNumbers.length,
                lastUpdate: new Date()
            });

        } catch (error) {
            console.error('Error cargando métricas:', error);
            addNotification(
                'Error de Sistema',
                'No se pudieron cargar las métricas del sistema',
                'error'
            );
        } finally {
            setIsLoading(false);
        }
    };

    // Test del sistema de notificaciones
    const testNotifications = () => {
        const notifications = [
            { title: 'Prueba de Información', message: 'Esta es una notificación de prueba para verificar el sistema.', type: 'info' },
            { title: 'WhatsApp Conectado', message: 'Simulando conexión exitosa de WhatsApp.', type: 'success' },
            { title: 'Advertencia', message: 'Esta es una notificación de advertencia.', type: 'warning' },
            { title: 'Error Simulado', message: 'Esta es una notificación de error para pruebas.', type: 'error' }
        ];

        notifications.forEach((notif, index) => {
            setTimeout(() => {
                addNotification(notif.title, notif.message, notif.type);
            }, index * 1000);
        });
    };

    useEffect(() => {
        loadSystemMetrics();
        
        // Recargar métricas cada 60 segundos
        const interval = setInterval(loadSystemMetrics, 60000);
        return () => clearInterval(interval);
    }, []);

    const getStatusIcon = (status) => {
        switch (status) {
            case 'connected':
            case 'ready':
                return { icon: 'bi-check-circle-fill', color: 'text-green-500' };
            case 'connecting':
            case 'loading':
                return { icon: 'bi-clock-fill', color: 'text-yellow-500' };
            case 'disconnected':
            case 'error':
            default:
                return { icon: 'bi-x-circle-fill', color: 'text-red-500' };
        }
    };

    const formatLastUpdate = (date) => {
        if (!date) return 'Nunca';
        return date.toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        });
    };

    return (
        <div className="space-y-6">
            {/* Header de Herramientas */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-bold text-gray-900">🔧 Herramientas del Sistema</h2>
                    <button
                        onClick={loadSystemMetrics}
                        disabled={isLoading}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                            isLoading 
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                                : 'bg-blue-100 text-blue-600 hover:bg-blue-200'
                        }`}
                    >
                        <i className={`bi bi-arrow-clockwise ${isLoading ? 'animate-spin' : ''}`}></i>
                        <span>{isLoading ? 'Cargando...' : 'Actualizar'}</span>
                    </button>
                </div>
                <p className="text-gray-600">
                    Monitoreo en tiempo real y herramientas administrativas para el sistema SaaS X TAI
                </p>
            </div>

            {/* Métricas del Sistema - SOLO 3 COLUMNAS */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Estado de Servicios */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Estado de Servicios</h3>
                        <i className="bi bi-diagram-3 text-blue-500 text-xl"></i>
                    </div>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">WhatsApp</span>
                            <div className="flex items-center space-x-1">
                                <i className={`bi ${getStatusIcon(whatsappStatus).icon} ${getStatusIcon(whatsappStatus).color}`}></i>
                                <span className="text-sm font-medium capitalize">{whatsappStatus}</span>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Retell.ai</span>
                            <div className="flex items-center space-x-1">
                                <i className={`bi ${getStatusIcon(retellStatus).icon} ${getStatusIcon(retellStatus).color}`}></i>
                                <span className="text-sm font-medium capitalize">{retellStatus}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Métricas de Llamadas */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Llamadas</h3>
                        <i className="bi bi-telephone text-green-500 text-xl"></i>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <span className="text-2xl font-bold text-gray-900">{systemMetrics.totalCalls}</span>
                            <span className="text-sm text-gray-500">Total</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-lg font-semibold text-green-600">{systemMetrics.activeCalls}</span>
                            <span className="text-sm text-gray-500">Activas</span>
                        </div>
                    </div>
                </div>

                {/* Números Telefónicos */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Números</h3>
                        <i className="bi bi-phone text-purple-500 text-xl"></i>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <span className="text-2xl font-bold text-gray-900">{systemMetrics.phoneNumbers}</span>
                            <span className="text-sm text-gray-500">Configurados</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Herramientas Administrativas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Sistema de Notificaciones */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Sistema de Notificaciones</h3>
                    <p className="text-gray-600 mb-4">
                        Prueba el sistema de notificaciones en tiempo real para verificar el funcionamiento.
                    </p>
                    <button
                        onClick={testNotifications}
                        className="w-full bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        <i className="bi bi-bell mr-2"></i>
                        Probar Notificaciones
                    </button>
                </div>

                {/* Información del Sistema */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Información del Sistema</h3>
                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Última Actualización:</span>
                            <span className="font-medium">{formatLastUpdate(systemMetrics.lastUpdate)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Cache de Llamadas:</span>
                            <span className="font-medium">
                                {callsService.getCacheInfo().isValid ? 'Válido' : 'Expirado'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Versión:</span>
                            <span className="font-medium">v1.0.0</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ToolsSection;
