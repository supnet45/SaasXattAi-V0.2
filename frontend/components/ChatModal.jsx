import React, { useEffect, useState } from 'react';
import { X, MessageSquare } from 'lucide-react';
import { ChatProvider } from '../context/ChatContext';
import ChatInterface from './chatinterface';

/**
 * 🎯 ChatModal - Modal Fullscreen para Chat
 * 
 * Uso:
 * <ChatModal 
 *   isOpen={isChatModalOpen}
 *   onClose={() => setIsChatModalOpen(false)}
 *   sessionId="tu-session-id"
 * />
 * 
 * Características:
 * - 100% viewport sin restricciones
 * - Animaciones modernas de entrada/salida
 * - Backdrop blur elegante
 * - Botón cerrar + ESC key
 * - Portal para evitar z-index issues
 */

const ChatModal = ({ isOpen, onClose, sessionId }) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);

  // ✅ MANEJO DE APERTURA/CIERRE CON ANIMACIONES
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      // Trigger animation después del render
      requestAnimationFrame(() => {
        setIsAnimating(true);
      });
    } else {
      setIsAnimating(false);
      // Remover del DOM después de la animación
      const timer = setTimeout(() => {
        setShouldRender(false);
      }, 300); // Duración de la animación
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // ✅ CERRAR CON ESC KEY Y PREVENIR SCROLL
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      // Prevenir scroll del body cuando modal está abierto
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // ✅ NO RENDERIZAR SI NO DEBE MOSTRARSE
  if (!shouldRender) return null;

  return (
    <>
      {/* ✅ BACKDROP CON BLUR */}
      <div
        className={`
          fixed inset-0 z-[9998] 
          transition-all duration-300 ease-out
          ${isAnimating 
            ? 'bg-black/50 backdrop-blur-sm' 
            : 'bg-black/0 backdrop-blur-none'
          }
        `}
        onClick={onClose}
        aria-hidden="true"
      />
      
      {/* ✅ MODAL CONTAINER */}
      <div
        className={`
          fixed inset-0 z-[9999] 
          flex items-center justify-center p-10
          transition-all duration-300 ease-out
          ${isAnimating 
            ? 'opacity-100' 
            : 'opacity-0'
          }
        `}
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-modal-title"
      >
        {/* ✅ MODAL CONTENT - CON ALTURA MÍNIMA Y MÁXIMA */}
        <div
          className={`
            relative w-full h-full min-h-[600px] max-h-[90vh]
            bg-white rounded-xl shadow-2xl overflow-hidden
            transform transition-all duration-300 ease-out
            ${isAnimating 
              ? 'translate-y-0 opacity-100 scale-100' 
              : 'translate-y-8 opacity-0 scale-98'
            }
          `}
          onClick={(e) => e.stopPropagation()}
        >
          {/* ✅ HEADER CON BOTÓN CERRAR - FIJO */}
          <div className="absolute top-0 left-0 right-0 z-20 bg-white border-b border-gray-200 rounded-t-xl">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 id="chat-modal-title" className="text-lg font-bold text-gray-900">
                    Conversaciones
                  </h2>
                  <p className="text-xs text-gray-500">
                    Gestiona tus chats y mensajes
                  </p>
                </div>
              </div>
              
              <button
                onClick={onClose}
                className="
                  group relative p-2 rounded-full 
                  hover:bg-gray-100 active:bg-gray-200 
                  transition-all duration-200 ease-out
                  focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2
                "
                title="Cerrar conversaciones (ESC)"
                aria-label="Cerrar modal de conversaciones"
              >
                <X className="w-5 h-5 text-gray-600 group-hover:text-gray-900 transition-colors" />
              </button>
            </div>
          </div>

          {/* ✅ CHAT CONTENT - CON SCROLL Y ALTURA CORRECTA */}
          <div className="h-full pt-16 overflow-hidden">
            <ChatProvider sessionId={sessionId}>
              <div className="h-full">
                <ChatInterface />
              </div>
            </ChatProvider>
          </div>
        </div>
      </div>
    </>
  );
};

export default ChatModal;