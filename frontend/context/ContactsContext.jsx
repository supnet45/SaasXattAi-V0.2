import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';

const ContactsContext = createContext();

export const useContacts = () => {
  const context = useContext(ContactsContext);
  if (!context) {
    throw new Error('useContacts debe ser usado dentro de ContactsProvider');
  }
  return context;
};

export const ContactsProvider = ({ children }) => {
  const { backendApiUrl, isAuthenticated } = useAuth();
  
  // Estado principal
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Estados de UI
  const [selectedContact, setSelectedContact] = useState(null);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  
  // Configuración
  const [sessionId] = useState('1'); // Por ahora hardcoded, futuro: desde auth

  /**
   * ✅ Obtener lista de contactos del backend
   */
  const fetchContacts = useCallback(async (search = '') => {
    if (!isAuthenticated) {
      console.log('🚫 [ContactsContext] Usuario no autenticado, omitiendo fetch');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const API_BASE_URL = backendApiUrl || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const url = `${API_BASE_URL}/api/whatsapp/sessions/${sessionId}/contacts?search=${encodeURIComponent(search)}`;
      
      console.log('📱 [ContactsContext] Obteniendo contactos:', { url, search });

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setContacts(data.data || []);
        console.log('✅ [ContactsContext] Contactos cargados:', data.data.length);
      } else {
        throw new Error(data.message || 'Error obteniendo contactos');
      }
    } catch (err) {
      console.error('❌ [ContactsContext] Error:', err);
      setError(err.message);
      setContacts([]);
    } finally {
      setLoading(false);
    }
  }, [backendApiUrl, isAuthenticated, sessionId]);

  /**
   * ✅ Refrescar contactos
   */
  const refreshContacts = useCallback(() => {
    console.log('🔄 [ContactsContext] Refrescando contactos');
    fetchContacts(searchTerm);
  }, [fetchContacts, searchTerm]);

  /**
   * ✅ Buscar contactos con debounce
   */
  const searchContacts = useCallback((term) => {
    console.log('🔍 [ContactsContext] Buscando contactos:', term);
    setSearchTerm(term);
    
    // Debounce la búsqueda
    const timeoutId = setTimeout(() => {
      fetchContacts(term);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [fetchContacts]);

  /**
   * ✅ Seleccionar contacto para ver detalles
   */
  const selectContact = useCallback((contact) => {
    console.log('👤 [ContactsContext] Contacto seleccionado:', contact.phone_number);
    setSelectedContact(contact);
    setIsContactModalOpen(true);
  }, []);

  /**
   * ✅ Cerrar modal de contacto
   */
  const closeContactModal = useCallback(() => {
    console.log('❌ [ContactsContext] Cerrando modal de contacto');
    setIsContactModalOpen(false);
    setSelectedContact(null);
  }, []);

  /**
   * ✅ Formatear número de teléfono
   */
  const formatPhoneNumber = useCallback((phone) => {
    if (!phone) return 'Sin número';
    return phone.startsWith('+') ? phone : `+${phone}`;
  }, []);

  /**
   * ✅ Obtener nombre para mostrar
   */
  const getDisplayName = useCallback((contact) => {
    if (contact.name && contact.name.trim()) {
      return contact.name;
    }
    return `Usuario ${contact.phone_number}`;
  }, []);

  /**
   * ✅ Formatear fecha
   */
  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'Sin fecha';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  /**
   * ✅ Obtener estadísticas de contactos
   */
  const getContactsStats = useCallback(() => {
    const total = contacts.length;
    const withNames = contacts.filter(c => c.name && c.name.trim()).length;
    const business = contacts.filter(c => c.is_business).length;
    
    return {
      total,
      withNames,
      business,
      anonymous: total - withNames,
      percentage: total > 0 ? Math.round((withNames / total) * 100) : 0
    };
  }, [contacts]);

  // ✅ Cargar contactos al montar o cuando cambie autenticación
  useEffect(() => {
    if (isAuthenticated) {
      console.log('🚀 [ContactsContext] Usuario autenticado, cargando contactos iniciales');
      fetchContacts();
    } else {
      console.log('🚫 [ContactsContext] Usuario no autenticado, limpiando contactos');
      setContacts([]);
      setError(null);
    }
  }, [isAuthenticated, fetchContacts]);

  // ✅ Logging de cambios de estado para debugging
  useEffect(() => {
    console.log('📊 [ContactsContext] Estado actualizado:', {
      contactsCount: contacts.length,
      loading,
      error: error ? error.substring(0, 50) : null,
      searchTerm,
      selectedContact: selectedContact?.phone_number || null,
      isContactModalOpen
    });
  }, [contacts.length, loading, error, searchTerm, selectedContact, isContactModalOpen]);

  const value = {
    // Estado principal
    contacts,
    loading,
    error,
    searchTerm,
    
    // Estado UI
    selectedContact,
    isContactModalOpen,
    
    // Configuración
    sessionId,
    
    // Acciones principales
    fetchContacts,
    refreshContacts,
    searchContacts,
    selectContact,
    closeContactModal,
    
    // Utilidades
    formatPhoneNumber,
    getDisplayName,
    formatDate,
    getContactsStats,
    
    // Métodos de conveniencia
    setSearchTerm,
    setError,
    setLoading
  };

  return (
    <ContactsContext.Provider value={value}>
      {children}
    </ContactsContext.Provider>
  );
};

