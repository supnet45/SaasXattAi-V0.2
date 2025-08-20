/**
 * Statistics WhatsApp Service - Data Consumer
 * Consume datos procesados de whatsapp.service.js y los persiste en DB
 * Responsabilidades: Analytics, Persistencia, Reportes
 */

const { getPool } = require('../database/supabase');

class StatisticsWhatsAppService {
  constructor(whatsappService) {
    this.whatsappService = whatsappService;
    this.pool = getPool();
    this.sessionId = whatsappService.sessionId;
    this.isListening = false;
    
    this.log('StatisticsWhatsAppService inicializado', 'info', {
      sessionId: this.sessionId,
      hasProvider: !!whatsappService
    });
  }

  /**
   * Logging consistente con whatsapp.service.js
   */
  log(message, level = 'info', data = null) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [Statistics:${this.sessionId}] [${level.toUpperCase()}]`;
    
    const logFunction = {
      'error': console.error,
      'warn': console.warn,
      'info': console.log,
      'debug': console.log,
      'success': console.log
    }[level] || console.log;
    
    if (data) {
      logFunction(`${prefix} ${message}`, data);
    } else {
      logFunction(`${prefix} ${message}`);
    }
  }

  /**
   * ✅ Iniciar captura de eventos del provider
   */
  startCapturing() {
    if (this.isListening) {
      this.log('Ya está capturando eventos', 'warn');
      return;
    }

    this.log('Iniciando captura de eventos de WhatsApp', 'info');

    // Suscribirse a eventos del provider
    this.whatsappService.onDataEvent('message:captured', (data) => {
      this.handleMessageCaptured(data).catch(error => {
        this.log('Error procesando mensaje capturado', 'error', { 
          error: error.message,
          stack: error.stack 
        });
      });
    });

    this.whatsappService.onDataEvent('contact:activity', (data) => {
      this.handleContactActivity(data).catch(error => {
        this.log('Error procesando actividad de contacto', 'error', { 
          error: error.message,
          stack: error.stack 
        });
      });
    });

    this.isListening = true;
    this.log('Captura de eventos iniciada exitosamente', 'success');
  }

  /**
   * ✅ Detener captura de eventos
   */
  stopCapturing() {
    if (!this.isListening) return;

    this.whatsappService.offDataEvent('message:captured', this.handleMessageCaptured);
    this.whatsappService.offDataEvent('contact:activity', this.handleContactActivity);
    
    this.isListening = false;
    this.log('Captura de eventos detenida', 'info');
  }

  /**
   * ✅ Procesar mensaje capturado y guardarlo en DB
   */
  /**
   * ✅ MÉTODO CORREGIDO: Solo crear contactos únicos
   */
  async handleMessageCaptured(eventData) {
    const { tenantId, messageData } = eventData;
    
    try {
      // Solo procesar mensajes ENTRANTES
      if (messageData.fromMe) {
        this.log('Mensaje saliente ignorado', 'debug', { messageId: messageData.id });
        return;
      }

      // Extraer número de teléfono limpio
      const phoneNumber = messageData.from.split('@')[0];
      
      this.log('Procesando mensaje entrante', 'debug', {
        phoneNumber: phoneNumber,
        tenantId: tenantId,
        from: messageData.from
      });

      // Verificar si el contacto ya existe
      const exists = await this.contactExists(tenantId, phoneNumber);
      
      if (!exists) {
        // Crear nuevo contacto
        await this.createContact(tenantId, phoneNumber);
        this.log('Nuevo contacto creado', 'success', {
          tenantId: tenantId,
          phoneNumber: phoneNumber
        });
      } else {
        this.log('Contacto ya existe, no se duplica', 'debug', {
          phoneNumber: phoneNumber
        });
      }

    } catch (error) {
      this.log('Error procesando captura de contacto', 'error', {
        error: error.message,
        stack: error.stack,
        messageId: messageData?.id
      });
    }
  }

  /**
   * ✅ NUEVO: Verificar si contacto existe
   */
  async contactExists(tenantId, phoneNumber) {
    try {
      const client = await this.pool.connect();
      
      try {
        const result = await client.query(`
          SELECT COUNT(*) as count 
          FROM whatsapp_contacts 
          WHERE tenant_id = $1 AND phone_number = $2
        `, [tenantId, phoneNumber]);

        const count = parseInt(result.rows[0].count);
        
        this.log('Verificación de contacto existente', 'debug', {
          tenantId: tenantId,
          phoneNumber: phoneNumber,
          exists: count > 0
        });

        return count > 0;

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error verificando contacto existente', 'error', {
        error: error.message,
        tenantId: tenantId,
        phoneNumber: phoneNumber
      });
      return false; // En caso de error, asumir que no existe
    }
  }

  /**
   * ✅ NUEVO: Crear contacto único
   */
  async createContact(tenantId, phoneNumber) {
    try {
      const client = await this.pool.connect();
      
      try {
        await client.query(`
          INSERT INTO whatsapp_contacts (
            tenant_id, 
            phone_number, 
            created_at,
            updated_at
          ) VALUES ($1, $2, NOW(), NOW())
        `, [tenantId, phoneNumber]);

        this.log('Contacto insertado en BD', 'success', {
          tenantId: tenantId,
          phoneNumber: phoneNumber
        });

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error creando contacto', 'error', {
        error: error.message,
        tenantId: tenantId,
        phoneNumber: phoneNumber
      });
      throw error;
    }
  }

  // handleContactActivity eliminado (no se necesita por ahora)

  /**
   * ✅ API para frontend - Obtener lista de contactos con filtros
   */
  /**
   * ✅ ACTUALIZADO: Obtener contactos desde whatsapp_contacts (no whatsapp_chats)
   */
  async getContacts(filters = {}) {
/**
 * ✅ API para frontend - Obtener lista de contactos con filtros
 * CORREGIDO: Incluye TODOS los campos de la tabla whatsapp_contacts
 */
  const { search = '', limit = 50, offset = 0 } = filters;
  try {
    const client = await this.pool.connect();
    try {
      let query = `
        SELECT 
          id,
          tenant_id,
          phone_number,
          name,
          profile_picture_url,
          last_activity,
          is_business,
          whatsapp_id,
          metadata,
          created_at,
          updated_at,
          display_name,
          contact_email,
          city,
          address,
          country,
          company,
          notes,
          lead_status,
          source,
          status,
          tags
        FROM whatsapp_contacts 
        WHERE tenant_id = $1
      `;
      const params = [this.whatsappService.getTenantId()];
      let paramIndex = 2;

      // Filtro por búsqueda (número o nombre)
      if (search) {
        query += ` AND (phone_number ILIKE $${paramIndex} OR name ILIKE $${paramIndex} OR display_name ILIKE $${paramIndex})`;
        params.push(`%${search}%`);
        paramIndex++;
      }

      query += ` ORDER BY id ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      params.push(limit, offset);

