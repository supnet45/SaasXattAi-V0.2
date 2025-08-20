'use client';

import React from 'react';
import WhatsAppTabs from './WhatsAppTabs';
import { useWhatsApp } from '../../context/WhatsAppContext';
import { useServiceStatus } from '../../context/ServiceStatusContext';

// Este componente es un wrapper que proporciona el contexto necesario
export default function WhatsAppTabbedSection() {
  // Obtener el estado de WhatsApp y el estado del servicio
  const { status, qrCode } = useWhatsApp();
  const { whatsappStatus } = useServiceStatus();

  // Pasar las props necesarias al componente de pestañas
  return <WhatsAppTabs status={status} qrCode={qrCode} whatsappStatus={whatsappStatus} />;
}
