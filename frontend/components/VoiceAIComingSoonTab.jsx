import React from 'react';

// ✅ Componente ComingSoonTab - Pestaña "Próximamente"
const ComingSoonTab = () => {
  return (
    <div className="text-center py-16">
      <div className="max-w-md mx-auto">
        <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <i className="bi bi-lightning text-white text-2xl"></i>
        </div>
        
        <h3 className="text-2xl font-bold text-gray-900 mb-4">Próximamente</h3>
        
        <p className="text-gray-600 mb-8">
          Estamos trabajando en nuevas funcionalidades para mejorar tu experiencia con Voz IA.
        </p>
        
        <div className="space-y-4 text-left bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="font-semibold text-gray-900 mb-3">Funcionalidades en desarrollo:</h4>
          
          {[
            { icon: 'bi-telephone-plus', text: 'Gestión de llamadas en tiempo real' },
            { icon: 'bi-graph-up', text: 'Analytics y métricas detalladas' },
            { icon: 'bi-phone', text: 'Configuración de números telefónicos' },
            { icon: 'bi-cpu', text: 'Gestión de modelos LLM personalizados' },
            { icon: 'bi-cloud-download', text: 'Grabaciones y transcripciones' }
          ].map((feature, index) => (
            <div key={index} className="flex items-center space-x-3 p-2">
              <i className={`${feature.icon} text-blue-600`}></i>
              <span className="text-gray-700">{feature.text}</span>
              <i className="bi bi-clock text-gray-400 ml-auto"></i>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ComingSoonTab;