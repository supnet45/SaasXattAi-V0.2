import React from 'react';
import { MessageSquare, Users, Send, CheckCircle, BarChartHorizontal } from 'lucide-react';

const StatCard = ({ icon, title, value, change, iconBgColor }) => (
  <div className="bg-white p-6 rounded-lg shadow-md flex items-center transition-transform transform hover:scale-105 cursor-pointer">
    <div className={`${iconBgColor} p-3 rounded-full mr-4`}>
      {React.cloneElement(icon, { className: "text-white" })}
    </div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className={`text-xs ${change.startsWith('+') ? 'text-green-500' : 'text-red-500'}`}>{change}</p>
    </div>
  </div>
);

const ActivityItem = ({ icon, text, time }) => (
  <div className="flex items-center py-3 border-b border-gray-100 last:border-b-0">
    <div className="mr-3">{icon}</div>
    <div className="flex-1">
      <p className="text-sm text-gray-700">{text}</p>
    </div>
    <p className="text-xs text-gray-400">{time}</p>
  </div>
);


export default function DashboardContent() {
  // Mock data - in a real app, this would come from an API
  const stats = [
    { title: "Conversaciones Hoy", value: "1,204", change: "+12%", icon: <MessageSquare size={20} />, iconBgColor: "bg-blue-500" },
    { title: "Nuevos Contactos", value: "82", change: "+5", icon: <Users size={20} />, iconBgColor: "bg-green-500" },
    { title: "Mensajes Enviados", value: "8,921", change: "+8%", icon: <Send size={20} />, iconBgColor: "bg-purple-500" },
    { title: "Tasa de Entrega", value: "99.2%", change: "-0.1%", icon: <CheckCircle size={20} />, iconBgColor: "bg-orange-500" },
  ];

  const recentActivities = [
    { text: "Nuevo chat iniciado con +56 9 1234 5678", time: "hace 2m", icon: <MessageSquare size={16} className="text-gray-400" /> },
    { text: "Campaña 'Promo Invierno' enviada a 250 contactos", time: "hace 1h", icon: <Send size={16} className="text-gray-400" /> },
    { text: "Usuario 'Juan Pérez' se unió al equipo", time: "hace 3h", icon: <Users size={16} className="text-gray-400" /> },
    { text: "Conexión de WhatsApp restablecida", time: "hace 5h", icon: <CheckCircle size={16} className="text-green-500" /> },
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-full">
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Dashboard</h1>

      {/* Tarjetas de Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de Actividad */}
        <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Actividad de Mensajes</h2>
          <div className="h-64 flex items-center justify-center bg-gray-100 rounded-md">
            <div className="text-center text-gray-400">
              <BarChartHorizontal size={40} className="mx-auto mb-2" />
              <p>Gráfico de actividad próximamente</p>
            </div>
          </div>
        </div>

        {/* Actividad Reciente */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Actividad Reciente</h2>
          <div className="space-y-2">
            {recentActivities.map((activity, index) => (
              <ActivityItem key={index} {...activity} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}