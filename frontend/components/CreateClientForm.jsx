import React, { useState } from 'react';

export default function CreateClient() {
  const [formData, setFormData] = useState({
    companyName: '',
    companyEmail: '',
    companyPhone: '',
    companyWebsite: '',
    clientStatus: 'active', // Valor predeterminado
    planType: 'basic', // Añadido
    adminName: '',
    adminEmail: '',
    adminPassword: '',
    confirmPassword: '',
  });
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // Estado para mostrar/ocultar contraseñas
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // Estado para confirmar contraseña

  // Maneja los cambios en los campos del formulario
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Maneja el envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedbackMessage(null); // Limpiar mensajes previos

    if (formData.adminPassword !== formData.confirmPassword) {
      setIsSuccess(false);
      setFeedbackMessage('Las contraseñas no coinciden.');
      return;
    }

    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/tenants`; // Usar la nueva variable
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.status === 201) {
        setIsSuccess(true);
        setFeedbackMessage('Cliente creado exitosamente.');
        setFormData({
          companyName: '',
          companyEmail: '',
          companyPhone: '',
          companyWebsite: '',
          clientStatus: 'active',
          planType: 'basic',
          adminName: '',
          adminEmail: '',
          adminPassword: '',
          confirmPassword: '',
        }); // Limpiar formulario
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
    <div className="bg-white shadow-lg rounded-lg p-8 w-full">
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
        <div className="grid grid-cols-3 gap-4">
          {/* Nombre de la Empresa */}
          <div>
            <label htmlFor="companyName" className="block text-sm font-medium text-gray-700">
              Nombre de la Empresa
            </label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              value={formData.companyName}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              required
            />
          </div>

          {/* Email de Contacto */}
          <div>
            <label htmlFor="companyEmail" className="block text-sm font-medium text-gray-700">
              Email de Contacto
            </label>
            <input
              type="email"
              id="companyEmail"
              name="companyEmail"
              value={formData.companyEmail}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              required
            />
          </div>

          {/* Teléfono */}
          <div>
            <label htmlFor="companyPhone" className="block text-sm font-medium text-gray-700">
              Teléfono
            </label>
            <input
              type="text"
              id="companyPhone"
              name="companyPhone"
              value={formData.companyPhone}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            />
          </div>

          {/* Sitio Web */}
          <div>
            <label htmlFor="companyWebsite" className="block text-sm font-medium text-gray-700">
              Sitio Web
            </label>
            <input
              type="text"
              id="companyWebsite"
              name="companyWebsite"
              value={formData.companyWebsite}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            />
          </div>

          {/* Nombre del Administrador */}
          <div>
            <label htmlFor="adminName" className="block text-sm font-medium text-gray-700">
              Nombre del Administrador
            </label>
            <input
              type="text"
              id="adminName"
              name="adminName"
              value={formData.adminName}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              required
            />
          </div>

          {/* Email del Administrador */}
          <div>
            <label htmlFor="adminEmail" className="block text-sm font-medium text-gray-700">
              Email del Administrador
            </label>
            <input
              type="email"
              id="adminEmail"
              name="adminEmail"
              value={formData.adminEmail}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              required
            />
          </div>

          {/* Contraseña */}
          <div className="relative">
            <label htmlFor="adminPassword" className="block text-sm font-medium text-gray-700">
              Contraseña
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              id="adminPassword"
              name="adminPassword"
              value={formData.adminPassword}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500"
              onClick={() => setShowPassword(!showPassword)}
            >
              <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
            </button>
          </div>

          {/* Confirmar Contraseña */}
          <div className="relative">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
              Confirmar Contraseña
            </label>
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <i className={`bi ${showConfirmPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
            </button>
          </div>

          {/* Plan del Cliente */}
          <div className="mb-4">
            <label htmlFor="plan_type" className="block text-sm font-medium text-gray-700">
              Plan
            </label>
            <select
              id="plan_type"
              name="planType"
              value={formData.planType}
              onChange={handleInputChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2"
            >
              <option value="basic">Básico</option>
              <option value="premium">Premium</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
        </div>

        {/* Botón de Envío */}
        <button
          type="submit"
          className="mt-6 w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Crear Cliente
        </button>
      </form>
    </div>
  );
}
