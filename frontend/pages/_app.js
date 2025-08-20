// =================================================================== 
// _APP.JS CORREGIDO - Sin duplicación de providers
// frontend/pages/_app.js
// ===================================================================

import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import AppNotification from '../components/ui/AppNotification';
import ErrorBoundary from '../components/ErrorBoundary';
import { SocketProvider, SocketConnectionManager } from '../context/SocketContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { WhatsAppProvider } from '../context/WhatsAppContext';
import { N8nProvider } from '../context/N8nContext';
import { ChatProvider } from '../context/ChatContext';
import { RetellProvider } from '../context/RetellContext';
import { ContactsProvider } from '../context/ContactsContext';
import '../styles/globals.css';
import { Toaster } from 'sonner';

const publicPaths = ["/login"];

// ✅ COMPONENTE INTERNO PARA MANEJAR AUTENTICACIÓN
function AppWithAuth({ Component, pageProps }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [notification, setNotification] = useState({ message: "", type: "" });
  
  // ✅ useAuth está dentro del AuthProvider
  const { isAuthenticated, loading } = useAuth();

  const showAppNotification = (message, type = "info") => {
    setNotification({ message, type });
  };

  useEffect(() => {
    if (loading) {
      return;
    }

    const pathIsPublic = publicPaths.includes(router.pathname);

    if (isAuthenticated) {
      setAuthorized(true);
    } else {
      setAuthorized(false);
      if (!pathIsPublic) {
        router.push("/login");
      }
    }
  }, [isAuthenticated, loading, router]);

  // ✅ Mostrar cargador mientras se verifica la sesión
  if (loading && !publicPaths.includes(router.pathname)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // ✅ RUTAS PÚBLICAS - Solo contenido básico
  if (!isAuthenticated && publicPaths.includes(router.pathname)) {
    return (
      <ErrorBoundary>
        <Toaster position="top-right" richColors closeButton />
        <Component {...pageProps} showNotification={showAppNotification} />
      </ErrorBoundary>
    );
  }

  // ✅ RUTAS AUTENTICADAS - Contenido SIN providers duplicados
  if (isAuthenticated) {
    return (
      <ErrorBoundary>
        <SocketConnectionManager />
        <Toaster position="top-right" richColors closeButton />
        <Component {...pageProps} showNotification={showAppNotification} />
        {notification.message && (
          <AppNotification
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification({ message: "", type: "" })}
          />
        )}
      </ErrorBoundary>
    );
  }

  // Por defecto, no renderizar mientras se redirige
  return null;
}

// ✅ COMPONENTE PRINCIPAL - PROVIDERS EN UN SOLO LUGAR
function MyApp({ Component, pageProps }) {
  return (
    <AuthProvider>
      <RetellProvider>
        <SocketProvider>
          <WhatsAppProvider>
            <N8nProvider>
              <ChatProvider>
                <ContactsProvider>
                  <AppWithAuth Component={Component} pageProps={pageProps} />
                </ContactsProvider>
              </ChatProvider>
            </N8nProvider>
          </WhatsAppProvider>
        </SocketProvider>
      </RetellProvider>
    </AuthProvider>
  );
}

export default MyApp;