import React, { useState, useEffect } from 'react';

const UserEditModal = ({ isOpen, onClose, onSave, userData }) => {
    const isEditing = Boolean(userData); // Determina si estamos en modo edición
    const initialFormState = {
        name: '',
        email: '',
        password: '',
        role: 'user',
    };

    const [formData, setFormData] = useState(initialFormState);
    const [error, setError] = useState(null);
    const [showPassword, setShowPassword] = useState(false); // Estado para mostrar/ocultar contraseña

    useEffect(() => {
        if (isOpen) {
            if (isEditing) {
                // Si estamos editando, llenamos el formulario con los datos del usuario.
                // Omitimos la contraseña por seguridad.
                setFormData({
                    name: userData.name,
                    email: userData.email,
                    password: '', // La contraseña no se precarga
                    role: userData.role,
                });
            } else {
                // Si estamos creando, reseteamos el formulario.
                setFormData(initialFormState);
            }
            setError(null); // Limpiar errores al abrir
        }
    }, [isOpen, userData, isEditing]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        // Validar que en modo creación, la contraseña no esté vacía.
        if (!isEditing && !formData.password) {
            setError("La contraseña es requerida para nuevos usuarios.");
            return;
        }

        try {
            await onSave(formData, userData?.id);
            onClose(); // Cerrar el modal en caso de éxito
        } catch (err) {
            setError(err.message || "Ocurrió un error al guardar.");
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 transition-opacity">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
                <h2 className="text-xl font-bold text-gray-800 mb-4">
                    {isEditing ? 'Editar Usuario' : 'Añadir Nuevo Usuario'}
                </h2>
                
                {error && <div className="bg-red-100 text-red-700 p-3 rounded-md mb-4 text-sm">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        {/* Nombre del Usuario */}
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-600">Nombre Completo</label>
                            <input type="text" name="name" id="name" value={formData.name} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"/>
                        </div>
                        {/* Email */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-600">Email</label>
                            <input type="email" name="email" id="email" value={formData.email} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"/>
                        </div>
                        {/* Contraseña */}
                        <div className="relative">
                            <label htmlFor="password" className="block text-sm font-medium text-gray-600">Contraseña</label>
                            <input type={showPassword ? 'text' : 'password'} name="password" id="password" value={formData.password} onChange={handleInputChange} placeholder={isEditing ? 'Dejar en blanco para no cambiar' : ''} required={!isEditing} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"/>
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500"
                            >
                                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                            </button>
                        </div>
                        {/* Rol */}
                        <div>
                            <label htmlFor="role" className="block text-sm font-medium text-gray-600">Rol</label>
                            <select name="role" id="role" value={formData.role} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500">
                                <option value="user">Usuario</option>
                                <option value="admin">Administrador</option>
                            </select>
                        </div>
                    </div>
                    <div className="mt-6 flex justify-end space-x-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Cancelar</button>
                        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Guardar Cambios</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default UserEditModal;
