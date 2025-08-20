// ===================================================================
// SettingsPage.jsx - OPCIÓN C: Header con Info + Título + Logout
// ===================================================================

import React, { useState } from 'react';
import { User, Shield, CreditCard, Bell, LogOut, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/router';
import { useAuth } from '../../context/AuthContext'; // ✅ Para obtener info del usuario

const SettingsPage = () => {
  const router = useRouter();
  const { user, logout } = useAuth(); // ✅ Obtener usuario del contexto
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Función para manejar logout
  const handleLogout = async () => {
    setIsLoggingOut(true);
    setShowLogoutConfirm(false);
    
    try {
      await logout(); // ✅ Usar el logout del AuthContext
    } catch (error) {
      console.error('Error durante logout:', error);
      router.push('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Configuración de secciones de ajustes
  const settingSections = [
    {
      id: 'profile',
      icon: User,
      title: 'Perfil',
      description: 'Actualiza tu foto, nombre y detalles de contacto.',
      onClick: () => console.log('Abrir perfil')
    },
    {
      id: 'security',
      icon: Shield,
      title: 'Seguridad',
      description: 'Cambia tu contraseña y gestiona la autenticación de dos factores.',
      onClick: () => console.log('Abrir seguridad')
    },
    {
      id: 'billing',
      icon: CreditCard,
      title: 'Facturación',
      description: 'Administra tus métodos de pago y revisa tu historial de facturas.',
      onClick: () => console.log('Abrir facturación')
    },
    {
      id: 'notifications',
      icon: Bell,
      title: 'Notificaciones',
      description: 'Elige cómo y cuándo quieres recibir notificaciones.',
      onClick: () => console.log('Abrir notificaciones')
    }
  ];

  return (
    <div className="min-h-full">
      {/* ✅ HEADER CON OPCIÓN C: Info Usuario + Título + Logout */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 mb-8">
        <div className="flex items-center justify-between">
          
          {/* Info del Usuario */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-semibold text-lg">
                {user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            <div>
              <h2 className="text-sm font-medium text-gray-900">
                {user?.email || 'Usuario'}
              </h2>
              <p className="text-xs text-gray-500 capitalize">
                {user?.role || 'user'} • Tenant {user?.tenant_id || 'N/A'}
              </p>
            </div>
          </div>

          {/* Título Central */}
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Ajustes</h1>
            <p className="text-sm text-gray-600">
              Gestiona la configuración de tu cuenta
            </p>
          </div>

          {/* Botón Logout Destacado */}
          <button
            onClick={() => setShowLogoutConfirm(true)}
            disabled={isLoggingOut}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm"
          >
            {isLoggingOut ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Cerrando...</span>
              </>
            ) : (
              <>
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ✅ CONTENIDO PRINCIPAL */}
      <div className="px-6">
        {/* Settings Sections - Grid 2x2 optimizado */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 max-w-4xl">
          {settingSections.map((section) => {
            const IconComponent = section.icon;
            
            return (
              <div
                key={section.id}
                onClick={section.onClick}
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg hover:border-gray-300 transition-all duration-200 cursor-pointer group h-full"
              >
                <div className="flex items-start gap-4">
                  {/* Icono */}
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center group-hover:bg-blue-50 transition-colors duration-200">
                      <IconComponent className="w-6 h-6 text-gray-600 group-hover:text-blue-600 transition-colors duration-200" />
                    </div>
                  </div>
                  
                  {/* Contenido */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-900 transition-colors duration-200 mb-2">
                      {section.title}
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {section.description}
                    </p>
                  </div>
                  
                  {/* Flecha */}
                  <div className="flex-shrink-0">
                    <svg 
                      className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="mt-12 pt-8 border-t border-gray-200 max-w-4xl">
          <div className="text-center text-sm text-gray-500">
            <p>SaasXTAI Dashboard • Versión 1.0.0</p>
            <p className="mt-1">
              ¿Necesitas ayuda? {' '}
              <a href="#" className="text-blue-600 hover:text-blue-800 transition-colors">
                Contacta soporte
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* ✅ MODAL DE CONFIRMACIÓN DE LOGOUT */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">
                Confirmar Cierre de Sesión
              </h3>
            </div>
            
            <p className="text-gray-600 mb-6">
              ¿Estás seguro de que quieres cerrar tu sesión? Tendrás que iniciar sesión nuevamente para acceder a tu cuenta.
            </p>
            
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors duration-200"
              >
                {isLoggingOut ? 'Cerrando...' : 'Cerrar Sesión'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;