      const result = await client.query(query, params);
      this.log('Contactos consultados desde whatsapp_contacts con campos completos', 'debug', {
        count: result.rows.length,
        filters: filters,
        tenantId: this.whatsappService.getTenantId()
      });
      return result.rows;
    } finally {
      client.release();
    }
  } catch (error) {
    this.log('Error consultando contactos', 'error', { error: error.message });
    return [];
  }
}

  /**
   * ✅ API para frontend - Obtener analytics básicos
   */
  async getBasicAnalytics(dateRange = {}) {
    const { startDate, endDate } = dateRange;
    
    try {
      const client = await this.pool.connect();
      
      try {
        let dateFilter = '';
        const params = [this.whatsappService.getTenantId()];
        
        if (startDate && endDate) {
          dateFilter = ' AND created_at BETWEEN $2 AND $3';
          params.push(startDate, endDate);
        }

        // Consulta de métricas básicas
        const metricsQuery = `
          SELECT 
            COUNT(*) as total_messages,
            COUNT(CASE WHEN from_me = true THEN 1 END) as sent_messages,
            COUNT(CASE WHEN from_me = false THEN 1 END) as received_messages,
            COUNT(DISTINCT chat_id) as unique_chats,
            COUNT(CASE WHEN has_media = true THEN 1 END) as media_messages
          FROM whatsapp_messages 
          WHERE tenant_id = $1 ${dateFilter}
        `;

        const result = await client.query(metricsQuery, params);
        const metrics = result.rows[0];

        this.log('Analytics calculados', 'debug', {
          totalMessages: metrics.total_messages,
          dateRange: dateRange
        });

        return {
          totalMessages: parseInt(metrics.total_messages),
          sentMessages: parseInt(metrics.sent_messages),
          receivedMessages: parseInt(metrics.received_messages),
          uniqueChats: parseInt(metrics.unique_chats),
          mediaMessages: parseInt(metrics.media_messages),
          calculatedAt: new Date().toISOString()
        };

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error calculando analytics', 'error', { error: error.message });
      return {
        totalMessages: 0,
        sentMessages: 0,
        receivedMessages: 0,
        uniqueChats: 0,
        mediaMessages: 0,
        error: error.message
      };
    }
  }

  /**
   * ✅ API para frontend - Actualizar etiquetas de contacto
   */
  async updateContactTags(chatId, tags) {
    try {
      const client = await this.pool.connect();
      
      try {
        await client.query(`
          UPDATE whatsapp_chats 
          SET tags = $1::jsonb, updated_at = NOW()
          WHERE tenant_id = $2 AND chat_id = $3
        `, [JSON.stringify(tags), this.whatsappService.getTenantId(), chatId]);

        this.log('Etiquetas actualizadas', 'success', {
          chatId: chatId,
          tags: tags
        });

        return { success: true };

      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error actualizando etiquetas', 'error', { 
        error: error.message,
        chatId: chatId 
      });
      return { success: false, error: error.message };
    }
  }

  /**
   * ✅ NUEVO: Obtener detalles completos de un contacto específico
   */
  async getContactDetail(contactId) {
    try {
      const client = await this.pool.connect();
      
      try {
        // Consultar datos del contacto incluyendo tags
        const contactQuery = `
          SELECT 
            wc.id, wc.phone_number, wc.status, wc.tags, wc.created_at,
            wc.display_name, wc.contact_email, wc.city, wc.address, 
            wc.country, wc.company, wc.notes, wc.lead_status, wc.source,
            COALESCE(
              json_agg(
                json_build_object('id', ct.id, 'name', ct.name, 'color', ct.color)
              ) FILTER (WHERE ct.id IS NOT NULL), 
              '[]'::json
            ) as contact_tags
          FROM whatsapp_contacts wc
          LEFT JOIN whatsapp_contact_tags wct ON wc.id = wct.contact_id
          LEFT JOIN contact_tags ct ON wct.tag_id = ct.id
          WHERE wc.id = $1 AND wc.tenant_id = $2
          GROUP BY wc.id
        `;
        
        const result = await client.query(contactQuery, [contactId, this.whatsappService.getTenantId()]);
        
        if (result.rows.length === 0) {
          this.log('Contacto no encontrado', 'warn', {
            contactId: contactId,
            tenantId: this.whatsappService.getTenantId()
          });
          return null;
        }
        
        const contact = result.rows[0];
        
        // ✅ NUEVO: Intentar obtener foto de perfil de WhatsApp
        let profilePicFromWhatsApp = null;
        try {
          // Solo si WhatsApp está conectado
          if (this.whatsappService.isConnected()) {
            const whatsappId = `${contact.phone_number}@c.us`;
            const whatsappContact = await this.whatsappService.getClient().getContactById(whatsappId);
            
            if (whatsappContact) {
              try {
                profilePicFromWhatsApp = await whatsappContact.getProfilePicUrl();
                this.log('Foto de perfil obtenida de WhatsApp', 'success', {
                  contactId: contactId,
                  hasProfilePic: !!profilePicFromWhatsApp
                });
              } catch (picError) {
                this.log('No se pudo obtener foto de perfil', 'debug', {
                  contactId: contactId,
                  error: picError.message
                });
              }
            }
          }
        } catch (whatsappError) {
          this.log('Error obteniendo datos de WhatsApp', 'debug', {
            contactId: contactId,
            error: whatsappError.message
          });
        }
        
        // ✅ Preparar respuesta completa
        const contactDetail = {
          ...contact,
          displayName: contact.name || `Usuario ${contact.phone_number}`,
          formattedPhone: contact.phone_number.startsWith('+') ? contact.phone_number : `+${contact.phone_number}`,
          profilePicUrl: profilePicFromWhatsApp || contact.profile_picture_url || null,
          tagsArray: contact.tags || [],
          statusDisplay: contact.status || 'Activo',
          firstContactDate: contact.created_at,
          lastUpdateDate: contact.updated_at
        };
        
        this.log('Detalle de contacto obtenido exitosamente', 'success', {
          contactId: contactId,
          hasName: !!contact.name,
          hasProfilePic: !!contactDetail.profilePicUrl,
          tagsCount: contactDetail.tagsArray.length,
          status: contactDetail.statusDisplay
        });
        
        return contactDetail;
        
      } finally {
        client.release();
      }
    } catch (error) {
      this.log('Error obteniendo detalle de contacto', 'error', {
        error: error.message,
        contactId: contactId
      });
      return null;
    }
  }

  /**
   * Actualizar campos extendidos de un contacto
   */
  async updateContact(contactId, tenantId, updateData) {
    console.log(`[StatisticsWhatsAppService] Actualizando contacto ${contactId} para tenantId ${tenantId} con datos:`, updateData);
    const client = await this.pool.connect();
    try {
      // ✅ NUEVO: Construir query dinámicamente solo para campos enviados
      const allowedFields = [
        'display_name', 
        'contact_email', 
        'city', 
        'address', 
        'country', 
        'company', 
        'notes', 
        'lead_status',
        'source'
      ];
      // Filtrar solo los campos que están en updateData y son permitidos
      const fieldsToUpdate = [];
      const values = [];
      let paramIndex = 1;
      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key)) {
          fieldsToUpdate.push(`${key} = $${paramIndex}`);
          values.push(value);
          paramIndex++;
        }
      }
      // Si no hay campos para actualizar, retornar sin hacer nada
      if (fieldsToUpdate.length === 0) {
        console.log(`[StatisticsWhatsAppService] No hay campos válidos para actualizar`);
        // Obtener el contacto actual y retornarlo
        const selectResult = await client.query(
          'SELECT * FROM whatsapp_contacts WHERE id = $1 AND tenant_id = $2',
          [contactId, tenantId]
        );
        return selectResult.rows[0] || null;
      }
      // Agregar updated_at automáticamente
      fieldsToUpdate.push(`updated_at = NOW()`);
      // Construir query dinámicamente
      const updateQuery = `
        UPDATE whatsapp_contacts 
        SET ${fieldsToUpdate.join(', ')}
        WHERE id = $${paramIndex} AND tenant_id = $${paramIndex + 1}
        RETURNING *
      `;
      // Agregar contactId y tenantId al final
      values.push(contactId, tenantId);
      console.log(`[StatisticsWhatsAppService] Query dinámica:`, updateQuery);
      console.log(`[StatisticsWhatsAppService] Valores:`, values);
      const result = await client.query(updateQuery, values);
      console.log(`[StatisticsWhatsAppService] Contacto actualizado:`, result.rows[0] ? 'Exitoso' : 'No encontrado');
      return result.rows[0];
    } finally {
      client.release();
    }
  }
}

module.exports = StatisticsWhatsAppService;