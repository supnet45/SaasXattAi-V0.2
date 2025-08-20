'use client';

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Card } from '../ui/card';
import WhatsAppQRCode from '../WhatsAppQRCode';

const WhatsAppTabs = ({ status, qrCode, whatsappStatus }) => {
  // Determinar si el servicio está conectado
  const isServiceConnected = ['ready', 'connected'].includes(whatsappStatus);
  const [activeTab, setActiveTab] = useState('conexion');

  return (
    <div className="flex flex-col h-full">
      <Tabs 
        defaultValue="conexion" 
        className="flex-1 flex flex-col"
        onValueChange={setActiveTab}
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="conexion">Conexión</TabsTrigger>
          <TabsTrigger value="perfil">Perfil</TabsTrigger>
          <TabsTrigger value="estadisticas">Estadísticas</TabsTrigger>
        </TabsList>

        <TabsContent value="conexion" className="flex-1 mt-0">
          <div className="grid grid-cols-3 gap-4 h-full p-4">
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Estado de Conexión</h3>
              {/* Contenido de la columna 1 */}
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Código QR</h3>
              {status === 'authenticated' && qrCode ? (
                <div className="mt-4 p-4 bg-white rounded border flex justify-center">
                  <WhatsAppQRCode />
                </div>
              ) : (
                <p className="text-sm text-gray-500 mt-2">
                  {isServiceConnected 
                    ? 'WhatsApp está conectado correctamente.'
                    : 'Inicia la conexión para ver el código QR.'}
                </p>
              )}
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Acciones</h3>
              {/* Contenido de la columna 3 */}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="perfil" className="flex-1 mt-0">
          <div className="grid grid-cols-3 gap-4 h-full p-4">
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Información del Perfil</h3>
              {/* Contenido de perfil col 1 */}
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Foto de Perfil</h3>
              {/* Contenido de perfil col 2 */}
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Configuración</h3>
              {/* Contenido de perfil col 3 */}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="estadisticas" className="flex-1 mt-0">
          <div className="grid grid-cols-3 gap-4 h-full p-4">
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Resumen</h3>
              {/* Estadísticas col 1 */}
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Gráficos</h3>
              {/* Estadísticas col 2 */}
            </Card>
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Actividad Reciente</h3>
              {/* Estadísticas col 3 */}
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WhatsAppTabs;
