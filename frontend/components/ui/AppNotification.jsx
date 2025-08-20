import React, { useEffect, useState } from 'react';

const AppNotification = ({ message, type = "info", onClose }) => {
  // ...existing code for rendering notification...
  // Puedes mantener tu lógica visual actual aquí
  return <div>{message}</div>
};

// Escucha global para eventos de notificación desde cualquier parte de la app
export const GlobalAppNotificationListener = ({ children }) => {
  const [notification, setNotification] = useState({ message: "", type: "" });

  useEffect(() => {
    const handler = (e) => {
      const { message, type } = e.detail || {};
      setNotification({ message, type });
      // Oculta la notificación después de 3 segundos
      setTimeout(() => setNotification({ message: "", type: "" }), 3000);
    };
    window.addEventListener("app-notification", handler);
    return () => window.removeEventListener("app-notification", handler);
  }, []);

  return (
    <>
      {notification.message && (
        <AppNotification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification({ message: "", type: "" })}
        />
      )}
      {children}
    </>
  );
};

export default AppNotification;