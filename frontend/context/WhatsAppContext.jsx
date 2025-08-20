import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback
} from "react";
import { useAuth } from "./AuthContext";
import { io } from "socket.io-client";

const WhatsAppContext = createContext();

export const useWhatsApp = () => {
  const context = useContext(WhatsAppContext);
  if (!context) {
    throw new Error("useWhatsApp debe ser usado dentro de un WhatsAppProvider");
  }
  return context;
};

export const WhatsAppProvider = ({ children }) => {
  const { user } = useAuth();
  // Estados para manejar el estado de WhatsApp (mantenidos iguales)
  const [status, setStatus] = useState("LOADING"); // Estados: LOADING, DISCONNECTED, AWAITING_QR, SHOWING_QR, CONNECTED, ERROR
  const [errorMessage, setErrorMessage] = useState(null);
  const [qrCode, setQrCode] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [socket, setSocket] = useState(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  // ✅ NUEVO: Estado para mejor control de loading inicial
  const [initialCheckDone, setInitialCheckDone] = useState(false);

  // ✅ Obtener sessionId del usuario autenticado (mantenido igual)
  useEffect(() => {
    const currentSessionId = user?.tenant_id?.toString() || null;
    setSessionId(currentSessionId);
    console.log(`🔄 [WhatsAppContext] SessionId actualizado a: ${currentSessionId}`);
  }, [user]);

  // ✅ MEJORADO: Función para verificar el estado de la conexión con mejor manejo
  const checkConnectionStatus = useCallback(async (forceCheck = false) => {
    if (!sessionId) {
      console.log("⚠️ [WhatsAppContext] No hay sessionId para verificar estado");
      return;
    }

    // Solo consultar si no estamos esperando QR ni mostrándolo (a menos que sea forzado)
    if (!forceCheck && ["AWAITING_QR", "SHOWING_QR"].includes(status)) {
      console.log("⏸️ [WhatsAppContext] Saltando verificación - estado de QR activo");
      return;
    }

    try {
      console.log("📡 [WhatsAppContext] Verificando estado de conexión...");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/whatsapp/sessions/${sessionId}/status`,
        {
          credentials: 'include',
          headers: {
            'Cache-Control': 'no-cache', // ✅ Evitar cache
          },
        }
      );
      const data = await response.json();

      if (response.ok && data.success) { // ✅ Verificar success del formato nuevo
        console.log("📊 [WhatsAppContext] Estado actual del backend:", data.data);
        const backendStatus = data.data?.status || 'disconnected';
        
        // ✅ MEJORADO: Mapear estados del backend a estados del frontend
        let frontendStatus;
        switch (backendStatus.toLowerCase()) {
          case 'ready':
          case 'connected':
            frontendStatus = 'CONNECTED';
            setQrCode(null);
            setErrorMessage(null);
            break;
          case 'pending':
          case 'awaiting_qr':
            frontendStatus = 'AWAITING_QR';
            break;
          case 'showing_qr':
            frontendStatus = 'SHOWING_QR';
            break;
          case 'auth_failure':
            frontendStatus = 'ERROR';
            setErrorMessage("Error de autenticación. Genera un nuevo QR.");
            break;
          case 'not_found':
            frontendStatus = 'DISCONNECTED';
            break;
          default:
            frontendStatus = 'DISCONNECTED';
        }
        
        setStatus(frontendStatus);
        console.log(`✅ [WhatsAppContext] Estado actualizado: ${backendStatus} → ${frontendStatus}`);
        
      } else {
        console.warn("⚠️ [WhatsAppContext] Respuesta del backend no válida:", data);
        setStatus('DISCONNECTED');
      }
    } catch (error) {
      console.error("❌ [WhatsAppContext] Error al verificar el estado:", error);
      setStatus("DISCONNECTED");
      setErrorMessage("No se pudo verificar el estado de la conexión.");
    } finally {
      if (!initialCheckDone) {
        setInitialCheckDone(true);
        console.log("🏁 [WhatsAppContext] Verificación inicial completada");
      }
    }
  }, [sessionId, status, initialCheckDone]);

  // ✅ NUEVO: Verificación inicial robusta al cargar la página
  useEffect(() => {
    if (sessionId && !initialCheckDone) {
      console.log("🚀 [WhatsAppContext] Iniciando verificación inicial de estado...");
      
      // Esperar un poco para que el componente se monte completamente
      const timeoutId = setTimeout(() => {
        checkConnectionStatus(true); // forceCheck = true
      }, 500);

      return () => clearTimeout(timeoutId);
    }
  }, [sessionId, checkConnectionStatus, initialCheckDone]);

  // ✅ NUEVO: Verificación periódica del estado (cada 30 segundos)
  useEffect(() => {
    if (sessionId && initialCheckDone) {
      const statusCheckInterval = setInterval(() => {
        if (status === 'CONNECTED') {
          checkConnectionStatus();
        }
      }, 30000); // Cada 30 segundos

      return () => clearInterval(statusCheckInterval);
    }
  }, [sessionId, initialCheckDone, status, checkConnectionStatus]);

  // ✅ MEJORADO: Función para solicitar un nuevo código QR
  const requestNewQR = useCallback(async () => {
    if (!sessionId) {
      console.warn("⚠️ [WhatsAppContext] No hay sessionId para solicitar QR");
      return;
    }
    
    try {
      setStatus("AWAITING_QR");
      setErrorMessage(null);
      console.log("🔄 [WhatsAppContext] Solicitando nuevo código QR...");
      
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/whatsapp/sessions/${sessionId}/start`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      
      const data = await response.json();
      
      if (!response.ok || !data.success) { // ✅ Verificar success del formato nuevo
        throw new Error(data.error || data.message || "No se pudo iniciar la sesión.");
      }
      
      console.log("✅ [WhatsAppContext] Solicitud de QR exitosa");
      
      // ✅ NUEVO: Si ya está conectado, actualizar estado inmediatamente
      if (data.data?.alreadyConnected) {
        setStatus("CONNECTED");
        setQrCode(null);
        setErrorMessage(null);
      }
      
    } catch (error) {
      console.error("❌ [WhatsAppContext] Error al solicitar nuevo QR:", error);
      setStatus("ERROR");
      setErrorMessage("Error al solicitar un nuevo código QR: " + error.message);
    }
  }, [sessionId]);

  // ✅ MEJORADO: Función para cerrar sesión con implementación real
  const logout = useCallback(async () => {
    if (!sessionId) {
      console.warn("⚠️ [WhatsAppContext] No hay sessionId para cerrar sesión");
      return;
    }
    
    try {
      console.log("🚪 [WhatsAppContext] Cerrando sesión...");
      
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/whatsapp/sessions/${sessionId}/stop`,
        {
          method: 'POST',
          credentials: 'include',
        }
      );
      
      if (response.ok) {
        setStatus("DISCONNECTED");
        setQrCode(null);
        setErrorMessage(null);
        console.log("✅ [WhatsAppContext] Sesión cerrada exitosamente");
        showAppNotification("Sesión de WhatsApp cerrada", "info");
      } else {
        console.error("❌ [WhatsAppContext] Error cerrando sesión");
      }
      
    } catch (error) {
      console.error("❌ [WhatsAppContext] Error al cerrar sesión:", error);
    }
  }, [sessionId]);

  // Notificación global (mantenida igual)
  const showAppNotification = (msg, type = "info") => {
    if (typeof window !== "undefined" && window.dispatchEvent) {
      window.dispatchEvent(
        new CustomEvent("app-notification", { detail: { message: msg, type } })
      );
    }
  };

  // ✅ MEJORADO: Efecto para manejar la conexión del socket
  useEffect(() => {
    if (!sessionId) {
      // Si no hay sessionId, desconecta cualquier socket existente
      if (socket) {
        console.log("🔌 [WhatsAppContext] Desconectando socket - no hay sessionId");
        socket.disconnect();
        setSocket(null);
      }
      setSocketConnected(false);
      return;
    }

    // Solo crear socket después de la verificación inicial (para evitar conexiones prematuras)
    if (!initialCheckDone) {
      console.log("⏳ [WhatsAppContext] Esperando verificación inicial antes de conectar socket");
      return;
    }

    // Crear y conectar socket solo cuando sessionId esté disponible
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    console.log(`🔌 [WhatsAppContext] Creando socket para sessionId: ${sessionId}`);
    
    const newSocket = io(`${API_BASE_URL}/whatsapp`, {
      query: { sessionId },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      forceNew: true,
    });

    setSocket(newSocket);

    return () => {
      console.log("🧹 [WhatsAppContext] Limpiando socket");
      newSocket.disconnect();
      setSocket(null);
      setSocketConnected(false);
    };
  }, [sessionId, initialCheckDone]);

  // Efecto para manejar los eventos del socket (mantenido igual con pequeñas mejoras)
  useEffect(() => {
    if (!socket || !sessionId) {
      console.log("🚫 [WhatsAppContext] Socket o sessionId no disponibles");
      return;
    }

    console.log("🔌 [WhatsAppContext] Configurando manejadores de socket");

    const onConnect = () => {
      console.log("✅ [WhatsAppContext] Socket conectado al namespace /whatsapp");
      setSocketConnected(true);
      reconnectAttempts.current = 0;
      showAppNotification("Conexión con WhatsApp establecida", "success");
      // ✅ MEJORADO: Verificar estado después de conectar socket
      setTimeout(() => checkConnectionStatus(true), 1000);
    };

    const onDisconnect = (reason) => {
      console.log(`❌ [WhatsAppContext] Socket desconectado: ${reason}`);
      setSocketConnected(false);
      showAppNotification("Conexión con WhatsApp perdida", "error");
      
      // Intentar reconectar si es un error de red
      if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        if (reconnectAttempts.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          console.log(`🔄 [WhatsAppContext] Intentando reconexión en ${Math.round(delay/1000)}s (intento ${reconnectAttempts.current + 1}/${maxReconnectAttempts})`);
          
          setTimeout(() => {
            reconnectAttempts.current += 1;
            socket.connect();
          }, delay);
        } else {
          console.error("❌ [WhatsAppContext] Número máximo de reconexiones alcanzado");
          setErrorMessage("No se pudo reconectar con el servidor. Por favor, recarga la página.");
        }
      }
    };

    const onConnectError = (error) => {
      console.error("❌ [WhatsAppContext] Error de conexión:", error);
      setStatus("ERROR");
      setErrorMessage("Error de conexión con el servidor de WhatsApp");
    };

    const onQrCode = (data) => {
      console.log("📱 [WhatsAppContext] Código QR recibido", data);
      // ✅ FIX: Extraer la propiedad correcta del objeto recibido.
      if (data && data.qrDataUrl && data.sessionId === sessionId) {
        setQrCode(data.qrDataUrl);
        setStatus("SHOWING_QR");
        setErrorMessage(null); // ✅ Limpiar errores previos
      }
    };

    const onAuthenticated = (session) => {
      console.log("🔑 [WhatsAppContext] Autenticado exitosamente", session);
      setStatus("CONNECTED");
      setQrCode(null);
      setErrorMessage(null);
      showAppNotification("WhatsApp conectado exitosamente", "success");
    };

    const onStatusUpdate = (statusUpdate) => {
      console.log("🔄 [WhatsAppContext] Actualización de estado:", statusUpdate);
      // Manejar actualizaciones de estado específicas de WhatsApp
      if (statusUpdate.sessionId === sessionId) {
        switch (statusUpdate.state) {
          case "ready":
          case "authenticated":
            setStatus("CONNECTED");
            setQrCode(null);
            setErrorMessage(null);
            showAppNotification("WhatsApp conectado y listo", "success");
            break;
          case "auth_failure":
            setStatus("ERROR");
            setErrorMessage("Error de autenticación. Genera un nuevo QR.");
            setQrCode(null);
            break;
          case "disconnected":
            setStatus("DISCONNECTED");
            setQrCode(null);
            if (statusUpdate.reason !== 'LOGOUT') {
              showAppNotification("WhatsApp desconectado", "warning");
            }
            break;
          default:
            console.log("📊 [WhatsAppContext] Estado no manejado:", statusUpdate.state);
        }
      }
    };

    // Configurar manejadores de eventos
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("qr_code", onQrCode);
    socket.on("authenticated", onAuthenticated);
    socket.on("status_update", onStatusUpdate);

    // Limpieza al desmontar
    return () => {
      console.log("🧹 [WhatsAppContext] Limpiando manejadores de socket");
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("qr_code", onQrCode);
      socket.off("authenticated", onAuthenticated);
      socket.off("status_update", onStatusUpdate);
    };
  }, [socket, sessionId, checkConnectionStatus]);

  // ✅ MEJORADO: Proporcionar el contexto con funciones adicionales
  const value = {
    status,
    error: errorMessage, // ✅ Alias para compatibilidad con WhatsAppQRCode
    errorMessage, // ✅ Mantenido para compatibilidad
    qrCode,
    sessionId,
    socketConnected,
    initialCheckDone, // ✅ NUEVO: Para mejor control de loading
    isConnected: status === "CONNECTED",
    isLoading: status === "LOADING" || !initialCheckDone,
    isAuthenticated: status === "CONNECTED",
    isReady: status === "CONNECTED" && socketConnected,
    checkConnectionStatus: () => checkConnectionStatus(true), // ✅ Función manual
    requestNewQR,
    logout,
    // ✅ NUEVOS: Métodos de utilidad
    isQrState: ["AWAITING_QR", "SHOWING_QR"].includes(status),
    isErrorState: status === "ERROR",
    isConnectedState: status === "CONNECTED"
  };

  return (
    <WhatsAppContext.Provider value={value}>
      {children}
    </WhatsAppContext.Provider>
  );
};