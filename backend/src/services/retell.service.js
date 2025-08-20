// backend/src/services/retell.service.js

const axios = require('axios');

/**
 * Servicio refactorizado para Retell.ai compatible con arquitectura multi-tenant
 * Integra con SessionManager, Socket.IO namespaces y autenticación JWT
 */
class RetellService {
    constructor(io = null, sessionManager = null) {
        // ✅ Integración con Socket.IO y SessionManager
        this.io = io;
        this.sessionManager = sessionManager;
        
        // ✅ Configuración desde variables de entorno
        this.apiKey = process.env.RETELL_API_KEY;
        this.llmId = process.env.RETELL_LLM_ID;
        this.apiBase = process.env.RETELL_API_BASE || 'https://api.retellai.com';
        this.apiVersion = 'v2';
        this.apiUrl = this.apiBase;
        
        // ✅ Validación inicial
        this._validateConfiguration();
        
        // ✅ Logging estructurado
        this._log('info', 'RetellService inicializado', {
            apiUrl: this.apiUrl,
            hasSocketIO: !!this.io,
            hasSessionManager: !!this.sessionManager
        });
    }

    /**
     * Logging estructurado consistente con el server
     */
    _log(level = 'info', message, data = null) {
        const timestamp = new Date().toISOString();
        const prefix = `[${timestamp}] [${level.toUpperCase()}] [RetellService]`;
        
        const logFunction = {
            'error': console.error,
            'warn': console.warn,
            'info': console.log,
            'debug': console.log
        }[level] || console.log;
        
        if (data) {
            logFunction(`${prefix} ${message}`, data);
        } else {
            logFunction(`${prefix} ${message}`);
        }
    }

    /**
     * Validación de configuración inicial
     */
    _validateConfiguration() {
        const errors = [];
        
        if (!this.apiKey || this.apiKey === 'rtk_tu_clave_api_aqui') {
            errors.push('RETELL_API_KEY no está configurada correctamente');
        }
        
        if (!this.llmId) {
            this._log('warn', 'RETELL_LLM_ID no está configurado, se usará valor por defecto');
        }
        
        if (errors.length > 0) {
            this._log('error', 'Errores de configuración detectados', { errors });
            throw new Error(`Configuración de Retell inválida: ${errors.join(', ')}`);
        }
    }

    /**
     * Obtiene headers para autenticación con Retell.ai
     */
    _getHeaders() {
        return {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'User-Agent': 'WhatsApp-Multi-tenant-Platform/1.0'
        };
    }

    /**
     * Emite evento a través de Socket.IO con información de tenant
     */
    _emitToTenant(tenantId, event, data, namespace = 'whatsapp') {
        if (!this.io || !tenantId) return;
        
        try {
            const targetNamespace = this.io.of(`/${namespace}`);
            targetNamespace.to(tenantId.toString()).emit(event, {
                ...data,
                tenantId,
                timestamp: Date.now(),
                service: 'retell'
            });
            
            this._log('debug', `Evento emitido a tenant ${tenantId}`, { event, namespace });
        } catch (error) {
            this._log('error', 'Error emitiendo evento Socket.IO', { 
                error: error.message, 
                tenantId, 
                event 
            });
        }
    }

