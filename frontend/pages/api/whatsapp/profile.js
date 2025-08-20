import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

/**
 * API Proxy para WhatsApp Profile
 * 
 * Este endpoint funciona como un proxy para el backend real,
 * reenviando las solicitudes al servidor backend y devolviendo la respuesta.
 */
export default async function handler(req, res) {
  // Solo permitir solicitudes GET
  if (req.method !== 'GET') {
    return res.status(405).json({ 
      status: 'error', 
      error: 'Método no permitido' 
    });
  }

  try {
    // Obtener el token de autorización
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ 
        status: 'error', 
        error: 'Se requiere token de autenticación' 
      });
    }

    // Hacer la solicitud al backend real
    const response = await axios.get(`${API_BASE_URL}/whatsapp/profile`, {
      headers: {
        'Authorization': authHeader
      }
    });

    // Devolver la respuesta del backend
    return res.status(200).json(response.data);
  } catch (error) {
    console.error('Error en proxy /api/whatsapp/profile:', error);

    // Si tenemos una respuesta del backend, reenviarla
    if (error.response) {
      const { status, data } = error.response;
      return res.status(status).json(data);
    }

    // Si es un error de red u otro tipo de error
    return res.status(500).json({ 
      status: 'error', 
      error: 'Error al conectar con el backend'
    });
  }
}
