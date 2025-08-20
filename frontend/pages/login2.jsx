// ====================
// IMPORTS NECESARIOS
// ====================
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';

// ====================
// COMPONENTE GLOBAL DE NOTIFICACIÓN (Incluido desde tu código)
// ====================
function AppNotification({ message, type, onClose }) {
  if (!message) return null;
  const iconColorClass = type === 'error' ? 'text-red-600' : 'text-indigo-600';
  const titleText = type === 'error' ? 'Error' : 'Información';
  const messageColor = type === 'error' ? 'text-red-700' : 'text-gray-700';

  return (
    <div role="alert" tabIndex={-1} aria-labelledby="notification-title"
      className={`fixed top-4 right-4 z-[1001] bg-white border border-gray-200 rounded-lg shadow-lg p-4 flex transition-all duration-300 ease-out transform ${message ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}>
      <div className="flex w-full items-start">
        <div className="shrink-0 mt-1 mr-3">
          {type === 'error' ? (
            <svg className={`w-5 h-5 ${iconColorClass}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
          ) : (
            <svg className={`w-5 h-5 ${iconColorClass}`} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>
          )}
        </div>
        <div className="flex-grow">
          <h3 id="notification-title" className="font-semibold text-gray-800">{titleText}</h3>
          <p className={`mt-1 text-sm ${messageColor}`}>{message}</p>
        </div>
        <div className="ml-auto">
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 focus:outline-none">
            <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
      </div>
    </div>
  );
}


// ====================
// COMPONENTE DE ANIMACIÓN CSS SIMPLE
// ====================
const ParticleAnimation = () => {
    return (
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden">
            {/* Gradiente de fondo animado */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 animate-pulse"></div>
            
            {/* Partículas flotantes CSS */}
            <div clasasName="absolute inset-0">
                {[...Array(50)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute bg-white rounded-full opacity-20 animate-float"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            width: `${Math.random() * 4 + 1}px`,
                            height: `${Math.random() * 4 + 1}px`,
                            animationDelay: `${Math.random() * 3}s`,
                            animationDuration: `${Math.random() * 3 + 2}s`
                        }}
                    />
                ))}
            </div>
            
            {/* Efectos de luz */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
            <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
            <div className="absolute -bottom-8 left-1/3 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>
    );
};


