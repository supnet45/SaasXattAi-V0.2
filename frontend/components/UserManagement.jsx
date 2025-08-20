import React, { useState, useEffect } from 'react';
import UserEditModal from './UserEditModal'; // Importamos el modal

const UserManagement = ({ tenantId }) => { // Aceptamos la prop tenantId
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // --- Estado para el modal ---
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null); // null para crear, objeto para editar

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

    // Función para obtener los usuarios de la API
    const fetchUsers = async () => {
        if (!tenantId) {
            setError("No se ha especificado un ID de cliente.");
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            // Usamos un endpoint que pueda filtrar usuarios por tenant
            const response = await fetch(`${apiUrl}/users?tenantId=${tenantId}`);
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || `Error HTTP: ${response.status}`);
            }
            const data = await response.json();
            setUsers(data);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [tenantId]); // Se vuelve a ejecutar si el tenantId cambia

    // --- Handlers para el modal ---
    const handleOpenModal = (user = null) => {
        setEditingUser(user); // Si no se pasa usuario, es para crear
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSaveUser = async (formData, userId) => {
        const isEditing = Boolean(userId);
        const endpoint = isEditing ? `${apiUrl}/users/${userId}` : `${apiUrl}/users`;
        const method = isEditing ? 'PUT' : 'POST';

        // En modo edición, no enviamos el campo de contraseña si está vacío
        const payload = { ...formData, tenant_id: tenantId };
        if (isEditing && !payload.password) {
            delete payload.password;
        }

        const response = await fetch(endpoint, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || "No se pudo guardar el usuario.");
        }

        fetchUsers(); // Recargar la lista de usuarios tras el éxito
    };
    
    // Renderizado condicional
    if (loading) return <div className="text-center p-8 text-gray-500">Cargando usuarios...</div>;
    if (error) return <div className="text-center p-8 text-red-600 bg-red-100 rounded-lg">Error: {error}</div>;

    return (
        <div className="p-4 sm:p-6">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Gestión de Usuarios</h2>
                <button 
                    onClick={() => handleOpenModal()} 
                    className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    + Añadir Usuario
                </button>
            </div>
            <div className="bg-white rounded-xl shadow-md overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rol</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {users.length > 0 ? (
                            users.map((user) => (
                                <tr key={user.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full capitalize ${
                                            user.role === 'admin' ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-800'
                                        }`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-4">
                                        <button onClick={() => handleOpenModal(user)} className="text-indigo-600 hover:text-indigo-900">Editar</button>
                                        <button className="text-red-600 hover:text-red-900">Eliminar</button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="4" className="px-6 py-8 text-center text-sm text-gray-500">
                                    No se encontraron usuarios para esta empresa.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* --- Renderizado del Modal --- */}
            <UserEditModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSave={handleSaveUser}
                userData={editingUser}
            />
        </div>
    );
};

export default UserManagement;
