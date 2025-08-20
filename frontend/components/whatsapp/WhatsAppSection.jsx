'use client';

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { useWhatsApp } from '../../context/WhatsAppContext';
import { useServiceStatus } from '../../context/ServiceStatusContext';
import WhatsAppQRCode from '../../WhatsAppQRCode';

const WhatsAppSection = () => {
  const { status, qrCode } = useWhatsApp();
  const { whatsappStatus } = useServiceStatus();
  const [activeTab, setActiveTab] = useState('conexion');

  return (
    <div className="w-full h-full flex flex-col">
      {/* Encabezado */}
      <div className="bg-white px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">WhatsApp Business</h2>
            <p className="text-sm text-gray-500 flex items-center gap-2 mt-1">
              <span className={`inline-block w-2 h-2 rounded-full ${
                whatsappStatus === 'ready' ? 'bg-green-500' : 'bg-gray-400'
              }`}></span>
              {whatsappStatus === 'ready' ? 'Conectado' : 'Desconectado'}
            </p>
          </div>
          {status === 'authenticated' && qrCode && (
            <div className="text-sm text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
              Esperando escaneo del código QR...
            </div>
          )}
        </div>
      </div>
      
      {/* Contenido principal con pestañas */}
      <div className="flex-1 overflow-auto p-6">
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="w-full h-full flex flex-col"
        >
          <TabsList className="grid grid-cols-3 w-full max-w-md mb-6">
            <TabsTrigger value="conexion">Conexión</TabsTrigger>
            <TabsTrigger value="perfil">Perfil</TabsTrigger>
            <TabsTrigger value="estadisticas">Estadísticas</TabsTrigger>
          </TabsList>
          
          <TabsContent value="conexion" className="flex-1 mt-0">
            <div className="grid grid-cols-3 gap-6 h-full">
              {/* Columna 1 - Vacía */}
              <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">Información de Conexión</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Estado</p>
                    <div className="flex items-center mt-1">
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${
                        whatsappStatus === 'ready' ? 'bg-green-500' : 'bg-gray-400'
                      }`}></span>
                      <span className="text-sm">
                        {whatsappStatus === 'ready' ? 'Conectado' : 'Desconectado'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Columna 2 - Código QR */}
              <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">Conexión por Código QR</h3>
                {status === 'authenticated' && qrCode ? (
                  <div className="flex flex-col items-center">
                    <div className="p-4 border rounded-lg bg-white">
                      <h4 className="font-medium mb-3 text-center">Escanear Código QR</h4>
                      <div className="flex justify-center">
                        <WhatsAppQRCode />
                      </div>
                      <p className="mt-3 text-sm text-gray-600 text-center">
                        Usa WhatsApp en tu teléfono para escanear este código
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 rounded-lg text-center">
                    <p className="text-gray-600">
                      {whatsappStatus === 'ready' 
                        ? 'WhatsApp está conectado correctamente.'
                        : 'Inicia la conexión para ver el código QR.'}
                    </p>
                  </div>
                )}
              </div>
              
              {/* Columna 3 - Vacía */}
              <div className="bg-white p-6 rounded-lg border">
                <h3 className="text-lg font-medium mb-4">Acciones</h3>
                <div className="space-y-3">
                  <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium">
                    Conectar WhatsApp
                  </button>
                  <button className="w-full px-4 py-2 bg-red-100 text-red-700 rounded-md hover:bg-red-200 text-sm font-medium">
                    Desconectar
                  </button>
                </div>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="perfil" className="flex-1 mt-0">
            <div className="bg-white p-6 rounded-lg border">
              <h3 className="text-lg font-medium mb-4">Perfil de WhatsApp</h3>
              <p className="text-gray-600">Información del perfil aparecerá aquí.</p>
            </div>
          </TabsContent>
          
          <TabsContent value="estadisticas" className="flex-1 mt-0">
            <div className="bg-white p-6 rounded-lg border">
              <h3 className="text-lg font-medium mb-4">Estadísticas</h3>
              <p className="text-gray-600">Estadísticas de uso aparecerán aquí.</p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Modal de QR (se muestra sobre todo) */}
      {status === 'authenticated' && qrCode && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-lg max-w-md w-full">
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Escanear Código QR</h3>
              <p className="text-sm text-gray-500">
                Usa WhatsApp en tu teléfono para escanear este código
              </p>
            </div>
            <div className="flex justify-center p-4 bg-white rounded border">
              <WhatsAppQRCode />
            </div>
            <div className="mt-4 text-sm text-gray-600">
              <p>1. Abre WhatsApp en tu teléfono</p>
              <p>2. Toca <strong>Menú</strong> o <strong>Ajustes</strong> y selecciona <strong>Dispositivos vinculados</strong></p>
              <p>3. Toca <strong>Vincular un dispositivo</strong></p>
              <p>4. Escanea este código QR</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhatsAppSection;
