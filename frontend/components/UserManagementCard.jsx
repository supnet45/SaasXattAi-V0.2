// frontend/components/UserManagementCard.jsx
import React, { useState } from 'react';

export default function UserManagementCard() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'agent', // Default role
    password: '',
  });

  // Datos de prueba hardcodeados para el listado de usuarios
  const [users, setUsers] = useState([
    { name: 'Usuario Demo 1', email: 'demo1@ejemplo.com', role: 'agent' },
    { name: 'Usuario Demo 2', email: 'demo2@ejemplo.com', role: 'administrator' },
  ]);

  // Alterna la visibilidad del formulario de creación
  const toggleFormVisibility = () => {
    setIsFormVisible(!isFormVisible);
    // Limpia el formulario cuando se oculta
    if (isFormVisible) {
      setFormData({ name: '', email: '', role: 'agent', password: '' });
    }
  };

  // Maneja los cambios en los inputs del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Simula el guardado de un usuario (por ahora, solo lo añade a la lista local)
  const handleSaveUser = (e) => {
    e.preventDefault(); // Prevenir recarga de la página si es parte de un formulario HTML

    // Aquí irían las validaciones básicas de frontend si no están ya en el backend
    if (!formData.name || !formData.email || !formData.password) {
      alert('Por favor, completa todos los campos requeridos.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      alert('El formato del email es inválido.');
      return;
    }
    if (formData.password.length < 6) { // Ejemplo de validación mínima de contraseña
      alert('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    // Lógica para añadir el usuario a la lista visual
    setUsers([...users, formData]);
    // Limpiar formulario y ocultarlo tras guardar
    setFormData({ name: '', email: '', role: 'agent', password: '' });
    setIsFormVisible(false);

    alert('Usuario guardado localmente (sin conexión a API aún).');
    // En una fase posterior, aquí se haría la llamada a tu API de backend
    // para crear el usuario real en la base de datos y en Chatwoot.
  };

  // Lógica de Edición (placeholder)
  const handleEditUser = (userToEdit) => {
    alert(`Editar usuario: ${userToEdit.name}`);
    // Aquí se implementaría la lógica para cargar los datos en el formulario de edición
  };

  // Lógica de Eliminación (placeholder)
  const handleDeleteUser = (userToDelete) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar a ${userToDelete.name}?`)) {
      setUsers(users.filter(user => user.email !== userToDelete.email)); // Eliminar por email de ejemplo
      alert(`Usuario ${userToDelete.name} eliminado localmente.`);
      // Aquí se haría la llamada a tu API de backend para eliminar el usuario real
    }
  };


  return (
    // CORRECCIÓN: Añadir clase para que ocupe las 3 columnas
    <div className="bg-white rounded-xl shadow-lg p-6 col-span-full"> {/* <-- CAMBIO CLAVE AQUÍ */}
      {/* Encabezado de la Tarjeta */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-[#3C3C3B]">Gestión de Usuarios</h2>
        <button
          className="text-[#E30613] text-2xl p-1 rounded-full hover:bg-gray-100 transition-colors duration-200"
          onClick={toggleFormVisibility}
        >
          {isFormVisible ? '−' : '+'} {/* Usamos guion y más por simplicidad */}
        </button>
      </div>

      {/* Formulario de Creación de Usuario (Visible/Oculto) */}
      {isFormVisible && (
        <form onSubmit={handleSaveUser} className="mb-6 border-t border-gray-200 pt-4 mt-4">
          <h3 className="text-lg font-medium text-[#3C3C3B] mb-4">Crear Nuevo Usuario</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Nombre */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                Nombre:
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 bg-gray-50 text-[#3C3C3B]"
                required
              />
            </div>
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email:
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 bg-gray-50 text-[#3C3C3B]"
                required
              />
            </div>
            {/* Rol */}
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                Rol:
              </label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 bg-gray-50 text-[#3C3C3B]"
              >
                <option value="administrator">Administrator</option>
                <option value="agent">Agent</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            {/* Clave */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Clave:
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 bg-gray-50 text-[#3C3C3B]"
                required
              />
              {/* Aquí se podría integrar el icono de ojo para mostrar/ocultar contraseña si se necesita */}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="submit" // Cambiado a submit para que el formulario dispare handleSaveUser
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {/* Listado de Usuarios */}
      <div className="overflow-x-auto"> {/* Contenedor para scroll horizontal en móviles */}
        <table className="min-w-full divide-y divide-gray-200 border border-gray-200 rounded-lg">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">Nombre</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">Email</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">Rol</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user, index) => (
              <tr key={index}>
                <td className="px-4 py-2 whitespace-nowrap text-sm font-medium text-[#3C3C3B]">{user.name}</td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{user.role}</td>
                <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">
                  <button 
                    className="text-blue-600 hover:text-blue-900 mr-2"
                    onClick={() => handleEditUser(user)}
                  >
                    Editar
                  </button>
                  <button 
                    className="text-red-600 hover:text-red-900"
                    onClick={() => handleDeleteUser(user)}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
