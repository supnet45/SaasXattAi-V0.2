import React, { useState, useEffect, useCallback } from "react";
import WhatsAppContacts from '../components/WhatsAppContacts';
import { useRouter } from "next/router";
import { Home, MessageSquare, Phone, Settings, Link, User, Activity } from 'lucide-react'; // ✅ AGREGADO Activity
import AdminSidePanel from '../components/AdminSidePanel';
import WhatsAppQRCode from '../components/WhatsAppQRCode';
import WhatsAppProfile from '../components/WhatsAppProfile';
import WhatsAppStats from '../components/WhatsAppStats';
import WhatsAppRecentMessages from '../components/WhatsAppRecentMessages';
import ChatModal from '../components/ChatModal';
import DiagnosticsModal from '../components/DiagnosticsModal'; // ✅ AGREGADO
import { useWhatsApp } from '../context/WhatsAppContext';
import N8nToggleCard from '../components/N8nToggleCard';
import { useN8n } from '../context/N8nContext'; // ✅ NUEVO
import Sidebar from "../components/dashboard/Sidebar";
import Header from "../components/dashboard/Header";
import SettingsPage from "../components/dashboard/SettingsPage";
import DashboardContent from "../components/dashboard/DashboardContent";
import VoiceAISection from "../components/VoiceAISection";

// --- Configuración del Sidebar ---
const sidebarItems = [
  { id: "dashboard", icon: <Home size={20} />, text: "Dashboard" },
  { id: "conversacion", icon: <MessageSquare size={20} />, text: "Conversación" },
  { id: "whatsapp", icon: <Phone size={20} />, text: "WhatsApp" },
  { id: "vozia", icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.49 6-3.31 6-6.72h-1.7z"/></svg>, text: "Voz IA" },
  { id: "diagnosticos", icon: <Activity size={20} />, text: "Diagnósticos" }, // ✅ AGREGADO
  { id: "settings", icon: <Settings size={20} />, text: "Ajustes" },
];

// =================================================================== 
// WHATSAPP MANAGEMENT PAGE - Con integración N8N
// ===================================================================

// ✅ Componente para el contenido de la sección de WhatsApp
function WhatsAppManagementPage() {
  const [activeTab, setActiveTab] = useState('conexion'); // ✅ CAMBIO: conexion por defecto
  
  const {
    isConnected,
    isReady,
    sessionStatus,
    connectionInfo,
    status,
    qrCode,
    sessionId
  } = useWhatsApp();

  const {
    isConfigured: n8nConfigured,
    isEnabled: n8nEnabled,
    connectionStatus: n8nStatus,
    getStatus: refreshN8nStatus
  } = useN8n();

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof refreshN8nStatus === 'function') {
        refreshN8nStatus();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshN8nStatus]);

  // ✅ PESTAÑAS CORREGIDAS con iconos Bootstrap
  const whatsappTabs = [
    { id: 'conexion', name: 'Conexión', icon: 'bi-wifi' },
    { id: 'perfil', name: 'Perfil', icon: 'bi-person-circle' },
    { id: 'contactos', name: 'Contactos', icon: 'bi-people' },
    { id: 'configuracion', name: 'Configuración', icon: 'bi-gear' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">
          Gestión de WhatsApp
        </h1>
        <p className="text-gray-600 mb-6">
          Conecta tu cuenta, revisa tu perfil y analiza tus estadísticas.
        </p>
        
        {/* ✅ Tabs con iconos Bootstrap */}
        <div className="flex space-x-8">
          {whatsappTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <i className={`${tab.icon} mr-2`}></i>
              {tab.name}
            </button>
          ))}
        </div>
      </div>

      {/* ✅ CONTENIDO DE PESTAÑAS - Como lo tenías originalmente */}
      
      {/* Conexión - Layout 3 columnas */}
      {activeTab === 'conexion' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Columna 1: QR Code */}
          <div className="lg:col-span-1">
            <WhatsAppQRCode />
          </div>
          
          {/* Columna 2: N8N Toggle */}
          <div className="lg:col-span-1">
            <N8nToggleCard />
          </div>
          
          {/* Columna 3: Próximamente */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 h-full">
              <div className="flex flex-col items-center justify-center h-full text-center py-8">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <i className="bi bi-clock text-2xl text-gray-400"></i>
                </div>
                <h3 className="text-lg font-medium text-gray-800 mb-2">Próximamente</h3>
                <p className="text-gray-500 text-sm">
                  Nuevas funcionalidades estarán disponibles aquí pronto.
                </p>
                <div className="mt-4 px-4 py-2 bg-gray-50 rounded-md">
                  <span className="text-xs text-gray-600">En desarrollo</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Perfil */}
      {activeTab === 'perfil' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <WhatsAppProfile />
          </div>
          <div className="space-y-6">
            <WhatsAppStats />
          </div>
        </div>
      )}

      {/* ✅ CONTACTOS - Nueva pestaña */}
      {activeTab === 'contactos' && (
        <div className="space-y-6">
          <WhatsAppContacts />
        </div>
      )}

      {/* Configuración */}
      {activeTab === 'configuracion' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-medium mb-4">Configuración de WhatsApp</h3>
            <p className="text-gray-600">Opciones de configuración disponibles próximamente.</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ✅ COMPONENTE CONTENIDO PRINCIPAL (sin chat)
function ContentDisplay({ section }) {
  const [displaySection, setDisplaySection] = useState(section);
  const [isAnimating, setIsAnimating] = useState(false);

  const componentMap = {
    dashboard: () => <DashboardContent />,
    whatsapp: () => <WhatsAppManagementPage />,
    vozia: () => <VoiceAISection />,
    settings: () => <SettingsPage />,
  };

  const ComponentToRender = componentMap[displaySection] || componentMap.dashboard;

  useEffect(() => {
    // Solo animar si no es la sección de conversación o diagnósticos (que se renderizan en modal)
    if (section !== displaySection && section !== 'conversacion' && section !== 'diagnosticos') { // ✅ AGREGADO diagnosticos
      setIsAnimating(true);
      const timer = setTimeout(() => {
        setDisplaySection(section);
        setIsAnimating(false);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [section, displaySection]);
  
  return (
    <div 
      className={`h-full w-full overflow-auto ${isAnimating ? 'page-exit' : 'page-enter'}`}
      key={displaySection}
    >
      <ComponentToRender />
    </div>
  );
}

// --- Componente Principal de la Página ---
export default function AdminDashboard() {
  const router = useRouter();
  const [section, setSection] = useState("dashboard");
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [isDiagnosticsModalOpen, setIsDiagnosticsModalOpen] = useState(false); // ✅ AGREGADO
  const { sessionId } = useWhatsApp();

  // ✅ LOGS DE DEBUG
  console.log('🔄 Estados render:', { 
    section, 
    isChatModalOpen, 
    isDiagnosticsModalOpen,
    query: router.query
  });

  // ✅ MANEJO DE ROUTING Y MODAL - ACTUALIZADO
  useEffect(() => {
    const { sec } = router.query;
    if (sec && sidebarItems.find((i) => i.id === sec)) {
      if (sec === 'conversacion') {
        setIsChatModalOpen(true);
        setIsDiagnosticsModalOpen(false); // ✅ AGREGADO
      } else if (sec === 'diagnosticos') { // ✅ AGREGADO
        setIsDiagnosticsModalOpen(true);
        setIsChatModalOpen(false);
      } else {
        setSection(sec);
        setIsChatModalOpen(false);
        setIsDiagnosticsModalOpen(false); // ✅ AGREGADO
      }
    }
  }, [router.query]);

  // ✅ MANEJO DE SELECCIÓN DE ITEMS - ACTUALIZADO
  const handleSelectItem = (itemId) => {
    console.log('🔍 Item seleccionado:', itemId); // ✅ DEBUG

    if (itemId === 'conversacion') {
      setIsChatModalOpen(true);
      setIsDiagnosticsModalOpen(false); // ✅ AGREGADO
      router.push({ query: { sec: itemId } }, undefined, { shallow: true });
    } else if (itemId === 'diagnosticos') { // ✅ AGREGADO TODA ESTA SECCIÓN
      console.log('🩺 Activando modal de diagnósticos');
      console.log('🩺 Estado antes:', { isDiagnosticsModalOpen });
      setIsDiagnosticsModalOpen(true);
      setIsChatModalOpen(false);
      console.log('🩺 SetState llamado');
      router.push({ query: { sec: itemId } }, undefined, { shallow: true });
    } else {
      setSection(itemId);
      setIsChatModalOpen(false);
      setIsDiagnosticsModalOpen(false); // ✅ AGREGADO
      router.push({ query: { sec: itemId } }, undefined, { shallow: true });
    }
  };

  // ✅ CERRAR MODAL DE CHAT - SIN CAMBIOS
  const handleCloseChatModal = () => {
    setIsChatModalOpen(false);
    const fallbackSection = section === 'conversacion' ? 'dashboard' : section;
    router.push({ query: { sec: fallbackSection } }, undefined, { shallow: true });
  };

  // ✅ NUEVA FUNCIÓN PARA CERRAR MODAL DE DIAGNÓSTICOS
  const handleCloseDiagnosticsModal = () => {
    setIsDiagnosticsModalOpen(false);
    const fallbackSection = section === 'diagnosticos' ? 'dashboard' : section;
    router.push({ query: { sec: fallbackSection } }, undefined, { shallow: true });
  };

  // ✅ TÍTULO DINÁMICO - ACTUALIZADO
  const getTitle = useCallback(() => {
    if (isChatModalOpen) return 'Conversación';
    if (isDiagnosticsModalOpen) return 'Diagnósticos'; // ✅ AGREGADO
    const item = sidebarItems.find(i => i.id === section);
    return item ? item.text : 'Dashboard';
  }, [section, isChatModalOpen, isDiagnosticsModalOpen]); // ✅ AGREGADO isDiagnosticsModalOpen

  return (
    <div className="flex h-screen bg-[#f3f2ed] overflow-hidden">
      {/* ✅ SIDEBAR - ACTUALIZADO activeSection */}
      <div className="w-24 flex-shrink-0">
        <AdminSidePanel 
          onSelectItem={handleSelectItem} 
          activeSection={
            isChatModalOpen ? 'conversacion' : 
            isDiagnosticsModalOpen ? 'diagnosticos' : // ✅ AGREGADO
            section
          } 
        />
      </div>
      
      {/* ✅ ÁREA PRINCIPAL - Sin cambios */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden p-5">
        <div
          className="flex-1 overflow-hidden w-full h-full bg-white rounded-xl shadow-sm"
          style={{ padding: 40 }}
        >
          <ContentDisplay section={section} />
        </div>
      </main>

      {/* ✅ MODAL DE CHAT - Sin cambios */}
      <ChatModal 
        isOpen={isChatModalOpen}
        onClose={handleCloseChatModal}
        sessionId={sessionId || "default-session-123"}
      />

      {/* ✅ NUEVO: MODAL DE DIAGNÓSTICOS */}
      <DiagnosticsModal 
        isOpen={isDiagnosticsModalOpen}
        onClose={handleCloseDiagnosticsModal}
      />
    </div>
  );
}