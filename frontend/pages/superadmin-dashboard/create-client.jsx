import React, { useState } from 'react';

export default function CreateClient() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
  });
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Maneja los cambios en los campos del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Maneja el envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedbackMessage(null); // Limpiar mensajes previos

    try {
      const response = await fetch('/api/tenants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.status === 201) {
        setIsSuccess(true);
        setFeedbackMessage('Cliente creado exitosamente.');
        setFormData({ name: '', email: '' }); // Limpiar formulario
      } else {
        const errorData = await response.json();
        setIsSuccess(false);
        setFeedbackMessage(errorData.message || 'Error al crear el cliente.');
      }
    } catch (error) {
      setIsSuccess(false);
      setFeedbackMessage('Error de red. Por favor, intenta nuevamente.');
    }
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-8 w-full max-w-md">
      <h1 className="text-2xl font-semibold text-gray-700 mb-6">Crear Nuevo Cliente</h1>

      {/* Mensaje de Feedback */}
      {feedbackMessage && (
        <div
          className={`mb-4 p-3 rounded ${
            isSuccess ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {feedbackMessage}
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit}>
        {/* Nombre de la Empresa */}
        <div className="mb-4">
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Nombre de la Empresa
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            required
          />
        </div>

        {/* Email de Contacto */}
        <div className="mb-4">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            Email de Contacto
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            required
          />
        </div>

        {/* Botón de Envío */}
        <button
          type="submit"
          className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Crear Cliente
        </button>
      </form>
    </div>
  );
}
