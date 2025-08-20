// frontend/pages/superadmin-dashboard.jsx
import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Sidebar from '../components/Sidebar'; // Importa el nuevo componente Sidebar
import UserManagementCard from '../components/UserManagementCard';
import ClientList from '../components/ClientList';
import CreateClientForm from '../components/CreateClientForm';

const DashboardPage = () => {
  const router = useRouter();
  const [activeNavItem, setActiveNavItem] = useState('dashboard'); // Estado para el ítem activo

  const handleSidebarSelect = (itemId) => {
    if (itemId === 'logout') {
      handleLogout();
    } else {
      setActiveNavItem(itemId);
    }
  };

  const handleLogout = () => {
    console.log('Cerrando sesión...');
    router.push('/login');
  };

  const renderMainContent = () => {
    switch (activeNavItem) {
      case 'list_users':
        return <UserManagementCard />;
      case 'client_list':
        return <ClientList />;
      case 'create_client':
        return <CreateClientForm />;
      case 'dashboard':
        return (
          <div className="p-6 bg-white rounded-lg shadow-md">
            <h1 className="text-xl font-bold">Bienvenido al Dashboard</h1>
            <p className="mt-2 text-gray-600">Selecciona una opción del menú para comenzar.</p>
          </div>
        );
      default:
        return (
          <div className="p-6 bg-white rounded-lg shadow-md">
            <h1 className="text-xl font-bold">Contenido no disponible</h1>
            <p className="mt-2 text-gray-600">Por favor, selecciona una opción válida del menú.</p>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-xatt-light-bg">
      {/* Barra Lateral */}
      <Sidebar onSelectItem={handleSidebarSelect} />

      {/* Contenido Principal */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm p-4 flex items-center justify-between z-10 border-b">
          <div className="flex-1 max-w-lg">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                <i className="bi bi-search text-gray-400"></i>
              </span>
              <input
                type="search"
                placeholder="Buscar en XattAi..."
                className="w-full py-2 pl-10 pr-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              />
            </div>
          </div>
          <div className="flex items-center space-x-5">
            <button className="text-gray-500 hover:text-indigo-500">
              <i className="bi bi-bell text-xl"></i>
            </button>
            <button className="text-gray-500 hover:text-indigo-500">
              <i className="bi bi-question-circle text-xl"></i>
            </button>
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold">V</div>
              <span className="text-sm font-medium text-gray-700 hidden md:block">Victor SuperAd</span>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-8">{renderMainContent()}</div>
      </main>
    </div>
  );
};

export default DashboardPage;