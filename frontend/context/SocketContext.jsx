import React, { createContext, useContext, useEffect, useRef } from "react";
import io from "socket.io-client";
import { useWhatsApp } from "./WhatsAppContext";

const SocketContext = createContext(null);

/**
 * Hook personalizado para acceder a un socket específico por su namespace.
 * @param {string} namespace - El namespace del socket (ej. '/chat', '/whatsapp').
 * @returns {import('socket.io-client').Socket | null}
 */
export const useSocket = (namespace) => {
  const sockets = useContext(SocketContext);
  if (sockets === null) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return sockets.current[namespace] || null;
};

// Componente que maneja la lógica de conexión de sockets
export const SocketConnectionManager = () => {
  const { sessionId } = useWhatsApp();
  const sockets = useContext(SocketContext);

  useEffect(() => {
    if (!sessionId) {
      console.log("⚠️ No hay sessionId, no se iniciará la conexión de sockets");
      return;
    }

    const token = localStorage.getItem("token");
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    console.log(`🔌 Iniciando conexión de sockets con sessionId: ${sessionId}`);

    const namespaces = ["/whatsapp", "/chat"];

    // Crear nuevas conexiones
    namespaces.forEach((namespace) => {
      // Desconectar y limpiar la instancia anterior si existe
      if (sockets.current[namespace]) {
        console.log(`🔌 Desconectando socket existente para namespace: ${namespace}`);
        sockets.current[namespace].disconnect();
      }
      
      console.log(`🔌 Conectando a namespace: ${namespace}`);
      const socketInstance = io(`${API_URL}${namespace}`, {
        auth: { token },
        query: { sessionId },
        reconnection: true,
        reconnectionAttempts: 5,
      });

      socketInstance.on("connect", () => {
        console.log(`✅ Socket conectado a ${namespace} con ID: ${socketInstance.id}`);
        // Unirse a la sala de la sesión
        if (namespace === "/chat") {
          socketInstance.emit("join_chat_session", sessionId);
        }
      });

      socketInstance.on("connect_error", (error) => {
        console.error(`❌ Error de conexión en ${namespace}:`, error.message);
      });

      socketInstance.on("disconnect", (reason) => {
        console.log(`❌ Socket desconectado de ${namespace}. Razón: ${reason}`);
      });

      socketInstance.on("joined_chat_session", (data) => {
        console.log(`✅ Unido a la sala de chat:`, data);
      });

      sockets.current[namespace] = socketInstance;
    });

    // Limpieza al desmontar el componente o cuando cambie el sessionId
    return () => {
      console.log("🔌 Limpiando conexiones de socket");
      Object.values(sockets.current).forEach((socket) => {
        if (socket.connected) {
          socket.disconnect();
        }
      });
      sockets.current = {};
    };
  }, [sessionId, sockets]);

  return null; // Este componente no renderiza nada
};

// Proveedor principal
export const SocketProvider = ({ children }) => {
  const sockets = useRef({});

  return (
    <SocketContext.Provider value={sockets}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketContext;
