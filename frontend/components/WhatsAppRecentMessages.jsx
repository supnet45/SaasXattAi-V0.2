import React, { useState, useEffect, useRef } from 'react';
import { useWhatsApp } from '../context/WhatsAppContext';
import { io } from 'socket.io-client';

/**
 * Componente que muestra mensajes recientes y se actualiza en TIEMPO REAL
 * usando WebSockets (Socket.IO) en lugar de polling.
 */
const WhatsAppRecentMessages = () => {
  const { isConnected, sessionId } = useWhatsApp();
  const [recentMessages, setRecentMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);

  // Carga inicial de mensajes solo cuando isConnected y sessionId están listos
  const fetchInitialMessages = async () => {
    if (!isConnected || !sessionId) return;
    setLoading(true);
    setError(null);
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/sessions/${sessionId}/recent-messages?limit=10`, {
        credentials: 'include', // Solo esto es necesario
      });
      if (!response.ok) throw new Error(`Error del servidor: ${response.status}`);
      const data = await response.json();
      const sortedMessages = (data.data || []).sort((a, b) => b.timestamp - a.timestamp);
      setRecentMessages(sortedMessages);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los mensajes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Solo conectar socket y cargar mensajes si hay conexión y sessionId
    if (isConnected && sessionId) {
      fetchInitialMessages();
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      socketRef.current = io(`${API_BASE_URL}/chat`, {
        query: { sessionId },
        transports: ['websocket', 'polling']
      });

      socketRef.current.on('message:new', (newMessage) => {
        setRecentMessages(prevMessages => {
          if (prevMessages.some(msg => msg.id === newMessage.id)) return prevMessages;
          const updatedMessages = [newMessage, ...prevMessages];
          return updatedMessages.slice(0, 20);
        });
      });

      socketRef.current.on('connect_error', (err) => {
        setError('No se pudo conectar al servidor de chat.');
      });

      return () => {
        if (socketRef.current) {
          socketRef.current.disconnect();
          socketRef.current = null;
        }
      };
    } else {
      setRecentMessages([]);
      setError(null);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    }
  }, [isConnected, sessionId]);

  // Renderizado simple de mensajes recientes
  return (
    <div className="h-full flex flex-col bg-white rounded-lg shadow">
      <div className="p-4 border-b font-bold text-gray-700">Mensajes recientes</div>
      {loading && <div className="p-4 text-blue-500">Cargando mensajes...</div>}
      {error && <div className="p-4 text-red-500">{error}</div>}
      <ul className="flex-1 overflow-y-auto">
        {recentMessages.length === 0 && !loading && !error && (
          <li className="p-4 text-gray-400 text-center">No hay mensajes recientes.</li>
        )}
        {recentMessages.map(msg => (
          <li key={msg.id} className="p-4 border-b last:border-b-0">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-gray-800">{msg.senderName || msg.from}</span>
              <span className="text-xs text-gray-500">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="text-gray-700">{msg.body}</div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default WhatsAppRecentMessages;