    /**
     * Manejo unificado de errores HTTP
     */
    _handleAxiosError(error, operation, tenantId = null) {
        const errorInfo = {
            operation,
            message: error.message,
            tenantId
        };

        if (error.response) {
            errorInfo.status = error.response.status;
            errorInfo.data = error.response.data;
            errorInfo.url = error.config?.url;
            
            this._log('error', `Error HTTP en ${operation}`, errorInfo);
            
            // ✅ Emitir error a tenant específico
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_error', {
                    operation,
                    status: error.response.status,
                    message: error.response.data?.message || 'Error de API'
                });
            }
            
            // Mejorar mensaje de error basado en código HTTP
            switch (error.response.status) {
                case 401:
                    throw new Error('API key de Retell.ai inválida o expirada');
                case 403:
                    throw new Error('Acceso denegado a la API de Retell.ai');
                case 404:
                    throw new Error('Recurso no encontrado en Retell.ai');
                case 429:
                    throw new Error('Límite de rate limit de Retell.ai excedido');
                default:
                    throw new Error(`Error ${error.response.status}: ${error.response.data?.message || 'Error desconocido'}`);
            }
        } else {
            this._log('error', `Error de conexión en ${operation}`, errorInfo);
            throw new Error(`Error de conexión con Retell.ai: ${error.message}`);
        }
    }

    /**
     * Verificación de salud del servicio (compatible con multi-tenant)
     */
    async checkHealth(tenantId = null) {
        try {
            this._log('info', 'Verificando salud del servicio Retell', { tenantId });
            
            const status = {
                hasApiKey: !!this.apiKey && this.apiKey !== 'rtk_tu_clave_api_aqui',
                hasLlmId: !!this.llmId,
                apiUrl: this.apiBase,
                tenantId,
                timestamp: Date.now()
            };
            
            if (!status.hasApiKey) {
                throw new Error('RETELL_API_KEY no está configurada correctamente');
            }
            
            // ✅ Probar conectividad con API
            try {
                await this.listAgents(tenantId, 1); // Listar solo 1 agente para probar
                status.apiConnectivity = true;
            } catch (error) {
                status.apiConnectivity = false;
                status.apiError = error.message;
            }
            
            this._log('info', 'Verificación de salud completada', status);
            
            // ✅ Emitir estado a tenant
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_health_check', status);
            }
            
            return status;
        } catch (error) {
            this._log('error', 'Error en verificación de salud', { 
                error: error.message, 
                tenantId 
            });
            throw error;
        }
    }

    /**
     * Lista agentes de voz (multi-tenant aware)
     */
    async listAgents(tenantId, limit = 50) {
        const operation = 'listAgents';
        
        try {
            this._log('info', `Obteniendo lista de agentes`, { 
                tenantId, 
                limit,
                operation 
            });
            
            const response = await axios.get(`${this.apiUrl}/list-agents`, {
                headers: this._getHeaders(),
                params: limit ? { limit } : undefined,
                timeout: 10000 // 10 segundos timeout
            });

            const agents = response.data;
            
            this._log('info', `Agentes obtenidos exitosamente`, { 
                count: Array.isArray(agents) ? agents.length : 'unknown',
                tenantId 
            });
            
            // ✅ Emitir evento de éxito
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_agents_updated', {
                    agents,
                    count: Array.isArray(agents) ? agents.length : 0
                });
            }
            
            return agents;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Crea un nuevo agente (multi-tenant con validaciones)
     */
    async createAgent(agentData, tenantId) {
        const operation = 'createAgent';
        
        try {
            this._log('info', 'Iniciando creación de agente', { 
                tenantId,
                agentName: agentData.agent_name,
                operation 
            });
            
            // ✅ Validación de datos de entrada
            if (!agentData.voice_id) {
                throw new Error('voice_id es requerido para crear un agente');
            }
            
            // ✅ SIMPLIFICADO: Payload mínimo que sabemos que funciona
            const payload = {
                llm_id: agentData.llm_id || this.llmId,
                voice_id: agentData.voice_id,
                agent_name: agentData.agent_name || `Agente-${tenantId}-${Date.now()}`
            };
            
            this._log('debug', 'Enviando payload simplificado a Retell.ai', { 
                payload,
                tenantId 
            });
            
            const response = await axios.post(
                `${this.apiUrl}/create-agent`,
                payload,
                {
                    headers: this._getHeaders(),
                    timeout: 15000 // 15 segundos para creación
                }
            );
            
            const createdAgent = response.data;
            
            this._log('info', 'Agente creado exitosamente', { 
                agentId: createdAgent.agent_id,
                tenantId,
                agentName: createdAgent.agent_name 
            });
            
            // ✅ Emitir evento de éxito
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_agent_created', {
                    agent: createdAgent,
                    operation: 'create'
                });
            }
            
            return createdAgent;
            
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Elimina un agente (multi-tenant con validaciones)
     */
    async deleteAgent(agentId, tenantId) {
        const operation = 'deleteAgent';
        
        try {
            if (!agentId) {
                throw new Error('agentId es requerido para eliminar un agente');
            }
            
            this._log('info', `Eliminando agente ${agentId}`, { 
                tenantId,
                agentId,
                operation 
            });
            
            const response = await axios.delete(`${this.apiUrl}/delete-agent/${agentId}`, {
                headers: this._getHeaders(),
                timeout: 10000
            });
            
            this._log('info', 'Agente eliminado exitosamente', { 
                agentId,
                tenantId 
            });
            
            // ✅ Emitir evento de eliminación
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_agent_deleted', {
                    agentId,
                    operation: 'delete'
                });
            }
            
            return response.data;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Lista llamadas (multi-tenant)
     */
    async listCalls(tenantId, limit = 50) {
        const operation = 'listCalls';
        
        try {
            this._log('info', 'Obteniendo historial de llamadas', { 
                tenantId,
                limit,
                operation 
            });
            
            // ✅ AÑADIR ANTES de la petición axios:
            console.log('🔍 [RetellService] Enviando petición a Retell.ai:', {
                url: `${this.apiUrl}/v2/list-calls`,
                headers: this._getHeaders(),
                body: { sort_order: "descending", limit: limit || 50 }
            });

            const response = await axios.post(
                `${this.apiUrl}/v2/list-calls`,
                {
                    sort_order: "descending",
                    limit: limit || 50
                },
                {
                    headers: this._getHeaders(),
                    timeout: 10000
                }
            );

            // ✅ AÑADIR DESPUÉS de recibir respuesta:
            console.log('📡 [RetellService] Respuesta de Retell.ai:', {
                status: response.status,
                statusText: response.statusText,
                data: response.data,
                headers: response.headers
            });

            const calls = response.data;
            
            this._log('info', 'Llamadas obtenidas exitosamente', { 
                count: Array.isArray(calls) ? calls.length : 'unknown',
                tenantId 
            });
            
            // ✅ Emitir evento
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_calls_updated', {
                    calls,
                    count: Array.isArray(calls) ? calls.length : 0
                });
            }
            
            return calls;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Obtiene detalles de una llamada específica
     */
    async getCall(callId, tenantId) {
        const operation = 'getCall';
        
        try {
            if (!callId) {
                throw new Error('callId es requerido');
            }
            
            this._log('info', `Obteniendo llamada ${callId}`, { 
                tenantId,
                callId,
                operation 
            });
            
            // ✅ Usar apiBase en vez de apiUrl (sin /v2)
            const response = await axios.get(`${this.apiBase}/get-call/${callId}`, {
                headers: this._getHeaders(),
                timeout: 10000
            });
            
            const callDetails = response.data;
            
            this._log('info', 'Detalles de llamada obtenidos', { 
                callId,
                tenantId,
                duration: callDetails.duration 
            });
            
            return callDetails;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Lista números telefónicos (multi-tenant)
     */
    async listPhoneNumbers(tenantId) {
        const operation = 'listPhoneNumbers';
        
        try {
            this._log('info', 'Obteniendo números telefónicos', { 
                tenantId,
                operation 
            });
            
            const response = await axios.get(`${this.apiUrl}/list-phone-numbers`, {
                headers: this._getHeaders(),
                timeout: 10000
            });

            const phoneNumbers = response.data;
            
            this._log('info', 'Números telefónicos obtenidos', { 
                count: Array.isArray(phoneNumbers) ? phoneNumbers.length : 'unknown',
                tenantId 
            });
            
            // ✅ Emitir evento
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_phone_numbers_updated', {
                    phoneNumbers,
                    count: Array.isArray(phoneNumbers) ? phoneNumbers.length : 0
                });
            }
            
            return phoneNumbers;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Actualiza un número telefónico
     */
    async updatePhoneNumber(phoneNumber, updateData, tenantId) {
        const operation = 'updatePhoneNumber';
        
        try {
            if (!phoneNumber) {
                throw new Error('phoneNumber es requerido');
            }
            
            this._log('info', `Actualizando número ${phoneNumber}`, { 
                tenantId,
                phoneNumber,
                operation 
            });
            
            const response = await axios.patch(
                `${this.apiUrl}/update-phone-number/${phoneNumber}`, 
                updateData, 
                {
                    headers: this._getHeaders(),
                    timeout: 10000
                }
            );
            
            this._log('info', 'Número telefónico actualizado', { 
                phoneNumber,
                tenantId 
            });
            
            // ✅ Emitir evento
            if (tenantId) {
                this._emitToTenant(tenantId, 'retell_phone_number_updated', {
                    phoneNumber,
                    updatedData: response.data,
                    operation: 'update'
                });
            }
            
            return response.data;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Obtiene detalles de un agente específico
     */
    async getAgentDetails(agentId, tenantId) {
        const operation = 'getAgentDetails';
        
        try {
            const response = await axios.get(`${this.apiUrl}/get-agent/${agentId}`, {
                headers: this._getHeaders(),
                timeout: 10000
            });
            
            return response.data;
        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Genera datos mock para desarrollo y cuentas nuevas
     */
    _getMockCalls(limit = 10) {
        const mockCalls = [];
        const now = Date.now();
        
        for (let i = 0; i < Math.min(limit, 5); i++) {
            mockCalls.push({
                call_id: `mock_call_${i + 1}`,
                call_type: "phone_call",
                call_status: i === 0 ? "completed" : (i === 1 ? "failed" : "completed"),
                start_timestamp: now - (i * 3600000), // Cada hora atrás
                end_timestamp: now - (i * 3600000) + (120000), // 2 minutos de duración
                duration_ms: 120000,
                transcript: `Llamada de ejemplo ${i + 1}. Esta es una conversación simulada para mostrar cómo se verían los datos.`,
                recording_url: null,
                agent_id: "agent_demo_001",
                to_number: `+1555000${100 + i}`,
                from_number: "+15551234567",
                direction: i % 2 === 0 ? "outbound" : "inbound",
                call_analysis: {
                    call_summary: `Resumen de la llamada ${i + 1}`,
                    user_sentiment: "Positive",
                    call_successful: i !== 1
                }
            });
        }
        
        return mockCalls;
    }

    /**
     * Lista conversaciones de chat para el tenant
     */
    async listChat(tenantId, limit = 50) {
        const operation = 'listChat';
        
        try {
            this._log('info', 'Obteniendo conversaciones de chat desde Retell.ai', { 
                tenantId, 
                limit, 
                operation 
            });

            const response = await axios.get(`${this.apiUrl}/list-chat`, {
                headers: this._getHeaders(),
                timeout: 10000
            });

            const chats = response.data || [];
            
            this._log('info', `${chats.length} conversaciones de chat obtenidas exitosamente`, {
                count: chats.length,
                tenantId,
                operation
            });

            return chats;

        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }

    /**
     * Obtiene información de concurrencia para el tenant
     */
    async getConcurrency(tenantId) {
        const operation = 'getConcurrency';
        
        try {
            this._log('info', 'Obteniendo información de concurrencia desde Retell.ai', { 
                tenantId,
                operation 
            });

            const response = await axios.get(`${this.apiUrl}/get-concurrency`, {
                headers: this._getHeaders(),
                timeout: 10000
            });

            const concurrencyData = response.data || {};
            
            this._log('info', 'Información de concurrencia obtenida exitosamente', {
                currentConcurrency: concurrencyData.current_concurrency,
                concurrencyLimit: concurrencyData.concurrency_limit,
                tenantId,
                operation
            });

            return concurrencyData;

        } catch (error) {
            this._handleAxiosError(error, operation, tenantId);
        }
    }
}

module.exports = RetellService;