// ====================
// COMPONENTE PRINCIPAL: LoginPage    
// ====================
export default function Login() {     
    const router = useRouter();
    const { login, loading } = useAuth();
    const [step, setStep] = useState('email'); // 'email' o 'password'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [notification, setNotification] = useState({ message: '', type: '' });
    const [showPassword, setShowPassword] = useState(false); // Estado para mostrar/ocultar contraseña
    const passwordInputRef = useRef(null);

    // ✅ FIX: Estado para controlar el renderizado del lado del cliente y evitar hydration error
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    // Lógica para mostrar notificaciones
    const showAppNotification = (message, type) => {
        setNotification({ message, type });
        setTimeout(() => setNotification({ message: '', type: '' }), 5000);
    };
    
    // Poner foco en el campo de contraseña al cambiar de paso
    useEffect(() => {
        if (step === 'password') {
            passwordInputRef.current?.focus();
        }
    }, [step]);
    
    // --- Lógica de Manejo del Formulario ---
    const handleEmailSubmit = (e) => {
        e.preventDefault();
        if (email.trim() === '') {
            showAppNotification('Por favor, ingresa tu email.', 'error');
            return;
        }
        setStep('password');
    };
    
    const handleGoBack = () => {
        setStep('email');
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        if (loading) return; // Ignorar clics si ya está cargando

        if (!email || !password) {
            showAppNotification('Completa todos los campos.', 'error');
            return;
        }

        try {
            const user = await login(email, password);

            // Redirección basada en el rol del usuario
            const userRole = user.role;
            let redirectTo = '/dashboard'; // Ruta por defecto
            if (userRole === 'superadmin') redirectTo = '/superadmin-dashboard';
            if (userRole === 'admin') redirectTo = '/admin-dashboard';

            // ✅ Mostrar notificación de éxito
            showAppNotification('¡Login exitoso! Redirigiendo...', 'success');

            setTimeout(() => router.push(redirectTo), 1000); // Pequeño delay para mostrar el mensaje
        } catch (err) {
            showAppNotification(err.message || 'No se pudo conectar con el servidor.', 'error');
        }
    };
    
    // --- JSX del Componente ---     
    return (
        <div className="flex min-h-screen bg-white font-poppins">
            <AppNotification
                message={notification.message}
                type={notification.type}
                onClose={() => setNotification({ message: '', type: '' })}
            />
            {/* Columna Izquierda (Formulario) */}
            <div className="flex flex-col justify-between w-full md:w-1/2 p-8 lg:p-16">
                <header>
                    <h1 className="text-3xl font-bold font-montserrat text-gray-800">XattAi</h1>
                </header>

                <main className="flex flex-col items-start my-auto w-full">        
                    <form onSubmit={handleLogin} className="w-full">
                        {step === 'password' && (
                            <button type="button" onClick={handleGoBack} className="flex items-center mb-6 text-gray-500 hover:text-gray-800">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                                Volver
                            </button> 
                        )}

                        <h2 id="main-title" className="text-3xl lg:text-4xl font-bold text-gray-800 mb-4 transition-all duration-300">
                            {step === 'email' ? 'Comienza con tu email' : 'Ingresa tu contraseña'}
                        </h2>

                        {/* Campo Email */}
                        <div className="relative w-full my-4">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                readOnly={step === 'password'}
                                className={`w-full font-bold bg-transparent focus:outline-none placeholder-gray-300 text-gray-700 caret-xatt-accent transition-all duration-300 ${step === 'password' ? 'text-2xl lg:text-4xl text-gray-400' : 'text-4xl lg:text-6xl'}`}
                                placeholder="escribe aquí"
                                required
                                style={{
                                    width: `${Math.max(20, email.length * 0.6)}ch`, // Ajusta el ancho dinámicamente
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap',
                                    textOverflow: 'ellipsis',
                                }}
                            />        
                        </div>        

                        {/* Campo Contraseña */}
                        <div className={`relative w-full my-4 transition-all duration-500 ${step === 'password' ? 'opacity-100' : 'opacity-0 h-0 invisible'}`}>
                            <input    
                                ref={passwordInputRef}
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}      
                                className="w-full text-4xl lg:text-6xl font-bold bg-transparent focus:outline-none placeholder-gray-300 text-gray-700 caret-xatt-accent"     
                                placeholder="contraseña"
                            />        
                            <button   
                                type="button"
                                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500"
                                onClick={() => setShowPassword(!showPassword)}     
                            >
                                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                            </button> 
                        </div>        

                        <div className="flex items-center mt-4 space-x-4">
                            {step === 'email' && (
                                <button
                                    type="button"
                                    onClick={handleEmailSubmit}
                                    className="px-8 py-3 font-bold text-white rounded-lg shadow-md bg-[#E30613] hover:bg-orange-600 transition-colors flex items-center justify-center"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                                        </svg>
                                    ) : null}
                                    Verificar
                                </button>
                            )}        
                            {step === 'password' && (
                                <button 
                                    type="submit" 
                                    disabled={loading} 
                                    className="flex items-center justify-center px-8 py-3 font-bold text-white rounded-lg shadow-md bg-orange-500 hover:bg-orange-600 transition-colors disabled:opacity-75 min-w-[120px]"
                                >
                                    {loading ? (
                                        <>
                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Procesando...
                                        </>
                                    ) : 'ACCEDER'}
                                </button>
                            )}        
                        </div>        
                    </form>
                </main>

                <footer className="text-sm text-gray-500">
                    <p className="mb-2">¿Olvidaste tu contraseña? <a href="#" className="font-bold text-xatt-accent hover:underline">Recuperar</a></p>
                    <p>© {new Date().getFullYear()} XattAi. Todos los derechos reservados.</p>
                </footer>
            </div>

            {/* Columna Derecha (Visual) */}
            <div className="relative hidden w-1/2 bg-[#111827] md:flex">
                {/* ✅ Renderizar solo en el cliente para prevenir el error de hidratación */}
                {isClient && <ParticleAnimation />}
            </div>
        </div>
    );
}
