import React, { useState, useEffect } from 'react';

const ClientDataForm = ({ client, onUpdate }) => {
    const [formData, setFormData] = useState({
        name: '',
        company_email: '',
        plan_type: 'basic',
    });
    const [feedback, setFeedback] = useState({ message: '', type: '' });

    // Sincronizar el estado del formulario cuando los datos del cliente cambian
    useEffect(() => {
        if (client) {
            setFormData({
                name: client.name || '',
                company_email: client.company_email || '',
                plan_type: client.plan_type || 'basic',
            });
        }
    }, [client]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFeedback({ message: '', type: '' });
        try {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
            const response = await fetch(`${apiUrl}/tenants/${client.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error al actualizar');
            }
            
            setFeedback({ message: '¡Datos actualizados con éxito!', type: 'success' });
            if (onUpdate) {
                onUpdate(); // Llama a la función para refrescar la lista principal si es necesario
            }

        } catch (error) {
            setFeedback({ message: error.message, type: 'error' });
        }
    };

    if (!client) return null;

    return (
        <div className="bg-white p-6 rounded-lg shadow-inner">
            <h3 className="text-lg font-bold text-gray-800 mb-6">Editar Información de la Empresa</h3>
            
            {feedback.message && (
                <div className={`p-3 mb-4 rounded-md text-sm ${
                    feedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                    {feedback.message}
                </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Nombre de la Empresa */}
                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-600">Nombre de la Empresa</label>
                    <input type="text" name="name" id="name" value={formData.name} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500"/>
                </div>
                {/* Email de Contacto */}
                <div>
                    <label htmlFor="company_email" className="block text-sm font-medium text-gray-600">Email de Contacto</label>
                    <input type="email" name="company_email" id="company_email" value={formData.company_email} onChange={handleInputChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500"/>
                </div>
                {/* Plan del Cliente */}
                <div>
                    <label htmlFor="plan_type" className="block text-sm font-medium text-gray-600">Plan</label>
                    <select id="plan_type" name="plan_type" value={formData.plan_type} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 p-2">
                        <option value="basic">Básico</option>
                        <option value="premium">Premium</option>
                        <option value="enterprise">Enterprise</option>
                    </select>
                </div>

                <div className="pt-4 flex justify-end">
                    <button type="submit" className="px-5 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                        Guardar Cambios
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ClientDataForm;
