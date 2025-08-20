import React, { createContext, useContext, useCallback, useState, useEffect } from 'react';
import { useRouter } from 'next/router';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de un AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const backendApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // ✅ NUEVO: Estados derivados para roles
  const role = user?.role || null;
  const isAuthenticated = !!user;

  // ✅ NUEVO: Funciones helper para roles
  const hasRole = useCallback((requiredRole) => {
    if (!role) return false;
    return role === requiredRole;
  }, [role]);

  const isUser = useCallback(() => {
    return role === 'user';
  }, [role]);

  const isAdmin = useCallback(() => {
    return role === 'admin' || role === 'superadmin';
  }, [role]);

  const isSuperAdmin = useCallback(() => {
    return role === 'superadmin';
  }, [role]);

  // ✅ NUEVO: Verificar permisos específicos
  const canViewLogs = useCallback(() => {
    return isSuperAdmin(); // Solo SuperAdmin puede ver logs detallados
  }, [isSuperAdmin]);

  const canRefreshDiagnostics = useCallback(() => {
    return isSuperAdmin(); // Solo SuperAdmin puede hacer refresh manual
  }, [isSuperAdmin]);

  const canExportReports = useCallback(() => {
    return isAdmin(); // Admin y SuperAdmin pueden exportar reportes
  }, [isAdmin]);

  // ✅ Al cargar la app, verificar si hay una sesión activa (cookie)
  useEffect(() => {
    const checkUserSession = async () => {
      try {
        const response = await fetch(`${backendApiUrl}/api/auth/me`, {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            setUser(data.user);
            console.log(`✅ [AuthContext] Sesión restaurada: ${data.user.email} (${data.user.role})`);
          } else {
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("No se pudo verificar la sesión del usuario.", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkUserSession();
  }, [backendApiUrl]);

  const login = useCallback(async (email, password, rememberMe = false) => {
    const response = await fetch(`${backendApiUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, rememberMe }), // ✅ NUEVO: Incluir rememberMe
      credentials: 'include',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Error en el login.');
    }

    // ✅ Verificar que tenemos la estructura correcta
    if (data.success && data.user) {
      setUser(data.user);
      console.log(`✅ [AuthContext] Login exitoso: ${data.user.email} (${data.user.role})`);
      return data.user;
    } else {
      throw new Error('Respuesta de login inválida');
    }
  }, [backendApiUrl]);

  const logout = useCallback(async () => {
    console.log('🚪 [AuthContext] Cerrando sesión del usuario...');
    try {
      await fetch(`${backendApiUrl}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
      console.log('✅ [AuthContext] Logout exitoso en backend');
    } catch (error) {
      console.error('Fallo al notificar al backend sobre el logout, procediendo de todas formas.', error);
    } finally {
      setUser(null);
      console.log('🚪 [AuthContext] Usuario deslogueado, redirigiendo...');
      router.push('/login');
    }
  }, [router, backendApiUrl]);

  // ✅ NUEVO: Función para debugging de roles
  const debugRole = useCallback(() => {
    console.log('🔍 [AuthContext] Debug de rol:', {
      user: user,
      role: role,
      isAuthenticated: isAuthenticated,
      isUser: isUser(),
      isAdmin: isAdmin(),
      isSuperAdmin: isSuperAdmin(),
      canViewLogs: canViewLogs(),
      canRefreshDiagnostics: canRefreshDiagnostics(),
      canExportReports: canExportReports()
    });
  }, [user, role, isAuthenticated, isUser, isAdmin, isSuperAdmin, canViewLogs, canRefreshDiagnostics, canExportReports]);

  // ✅ VALOR EXPANDIDO CON TODAS LAS FUNCIONES DE ROLES
  const value = {
    // Estados básicos (mantener compatibilidad)
    user,
    isAuthenticated,
    loading,
    
    // ✅ NUEVO: Información de roles
    role,
    
    // ✅ NUEVO: Funciones helper de roles
    hasRole,
    isUser,
    isAdmin,
    isSuperAdmin,
    
    // ✅ NUEVO: Permisos específicos para diagnósticos
    canViewLogs,
    canRefreshDiagnostics, 
    canExportReports,
    
    // Funciones básicas
    login,
    logout,
    
    // ✅ NUEVO: Función de debug
    debugRole
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ✅ NUEVO: Hook especializado para verificar permisos
export const usePermissions = () => {
  const {
    role,
    isUser,
    isAdmin,
    isSuperAdmin,
    canViewLogs,
    canRefreshDiagnostics,
    canExportReports,
    hasRole
  } = useAuth();

  return {
    role,
    isUser,
    isAdmin,
    isSuperAdmin,
    canViewLogs,
    canRefreshDiagnostics,
    canExportReports,
    hasRole,
    
    // ✅ Funciones específicas para componentes
    shouldShowDiagnosticsLogs: canViewLogs,
    shouldShowRefreshButtons: canRefreshDiagnostics,
    shouldShowExportButton: canExportReports
  };
};

// ✅ NUEVO: HOC para proteger componentes por rol
export const withRoleProtection = (Component, requiredRole) => {
  return function ProtectedComponent(props) {
    const { hasRole, isAdmin, isSuperAdmin, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!loading) {
        let hasAccess = false;
        
        if (requiredRole === 'superadmin') {
          hasAccess = isSuperAdmin();
        } else if (requiredRole === 'admin') {
          hasAccess = isAdmin();
        } else if (requiredRole) {
          hasAccess = hasRole(requiredRole);
        } else {
          hasAccess = true; // Sin restricción
        }

        if (!hasAccess) {
          router.push('/unauthorized');
        }
      }
    }, [loading, hasRole, isAdmin, isSuperAdmin, router]);

    if (loading) {
      return <div>Verificando permisos...</div>;
    }

    return <Component {...props} />;
  };
};