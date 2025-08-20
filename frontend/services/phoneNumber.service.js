import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Este servicio llama al backend, no directamente a Retell.ai
// El backend se encarga de la autenticación con Retell.ai

// Configurar interceptor para manejo de errores
axios.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('Error en phoneNumberService:', error);
        
        if (error.response) {
            // Error de respuesta del servidor
            const status = error.response.status;
            const message = error.response.data?.message || 'Error del servidor';
            
            // Manejo específico para rate limiting
            if (status === 429) {
                throw new Error('Demasiadas solicitudes. Por favor, espera un momento antes de intentar nuevamente.');
            }
            
            // Otros errores HTTP
            throw new Error(message);
        } else if (error.request) {
            // Error de red
            throw new Error('Error de conexión. Verifica tu conexión a internet.');
        } else {
            // Error desconocido
            throw new Error('Error inesperado al procesar la solicitud.');
        }
    }
);

const phoneNumberService = {
    async listPhoneNumbers() {
        try {
            const response = await axios.get(`${API_BASE}/retell/phone-numbers`);
            return response.data;
        } catch (error) {
            console.error('Error al listar números telefónicos:', error);
            throw error;
        }
    },

    async getPhoneNumber(phoneNumber) {
        try {
            if (!phoneNumber) {
                throw new Error('Número telefónico requerido');
            }
            const response = await axios.get(`${API_BASE}/retell/phone-numbers/${phoneNumber}`);
            return response.data;
        } catch (error) {
            console.error(`Error al obtener número ${phoneNumber}:`, error);
            throw error;
        }
    },

    async updatePhoneNumber(phoneNumber, data) {
        try {
            if (!phoneNumber) {
                throw new Error('Número telefónico requerido');
            }
            if (!data || Object.keys(data).length === 0) {
                throw new Error('Datos de actualización requeridos');
            }
            
            const response = await axios.patch(`${API_BASE}/retell/phone-numbers/${phoneNumber}`, data, {
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            return response.data;
        } catch (error) {
            console.error(`Error al actualizar número ${phoneNumber}:`, error);
            throw error;
        }
    },

    async deletePhoneNumber(phoneNumber) {
        try {
            if (!phoneNumber) {
                throw new Error('Número telefónico requerido');
            }
            const response = await axios.delete(`${API_BASE}/retell/phone-numbers/${phoneNumber}`);
            return response.data;
        } catch (error) {
            console.error(`Error al eliminar número ${phoneNumber}:`, error);
            throw error;
        }
    },
};

export default phoneNumberService;
