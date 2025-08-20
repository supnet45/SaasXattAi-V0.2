const { Client } = require('whatsapp-web.js');
const { MessageMedia } = require('whatsapp-web.js');
// Asegúrate de importar tu instancia de cliente correctamente
const whatsappService = require('../services/whatsapp.service');

/**
 * Handler para recibir respuestas del webhook (n8n / BuilderBot)
 * Espera cuerpo:
 * {
 *   messages: { content: string, mediaUrl?: string },
 *   number: string,            // e.g. "56912345678@c.us"
 *   checkIfExists: boolean     // opcional
 * }
 */
async function handleWebhookResponse(req, res) {
  const { messages, number } = req.body;
  if (!messages || !messages.content || !number) {
    return res.status(400).json({ status: 'error', error: 'Payload inválido' });
  }

  try {
    const client = whatsappService.getClient();
    if (!client) {
      throw new Error('Cliente WhatsApp no inicializado');
    }

    // Enviar mensaje de texto
    await client.sendMessage(number, messages.content);

    // Enviar media si viene URL
    if (messages.mediaUrl) {
      const media = await MessageMedia.fromUrl(messages.mediaUrl);
      await client.sendMessage(number, media);
    }

    return res.status(200).json({ status: 'success' });
  } catch (err) {
    console.error('[IntegrationController] Error enviando WhatsApp:', err);
    return res.status(500).json({ status: 'error', error: err.message });
  }
}

module.exports = {
  handleWebhookResponse
};
