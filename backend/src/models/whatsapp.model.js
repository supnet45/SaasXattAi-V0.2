// backend/src/models/whatsapp.model.js

const pool = require('../database/supabase');

/**
 * Helper para convertir resultado de PostgreSQL a formato similar a Supabase
 */
function formatResult(result, single = false) {
  if (!result || !result.rows) {
    return { data: null, error: null };
  }
  
  const data = single ? result.rows[0] || null : result.rows;
  return { data, error: null };
}

/**
 * Helper para manejar errores de PostgreSQL
 */
function handleError(error) {
  console.error('Database error:', error);
  return { data: null, error };
}

/**
 * Modelo para manejo de chats de WhatsApp con tablas existentes
 * Compatible con estructura legacy y nueva nomenclatura
 */
class WhatsAppChatModel {
  /**
   * Obtener todos los chats de un tenant
   */
  static async getChatsByTenant(tenantId, options = {}) {
    try {
      const { limit = 50, offset = 0, search } = options;
      
      let query = `
        SELECT * FROM whatsapp_chats 
        WHERE tenant_id = $1 AND is_archived = $2
      `;
      let params = [tenantId, false];
      let paramCount = 2;

      if (search) {
        paramCount++;
        query += ` AND (contact_name ILIKE $${paramCount} OR contact_number ILIKE $${paramCount})`;
        params.push(`%${search}%`);
      }

      query += ` ORDER BY last_message_timestamp DESC NULLS LAST LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      params.push(limit, offset);

      const result = await pool.query(query, params);
      return result.rows || [];
    } catch (error) {
      console.error('Error obteniendo chats:', error);
      throw error;
    }
  }

  /**
   * Obtener un chat por chat_id
   */
  static async getChatById(chatId, tenantId) {
    try {
      const query = `
        SELECT * FROM whatsapp_chats 
        WHERE chat_id = $1 AND tenant_id = $2
      `;
      const result = await pool.query(query, [chatId, tenantId]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error obteniendo chat:', error);
      throw error;
    }
  }

  /**
   * Crear o actualizar un chat
   */
  static async upsertChat(chatData) {
    try {
      const {
        tenant_id,
        chat_id,
        chatId, // Alias para compatibilidad
        contact_name,
        contactName, // Alias para compatibilidad
        contact_number,
        contactNumber, // Alias para compatibilidad
        profile_pic_url,
        profilePicUrl, // Alias para compatibilidad
        is_group = false,
        isGroup, // Alias para compatibilidad
        is_archived = false,
        is_muted = false,
        is_pinned = false,
        unread_count = 0,
        participants = [],
        group_description,
        groupDescription, // Alias para compatibilidad
        last_message_time,
        last_message_preview,
        last_message_from_me = false
      } = chatData;

      // Usar aliases si están disponibles
      const finalChatId = chat_id || chatId;
      const finalContactName = contact_name || contactName;
      const finalContactNumber = contact_number || contactNumber;
      const finalProfilePicUrl = profile_pic_url || profilePicUrl;
      const finalIsGroup = is_group !== undefined ? is_group : (isGroup !== undefined ? isGroup : false);
      const finalGroupDescription = group_description || groupDescription;

      // Preparar datos compatibles con tabla existente
      const insertData = {
        tenant_id,
        chat_id: finalChatId,
        contact_name: finalContactName,
        contact_number: finalContactNumber,
        image_url: finalProfilePicUrl, // Mapeo a campo existente
        is_group: finalIsGroup,
        is_archived,
        is_muted,
        is_pinned,
        unread_count,
        participants,
        group_description: finalGroupDescription,
        last_message_timestamp: last_message_time, // Mapeo a campo existente
        last_message_text: last_message_preview, // Mapeo a campo existente
        last_message_from_me,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('whatsapp_chats')
        .upsert(insertData, {
          onConflict: 'tenant_id,chat_id',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creando/actualizando chat:', error);
      throw error;
    }
  }
  /**
   * Actualizar campos específicos de un chat
   */
  static async updateChat(chatId, tenantId, updates) {
    try {
      // Mapear campos nuevos a campos existentes
      const mappedUpdates = { ...updates };
      if (updates.profile_pic_url || updates.profilePicUrl) {
        mappedUpdates.image_url = updates.profile_pic_url || updates.profilePicUrl;
        delete mappedUpdates.profile_pic_url;
        delete mappedUpdates.profilePicUrl;
      }
      if (updates.last_message_time) {
        mappedUpdates.last_message_timestamp = updates.last_message_time;
        delete mappedUpdates.last_message_time;
      }
      if (updates.last_message_preview) {
        mappedUpdates.last_message_text = updates.last_message_preview;
        delete mappedUpdates.last_message_preview;
      }

      mappedUpdates.updated_at = new Date().toISOString();

      const { data, error } = await supabase
        .from('whatsapp_chats')
        .update(mappedUpdates)
        .eq('chat_id', chatId)
        .eq('tenant_id', tenantId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error actualizando chat:', error);
      throw error;
    }
  }

  /**
   * Archivar/desarchivar chat
   */
  static async archiveChat(chatId, tenantId, archived = true) {
    return await this.updateChat(chatId, tenantId, { is_archived: archived });
  }

  /**
   * Marcar como leído
   */
  static async markAsRead(chatId, tenantId) {
    return await this.updateChat(chatId, tenantId, { unread_count: 0 });
  }
}

/**
 * Modelo para manejo de mensajes de WhatsApp con tablas existentes
 */
class WhatsAppMessageModel {
  /**
   * Obtener mensajes de un chat
   */
  static async getMessagesByChat(chatId, tenantId, options = {}) {
    try {
      const { limit = 50, offset = 0, before } = options;
      
      let query = `
        SELECT * FROM whatsapp_messages 
        WHERE tenant_id = $1 
        AND (chat_id = $2 OR phone_number = $2)
      `;
      let params = [tenantId, chatId];
      let paramCount = 2;

      if (before) {
        paramCount++;
        query += ` AND created_at < $${paramCount}`;
        params.push(before);
      }

      query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      params.push(limit, offset);

      const result = await pool.query(query, params);
      const messages = result.rows || [];

      // Mapear campos para compatibilidad
      return messages.map(msg => ({
        ...msg,
        message_id: msg.message_id || msg.whatsapp_message_id,
        body: msg.body || msg.message_body,
        type: msg.type || msg.message_type,
        timestamp: msg.timestamp || Date.parse(msg.created_at),
        from_me: msg.from_me !== undefined ? msg.from_me : msg.direction === 'outbound',
        ack: msg.ack !== undefined ? msg.ack : (msg.status === 'read' ? 3 : msg.status === 'delivered' ? 2 : 1)
      })).reverse(); // Revertir para orden cronológico
    } catch (error) {
      console.error('Error obteniendo mensajes:', error);
      throw error;
    }
  }

  /**
   * Crear mensaje
   */
  static async createMessage(messageData) {
    try {
      const {
        tenant_id,
        chat_id,
        chatId, // Alias
        message_id,
        messageId, // Alias
        from_contact,
        fromContact, // Alias
        to_contact,
        toContact, // Alias
        author_name,
        authorName, // Alias
        body,
        type = 'text',
        timestamp,
        from_me = false,
        fromMe, // Alias
        ack = 0,
        has_media = false,
        hasMedia, // Alias
        media_url,
        mediaUrl, // Alias
        media_type,
        mediaType, // Alias
        media_filename,
        mediaFilename, // Alias
        quoted_message_id,
        quotedMessageId, // Alias
        quoted_message_body,
        quotedMessageBody, // Alias
        quoted_message_author,
        quotedMessageAuthor, // Alias
        location_latitude,
        location_longitude,
        location_description,
        forwarded = false,
        broadcast = false
      } = messageData;

      // Usar aliases si están disponibles
      const finalChatId = chat_id || chatId;
      const finalMessageId = message_id || messageId;
      const finalFromContact = from_contact || fromContact;
      const finalToContact = to_contact || toContact;
      const finalAuthorName = author_name || authorName;
      const finalFromMe = from_me !== undefined ? from_me : (fromMe !== undefined ? fromMe : false);
      const finalHasMedia = has_media !== undefined ? has_media : (hasMedia !== undefined ? hasMedia : false);
      const finalMediaUrl = media_url || mediaUrl;
      const finalMediaType = media_type || mediaType;
      const finalMediaFilename = media_filename || mediaFilename;
      const finalQuotedMessageId = quoted_message_id || quotedMessageId;
      const finalQuotedMessageBody = quoted_message_body || quotedMessageBody;
      const finalQuotedMessageAuthor = quoted_message_author || quotedMessageAuthor;

      // Datos compatibles con tabla existente y nueva estructura
      const insertData = {
        tenant_id,
        chat_id: finalChatId,
        message_id: finalMessageId,
        whatsapp_message_id: finalMessageId, // Compatibilidad con campo existente
        phone_number: finalFromContact, // Compatibilidad con campo existente
        message_body: body, // Compatibilidad con campo existente
        message_type: type, // Compatibilidad con campo existente
        direction: finalFromMe ? 'outbound' : 'inbound', // Compatibilidad con campo existente
        status: ack === 3 ? 'read' : ack === 2 ? 'delivered' : 'sent', // Compatibilidad
        media_url: finalMediaUrl,
        // Campos nuevos
        from_contact: finalFromContact,
        to_contact: finalToContact,
        author_name: finalAuthorName,
        body,
        type,
        timestamp,
        from_me: finalFromMe,
        ack,
        has_media: finalHasMedia,
        media_type: finalMediaType,
        media_filename: finalMediaFilename,
        quoted_message_id: finalQuotedMessageId,
        quoted_message_body: finalQuotedMessageBody,
        quoted_message_author: finalQuotedMessageAuthor,
        location_latitude,
        location_longitude,
        location_description,
        forwarded,
        broadcast,
        created_at: timestamp ? new Date(timestamp).toISOString() : new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('whatsapp_messages')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creando mensaje:', error);
      throw error;
    }
  }

  /**
   * Actualizar ACK de mensaje
   */
  static async updateMessageAck(messageId, tenantId, ack) {
    try {
      const status = ack === 3 ? 'read' : ack === 2 ? 'delivered' : 'sent';
      
      const { data, error } = await supabase
        .from('whatsapp_messages')
        .update({ 
          ack, 
          status,
          delivered_at: ack >= 2 ? new Date().toISOString() : null,
          read_at: ack >= 3 ? new Date().toISOString() : null
        })
        .or(`message_id.eq.${messageId},whatsapp_message_id.eq.${messageId}`)
        .eq('tenant_id', tenantId)
        .select();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error actualizando ACK:', error);
      throw error;
    }
  }

  /**
   * Buscar mensajes por texto
   */
  static async searchMessages(tenantId, searchTerm, options = {}) {
    try {
      const { limit = 20, chatId } = options;
      
      let query = `
        SELECT * FROM whatsapp_messages 
        WHERE tenant_id = $1 
        AND (body ILIKE $2 OR message_body ILIKE $2)
      `;
      let params = [tenantId, `%${searchTerm}%`];

      if (chatId) {
        query += ` AND (chat_id = $3 OR phone_number = $3)`;
        params.push(chatId);
      }

      query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
      params.push(limit);

      const result = await pool.query(query, params);
      return result.rows || [];
    } catch (error) {
      console.error('Error buscando mensajes:', error);
      throw error;
    }
  }
}

module.exports = {
  WhatsAppChatModel,
  WhatsAppMessageModel
};
