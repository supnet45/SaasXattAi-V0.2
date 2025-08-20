import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const ServiceStatusContext = createContext();

export const useServiceStatus = () => {
  const context = useContext(ServiceStatusContext);
  if (!context) {
    throw new Error('useServiceStatus must be used within a ServiceStatusProvider');
  }
  return context;
};

export const ServiceStatusProvider = ({ children }) => {
  const [whatsappStatus, setWhatsappStatus] = useState('disconnected');
  const [retellStatus, setRetellStatus] = useState('disconnected');
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // Función para agregar notificaciones
  const addNotification = (title, message, type = 'info', duration = 5000) => {
    const id = Date.now() + Math.random();
    const notification = { id, title, message, type, duration };
    setNotifications(prev => [...prev, notification]);
  };

  // Función para eliminar notificaciones
  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Función para manejar cambios de estado de WhatsApp
  const handleWhatsAppStatusChange = (newStatus, oldStatus) => {
    if (oldStatus && oldStatus !== newStatus) {
      switch (newStatus) {
        case 'ready':
          addNotification(
            'WhatsApp Conectado',
            'Tu WhatsApp Business está ahora conectado y listo para recibir mensajes.',
            'success'
          );
          break;
        case 'connecting':
          addNotification(
            'WhatsApp Conectando',
            'Conectando a WhatsApp Business...',
            'info',
            3000
          );
          break;
        case 'authenticated':
          addNotification(
            'WhatsApp Autenticado',
            'Autenticación exitosa. Finalizando conexión...',
            'info',
            3000
          );
          break;
        case 'disconnected':
          // Solo mostrar notificación si venía de un estado conectado
          if (oldStatus === 'ready' || oldStatus === 'connecting' || oldStatus === 'authenticated') {
            addNotification(
              'WhatsApp Desconectado',
              'Tu WhatsApp Business se ha desconectado. Verifica tu conexión.',
              'warning'
            );
          }
          break;
        case 'error':
          addNotification(
            'Error en WhatsApp',
            'Error en el servicio de WhatsApp. Intenta reconectar.',
            'error'
          );
          break;
      }
    }
  };

  // Función para manejar cambios de estado de Retell.ai
  const handleRetellStatusChange = (newStatus, oldStatus) => {
    if (oldStatus && oldStatus !== newStatus) {
      switch (newStatus) {
        case 'connected':
          addNotification(
            'Voz IA Conectada',
            'El servicio de voz artificial está funcionando correctamente.',
            'success'
          );
          break;
        case 'disconnected':
          addNotification(
            'Voz IA Desconectada',
            'El servicio de voz artificial no está disponible.',
            'warning'
          );
          break;
        case 'error':
          addNotification(
            'Error en Voz IA',
            'Ha ocurrido un error con el servicio de voz artificial.',
            'error'
          );
          break;
      }
    }
  };
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    
    // Conectar al WebSocket principal (sin namespace específico)
    const newSocket = io(apiUrl, {
      transports: ['websocket', 'polling'],
    });

    setSocket(newSocket);

    // Polling periódico para estado de WhatsApp (en lugar de WebSocket duplicado)
    const checkWhatsAppStatus = async () => {
      try {
        const response = await fetch(`${apiUrl}/api/whatsapp/status`);
        const data = await response.json();
        // Usar la estructura oficial del controlador rediseñado
        const newStatus = data.state || 'disconnected';
        
        setWhatsappStatus(prevStatus => {
          if (prevStatus !== newStatus) {
            handleWhatsAppStatusChange(newStatus, prevStatus);
          }
          return newStatus;
        });
      } catch (error) {
        console.warn('Error al verificar estado de WhatsApp:', error.message);
        setWhatsappStatus(prevStatus => {
          if (prevStatus !== 'disconnected') {
            handleWhatsAppStatusChange('disconnected', prevStatus);
          }
          return 'disconnected';
        });
      }
    };

    // Verificar estado inicial
    checkWhatsAppStatus();
    
    // Polling cada 5 segundos para monitorear estado
    const whatsappStatusInterval = setInterval(checkWhatsAppStatus, 5000);

    // Función para verificar estado inicial
    const checkInitialStatus = async () => {
      try {
        // Verificar WhatsApp
        const whatsappResponse = await fetch(`${apiUrl}/api/whatsapp/status`);
        if (whatsappResponse.ok) {
          const whatsappData = await whatsappResponse.json();
          // Usar estructura oficial del controlador rediseñado
          const initialWhatsappStatus = whatsappData.state || 'disconnected';
          setWhatsappStatus(initialWhatsappStatus);
        }

        // Verificar Retell.ai
        const retellResponse = await fetch(`${apiUrl}/retell/agents`);
        const initialRetellStatus = retellResponse.ok ? 'connected' : 'disconnected';
        setRetellStatus(initialRetellStatus);
      } catch (error) {
        console.error('Error verificando estado inicial:', error);
        setWhatsappStatus('disconnected');
        setRetellStatus('disconnected');
      }
    };

    checkInitialStatus();    // Verificar Retell.ai periódicamente (no tiene WebSocket)
    // Incrementamos el intervalo y agregamos backoff en errores
    let retellErrorCount = 0;
    const maxRetellErrors = 3;
    
    const checkRetellStatus = async () => {
      try {
        const response = await fetch(`${apiUrl}/retell/agents`);
        const newStatus = response.ok ? 'connected' : 'disconnected';
        
        // Reset error count en éxito
        if (response.ok) {
          retellErrorCount = 0;
        }
        
        setRetellStatus(prevStatus => {
          handleRetellStatusChange(newStatus, prevStatus);
          return newStatus;
        });
      } catch (error) {
        retellErrorCount++;
        console.warn(`Error verificando Retell.ai (${retellErrorCount}/${maxRetellErrors}):`, error.message);
        
        // Solo cambiar a disconnected después de varios errores
        if (retellErrorCount >= maxRetellErrors) {
          setRetellStatus(prevStatus => {
            handleRetellStatusChange('disconnected', prevStatus);
            return 'disconnected';
          });
        }
      }
    };

    const retellInterval = setInterval(checkRetellStatus, 60000); // Cada 60 segundos (reducido de 30s)

    return () => {
      newSocket.disconnect();
      clearInterval(whatsappStatusInterval);
      clearInterval(retellInterval);
    };
  }, []);
  const value = {
    whatsappStatus,
    retellStatus,
    socket,
    notifications,
    addNotification,
    removeNotification,
  };

  return (
    <ServiceStatusContext.Provider value={value}>
      {children}
    </ServiceStatusContext.Provider>
  );
};

export default ServiceStatusContext;
