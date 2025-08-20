import React from 'react';
import { useWhatsApp } from '../context/WhatsAppContext';
import 'bootstrap-icons/font/bootstrap-icons.css';

const steps = [
  {
    label: 'Iniciando entorno',
    description: 'Este proceso puede durar 2 minutos',
    duration: '02:00',
    icon: 'bi-1-circle',
  },
  {
    label: 'Esperando dispositivo',
    description: 'Escanea el código QR o ingresa el código de emparejamiento antes de que expire el tiempo',
    duration: '08:00',
    icon: 'bi-2-circle',
  },
  {
    label: 'Conectado',
    description: '',
    duration: '',
    icon: 'bi-3-circle',
  },
];

const getStepStatus = (status) => {
  // Devuelve el índice del paso actual basado en el status
  switch (status) {
    case 'LOADING':
      return 0;
    case 'AWAITING_QR':
    case 'SHOWING_QR':
      return 1;
    case 'CONNECTED':
      return 2;
    default:
      return 0;
  }
};

const WhatsAppConnectionSteps = () => {
  const { status } = useWhatsApp();
  const currentStep = getStepStatus(status);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-6 text-gray-800">Siguientes pasos</h3>
      <ol className="relative border-l-2 border-blue-100 ml-4">
        {steps.map((step, idx) => {
          const isActive = idx === currentStep;
          const isCompleted = idx < currentStep;
          const iconColor = isCompleted
            ? 'text-green-500 bg-green-100'
            : isActive
            ? 'text-blue-600 bg-blue-100'
            : 'text-gray-400 bg-gray-100';

          return (
            <li key={step.label} className="mb-10 ml-4 relative">
              <span
                className={`absolute -left-7 flex items-center justify-center w-8 h-8 rounded-full border-2 ${isActive ? 'border-blue-500' : isCompleted ? 'border-green-500' : 'border-gray-300'} ${iconColor}`}
              >
                <i className={`bi ${step.icon} text-xl`} />
              </span>
              <div className="flex items-center">
                <span className={`font-medium ${isActive ? 'text-blue-700' : isCompleted ? 'text-green-700' : 'text-gray-500'}`}>
                  {step.label}
                </span>
              </div>
              {step.description && (
                <div className="text-xs text-gray-500 mt-1 mb-2">{step.description}</div>
              )}
              {step.duration && (
                <div className="w-full h-2 bg-gray-100 rounded-full mt-2 mb-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      isCompleted
                        ? 'bg-green-400'
                        : isActive
                        ? 'bg-gradient-to-r from-blue-400 via-blue-500 to-blue-400'
                        : 'bg-gray-200'
                    }`}
                    style={{
                      width: isCompleted ? '100%' : isActive ? '80%' : '0%',
                    }}
                  />
                </div>
              )}
              {step.duration && (
                <div className="text-xs text-gray-400 absolute right-0 top-0">{step.duration}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default WhatsAppConnectionSteps;
