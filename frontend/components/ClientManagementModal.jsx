import React, { useState } from 'react';
import ClientDataForm from './ClientDataForm';
import UserManagement from './UserManagement'; // Importa el componente UserManagement

const ClientManagementModal = ({ isOpen, onClose, client, onUpdate }) => {
    const [activeTab, setActiveTab] = useState('datos'); // 'datos' o 'usuarios'

    if (!isOpen || !client) return null;

    const renderContent = () => {
        switch (activeTab) {
            case 'datos':
                // Reemplaza el div placeholder con el formulario
                return <ClientDataForm client={client} onUpdate={onUpdate} />;
            case 'usuarios':
                // Reemplaza el div placeholder con el componente UserManagement
                return <UserManagement tenantId={client.id} />;
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-70" onClick={onClose}>
            <div 
                className="bg-gray-100 rounded-xl shadow-2xl w-full max-w-4xl h-[90vh] mx-auto flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Cabecera del Modal */}
                <header className="flex justify-between items-center p-4 border-b border-gray-200 bg-white rounded-t-xl">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">Gestionar Cliente</h2>
                        <p className="text-sm text-gray-500">{client.name}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </header>

                {/* Pestañas de Navegación */}
                <nav className="flex space-x-2 p-2 bg-white border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab('datos')}
                        className={`px-4 py-2 text-sm font-medium rounded-md ${
                            activeTab === 'datos' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        Datos de la Cuenta
                    </button>
                    <button
                        onClick={() => setActiveTab('usuarios')}
                        className={`px-4 py-2 text-sm font-medium rounded-md ${
                            activeTab === 'usuarios' ? 'bg-indigo-100 text-indigo-700' : 'text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        Usuarios
                    </button>
                </nav>

                {/* Contenido de la Pestaña Activa */}
                <main className="p-6 overflow-y-auto flex-1">
                    {renderContent()}
                </main>
            </div>
        </div>
    );
};

export default ClientManagementModal;
