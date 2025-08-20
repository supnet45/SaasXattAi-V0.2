const express = require('express');
const router = express.Router();
const integrationController = require('../controllers/integration.controller');

// Ruta para manejar webhooks de integración
router.post('/webhook/handler', integrationController.handleWebhookResponse);

module.exports = router;
