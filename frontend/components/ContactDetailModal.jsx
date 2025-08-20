import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const ContactDetailModal = ({ isOpen, onClose, contactId, sessionId }) => {
  const { backendApiUrl } = useAuth();
  const [contact, setContact] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [tags, setTags] = useState([]);
  const [newTag, setNewTag] = useState('');
  const [activeTab, setActiveTab] = useState('perfil');
  // Estado local para notas
  const [localNotes, setLocalNotes] = useState('');

  // Fetch contact detail
  const fetchContactDetail = async () => {
    if (!contactId || !sessionId) return;

    setLoading(true);
    setError(null);

    try {
      const API_BASE_URL = backendApiUrl || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/sessions/${sessionId}/contacts/${contactId}`, {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setContact(data.data);
        console.log('📱 [ContactDetailModal] Contacto cargado:', data.data);
      } else {
        throw new Error(data.message || 'Error obteniendo detalle del contacto');
      }
    } catch (err) {
      console.error('❌ [ContactDetailModal] Error:', err);
      setError(err.message);
      setContact(null);
    } finally {
      setLoading(false);
    }
  };

  // Update field function
  const updateField = async (fieldName, value) => {
    try {
      const API_BASE_URL = backendApiUrl || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
      const data = { [fieldName]: value };
      console.log('Datos enviados:', data);
      const response = await fetch(`${API_BASE_URL}/api/whatsapp/sessions/${sessionId}/contacts/${contactId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        setContact(prev => ({ ...prev, [fieldName]: value }));
        setEditingField(null);
      }
    } catch (err) {
      console.error('Error actualizando campo:', err);
    }
  };

  // Fetch data when modal opens
  useEffect(() => {
    if (isOpen && contactId) {
      fetchContactDetail();
    }
  }, [isOpen, contactId]);

  // Sincronizar localNotes con contact.notes
  useEffect(() => {
    setLocalNotes(contact?.notes || '');
  }, [contact?.notes]);

  // Close modal handler
  const handleClose = () => {
    setContact(null);
    setError(null);
    onClose();
  };

  // ESC key handler
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Don't render if not open
  if (!isOpen) return null;

  // Editable field component
  const EditableField = ({ label, value, fieldName, type = "text" }) => {
    const isEditing = editingField === fieldName;
    const currentValue = editValues[fieldName] ?? value ?? '';

    return (
      <div className="flex justify-between items-center py-2">
        <span className="text-gray-600 text-sm font-medium">{label}:</span>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <input
                type={type}
                value={currentValue}
                onChange={(e) => setEditValues(prev => ({ ...prev, [fieldName]: e.target.value }))}
                className="text-sm border rounded px-2 py-1 w-32"
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    updateField(fieldName, currentValue);
                  }
                }}
              />
              <button
                onClick={() => updateField(fieldName, currentValue)}
                className="text-green-600 hover:text-green-700"
              >
                ✓
              </button>
              <button
                onClick={() => {
                  setEditingField(null);
                  setEditValues(prev => ({ ...prev, [fieldName]: value }));
                }}
                className="text-red-600 hover:text-red-700"
              >
                ✕
              </button>
            </>
          ) : (
            <>
              <span className="text-gray-900 text-sm">{value || 'No especificado'}</span>
              <button
                onClick={() => {
                  setEditingField(fieldName);
                  setEditValues(prev => ({ ...prev, [fieldName]: value || '' }));
                }}
                className="text-blue-600 hover:text-blue-700 ml-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  // Predefined tags with colors
  const tagColors = {
    'Cliente': 'bg-blue-100 text-blue-800 border-blue-200',
    'Prospecto': 'bg-orange-100 text-orange-800 border-orange-200',
    'Inactivo': 'bg-gray-100 text-gray-800 border-gray-200',
    'VIP': 'bg-purple-100 text-purple-800 border-purple-200',
    'Premium': 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

  // Status colors
  const statusColors = {
    'Activo': 'bg-green-100 text-green-800 border-green-200',
    'Inactivo': 'bg-gray-100 text-gray-800 border-gray-200',
    'VIP': 'bg-purple-100 text-purple-800 border-purple-200',
    'Bloqueado': 'bg-red-100 text-red-800 border-red-200'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with blur */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-md transition-opacity duration-300"
        onClick={handleClose}
      />
      
      {/* Modal - ANCHO MEJORADO */}
      <div className="relative bg-white/95 backdrop-blur-xl shadow-2xl rounded-2xl w-full max-w-3xl transform transition-all duration-300 animate-in zoom-in-95">
        
        {/* Header con pestañas */}
        <div className="relative p-6 pb-4">
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          <h2 className="text-xl font-semibold text-gray-900 pr-8 mb-4">
            Ficha de Contacto
          </h2>

          {/* Pestañas Minimalistas - Solo línea */}
          <div className="flex space-x-8 border-b">
            <button 
              onClick={() => setActiveTab('perfil')}
              className={`pb-3 text-sm font-medium transition-all ${
                activeTab === 'perfil' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Perfil
            </button>
            <button 
              onClick={() => setActiveTab('contacto')}
              className={`pb-3 text-sm font-medium transition-all ${
                activeTab === 'contacto' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Contacto
            </button>
            <button 
              onClick={() => setActiveTab('notas')}
              className={`pb-3 text-sm font-medium transition-all ${
                activeTab === 'notas' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Notas
            </button>
            <button 
              onClick={() => setActiveTab('gestion')}
              className={`pb-3 text-sm font-medium transition-all ${
                activeTab === 'gestion' 
                  ? 'text-blue-600 border-b-2 border-blue-600' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              Gestión
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Cargando...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
                  <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          {contact && (
            <div className="min-h-[400px]">
              {/* Header con foto - visible en todas las pestañas */}
              <div className="flex items-center space-x-4 mb-6 bg-gray-50 rounded-lg p-4">
                {contact.profilePicUrl ? (
                  <img 
                    src={contact.profilePicUrl} 
                    className="h-16 w-16 rounded-full object-cover border-4 border-white shadow-lg" 
                    alt="Foto de perfil"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center shadow-lg">
                    <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                )}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {contact.display_name || contact.phone_number}
                  </h3>
                  <p className="text-gray-600 font-mono text-sm">
                    +{contact.phone_number}
                  </p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mt-1">
                    <div className="w-2 h-2 rounded-full bg-current mr-1"></div>
                    Activo
                  </span>
                </div>
              </div>

              {/* Contenido de Pestañas */}
              {activeTab === 'perfil' && (
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900 mb-4">Información Personal</h4>
                  <EditableField label="Nombre" value={contact.display_name} fieldName="display_name" />
                  <EditableField label="Email" value={contact.contact_email} fieldName="contact_email" type="email" />
                  <EditableField label="Empresa" value={contact.company} fieldName="company" />
                  
                  <div className="pt-4 border-t space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Primera interacción:</span>
                      <span>{new Date(contact.created_at).toLocaleDateString('es-CL')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">ID del contacto:</span>
                      <span className="font-mono">#{contact.id}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'contacto' && (
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900 mb-4">Información de Contacto</h4>
                  <EditableField label="Ciudad" value={contact.city} fieldName="city" />
                  <EditableField label="País" value={contact.country} fieldName="country" />
                  <EditableField label="Dirección" value={contact.address} fieldName="address" />
                </div>
              )}

              {activeTab === 'notas' && (
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900 mb-4">Notas del Contacto</h4>
                  <textarea
                    value={localNotes}
                    onChange={(e) => setLocalNotes(e.target.value)}
                    onBlur={(e) => updateField('notes', e.target.value)}
                    className="w-full border rounded-md px-3 py-2 text-sm resize-none"
                    rows={10}
                    placeholder="Agregar notas sobre el contacto..."
                  />
                </div>
              )}

              {activeTab === 'gestion' && (
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900 mb-4">Gestión Comercial</h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Estado del Lead:</label>
                      <select
                        value={contact.lead_status || 'Prospecto'}
                        onChange={(e) => updateField('lead_status', e.target.value)}
                        className="mt-1 block w-full border rounded-md px-3 py-2 text-sm"
                      >
                        <option value="Prospecto">Prospecto</option>
                        <option value="Contactado">Contactado</option>
                        <option value="Interesado">Interesado</option>
                        <option value="Cliente">Cliente</option>
                        <option value="Perdido">Perdido</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-gray-600">Fuente:</label>
                      <select
                        value={contact.source || 'WhatsApp'}
                        onChange={(e) => updateField('source', e.target.value)}
                        className="mt-1 block w-full border rounded-md px-3 py-2 text-sm"
                      >
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Web">Web</option>
                        <option value="Referido">Referido</option>
                        <option value="Publicidad">Publicidad</option>
                        <option value="Manual">Manual</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-600 mb-2 block">Tags:</label>
                    {contact.tagsArray && contact.tagsArray.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {contact.tagsArray.map((tag, index) => (
                          <span 
                            key={index}
                            className={`
                              inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border
                              ${tagColors[tag] || 'bg-gray-100 text-gray-800 border-gray-200'}
                            `}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 bg-gray-50 rounded-lg p-3 border-2 border-dashed border-gray-200">
                        Sin etiquetas asignadas. El sistema de tags estará disponible próximamente.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons - siempre visibles */}
              <div className="flex gap-3 pt-6 mt-6 border-t">
                <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Enviar Mensaje
                </button>
                <button className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Ver Estadísticas
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactDetailModal;