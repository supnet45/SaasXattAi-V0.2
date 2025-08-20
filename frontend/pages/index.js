import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
// Componentes de WhatsApp comentados temporalmente para diagnóstico
// import WhatsAppConnectionTab from '../components/WhatsAppConnectionTab';
// import WhatsAppProfileTab from '../components/WhatsAppProfileTab';
// import { WhatsAppProvider } from '../context/WhatsAppContext';

export default function Home() {
  const [activeTab, setActiveTab] = useState('connection');
  const router = useRouter();
  
  // Redirección inteligente: solo si no hay token
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      // Solo redirigir si no hay token de autenticación
      router.push('/login');
    }
  }, [router]);
  
  return (
    // <WhatsAppProvider> - Comentado temporalmente para diagnóstico
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Panel de WhatsApp</h1>
        
        {/* Navegación de pestañas */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('connection')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'connection'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Conexión WhatsApp
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'profile'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Perfil y Estadísticas
            </button>
          </nav>
        </div>

        {/* Contenido de las pestañas - Componentes comentados temporalmente para diagnóstico */}
        <div className="mt-6">
          {/* {activeTab === 'connection' && <WhatsAppConnectionTab />} */}
          {/* {activeTab === 'profile' && <WhatsAppProfileTab />} */}
          
          {/* Mensaje temporal mientras los componentes están desactivados */}
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h2 className="text-xl font-bold mb-2">Componentes WhatsApp - Desactivados Temporalmente</h2>
            <p>Los componentes de WhatsApp han sido desactivados temporalmente para diagnosticar problemas de rendimiento.</p>
            <p className="mt-2 text-sm text-yellow-700">Los componentes se irán reactivando uno por uno para identificar la causa de las solicitudes HTTP excesivas.</p>
          </div>
        </div>
      </div>
    </div>
    // </WhatsAppProvider> - Comentado temporalmente para diagnóstico
  );
}
