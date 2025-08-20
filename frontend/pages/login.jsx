import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';
import AppNotification from '../components/ui/AppNotification';

const slides = [
    {
        id: 0,
        background: '/xattai-banner1.jpg',
        title: 'Gestiona y potencia tu negocio con Xattai',
        linkText: 'DESCUBRE MÁS',
        adImage: '/xattai-banner1.jpg'
    },
    {
        id: 1,
        background: '/xattai-banner2.jpg',
        title: 'Automatiza tus procesos y ahorra tiempo',
        linkText: 'VER FUNCIONALIDADES',
        adImage: '/xattai-banner2.jpg'
    },
    {
        id: 2,
        background: '/xattai-banner3.jpg',
        title: 'Conecta tu empresa con soluciones inteligentes',
        linkText: 'SOLICITA UNA DEMO',
        adImage: '/xattai-banner3.jpg'
    }
];

const notices = [
    'Nunca compartas tus credenciales de Xattai con terceros',
    'Accede con tu usuario y contraseña segura',
    'Mantén tu información actualizada para mayor seguridad'
];

export default function Login3() {
    const router = useRouter();
    const { login, loading } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [notification, setNotification] = useState({ message: '', type: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [isPlaying, setIsPlaying] = useState(true);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [currentNotice, setCurrentNotice] = useState(0);
    const passwordInputRef = useRef(null);

    // Slider principal
    useEffect(() => {
        if (!isPlaying) return;
        const slideInterval = setInterval(() => {
            setCurrentSlide(prev => (prev + 1) % slides.length);
        }, 5000);
        return () => clearInterval(slideInterval);
    }, [currentSlide, isPlaying]);

    // Slider de notificaciones
    useEffect(() => {
        const noticeInterval = setInterval(() => {
            setCurrentNotice(prev => (prev + 1) % notices.length);
        }, 8000);
        return () => clearInterval(noticeInterval);
    }, []);

    // Notificación auto-close
    useEffect(() => {
        if (notification.message) {
            const timer = setTimeout(() => setNotification({ message: '', type: '' }), 5000);
            return () => clearTimeout(timer);
        }
    }, [notification]);

    // Lógica de login (del login2.jsx)
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) {
            setNotification({ message: 'Completa todos los campos.', type: 'error' });
            return;
        }
        try {
            const user = await login(email, password);
            // Redirección basada en el rol del usuario
            const userRole = user.role;
            let redirectTo = '/dashboard';
            if (userRole === 'superadmin') redirectTo = '/superadmin-dashboard';
            if (userRole === 'admin') redirectTo = '/admin-dashboard';
            setNotification({ message: '¡Login exitoso! Redirigiendo...', type: 'success' });
            setTimeout(() => router.push(redirectTo), 1000);
        } catch (err) {
            setNotification({ message: err.message || 'No se pudo conectar con el servidor.', type: 'error' });
        }
    };

    return (
        <div className="flex w-full h-screen font-sans antialiased bg-gray-100 overflow-hidden">
            {/* Lado izquierdo: Formulario de Login */}
            <div className="flex-1 flex items-center justify-center relative p-8">
                <div className="absolute inset-0 bg-white rounded-r-3xl shadow-xl z-0"></div>
                <div className="max-w-md w-full z-10 flex flex-col items-center">
                    <div className="mb-8 flex items-center space-x-4">
                        <img src="https://www.xattai.cl/assets/img/logo-xattai.svg" alt="Xattai" className="h-8" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800 mb-8">
                        Bienvenido a tu Plataforma Xattai
                    </h1>
                    <form onSubmit={handleSubmit} className="w-full space-y-6">
                        <div>
                            <label htmlFor="rut" className="text-sm font-medium text-gray-600 block mb-1">Usuario o Email</label>
                            <input
                                id="rut"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full px-4 py-3 rounded-md border-2 border-gray-300 focus:outline-none focus:border-blue-600 transition-colors"
                            />
                        </div>
                        <div className="relative">
                            <label htmlFor="password" className="text-sm font-medium text-gray-600 block mb-1">Contraseña</label>
                            <input
                                id="password"
                                ref={passwordInputRef}
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full px-4 py-3 rounded-md border-2 border-gray-300 focus:outline-none focus:border-blue-600 transition-colors"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center text-gray-500 hover:text-gray-700"
                                tabIndex={-1}
                                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                            >
                                <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"} text-xl leading-none`}></i>
                            </button>
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 text-lg font-bold text-white rounded-md bg-[#001D85] hover:bg-[#0028A0] transition-colors disabled:opacity-75 flex items-center justify-center"
                        >
                            {loading && (
                                <svg className="animate-spin h-5 w-5 mr-2 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                                </svg>
                            )}
                            ACCEDER
                        </button>
                    </form>
                    <div className="mt-4 text-center">
                        <a href="/forgot-password" className="text-sm text-blue-600 hover:underline">
                            ¿Problemas con tu clave? <span className="font-bold">Recuperarla</span>
                        </a>
                    </div>
                    <div className="w-full mt-10 p-6 bg-gray-50 rounded-md border border-gray-200">
                        <p className="text-sm font-medium text-gray-700 mb-2">
                            ¿Tienes problemas para acceder a tu cuenta?
                        </p>
                        <div className="flex justify-between items-center text-sm mb-4">
                            <div>
                                <p className="font-semibold">Soporte Xattai</p>
                                <p className="text-blue-600 font-mono">+56 9 1234 5678</p>
                            </div>
                            <div>
                                <p className="font-semibold">Email</p>
                                <p className="text-blue-600 font-mono">soporte@xattai.cl</p>
                            </div>
                        </div>
                        <a href="https://www.xattai.cl/ayuda" className="w-full text-center block text-blue-600 font-bold hover:underline">
                            IR AL CENTRO DE AYUDA
                        </a>
                    </div>
                </div>
            </div>

            {/* Lado derecho: Fondo, sliders y notificaciones */}
            <div
                className="hidden md:flex flex-1 relative bg-cover bg-center transition-all duration-1000 ease-in-out"
                style={{ backgroundImage: `url(/xattai-bg.jpg)` }}
            >
                {/* Overlay oscuro */}
                <div className="absolute inset-0 bg-black/40"></div>

                {/* Contenido central */}
                <div className="flex flex-col justify-between w-full h-full relative z-10 p-8">
                    {/* Slider principal de publicidad */}
                    <div className="flex justify-center items-center flex-1 relative">
                        {/* Flecha izquierda */}
                        <button
                            onClick={() => setCurrentSlide(prev => (prev === 0 ? slides.length - 1 : prev - 1))}
                            className="absolute left-0 top-1/2 -translate-y-1/2 bg-black/40 text-white p-2 rounded-full hover:bg-black/70 z-20"
                            aria-label="Anterior"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        {/* Slider contenido */}
                        <div className="max-w-xl w-full bg-white/20 backdrop-blur-md rounded-2xl shadow-2xl p-6 text-white mx-auto">
                            <div
                                className="w-full h-48 bg-cover bg-center rounded-lg mb-4"
                                style={{ backgroundImage: `url(${slides[currentSlide].adImage})` }}
                            ></div>
                            <h2 className="text-2xl font-bold mb-2 leading-snug">
                                {slides[currentSlide].title}
                            </h2>
                            <a
                                href="#"
                                className="text-lg font-semibold flex items-center hover:underline"
                            >
                                {slides[currentSlide].linkText}
                                <svg
                                    className="h-5 w-5 ml-2"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M17 8l4 4m0 0l-4 4m4-4H3"
                                    />
                                </svg>
                            </a>
                            {/* Controles de navegación del slider principal */}
                            <div className="flex items-center justify-center space-x-2 mt-4">
                                {slides.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrentSlide(index)}
                                        className={`h-2 rounded-full transition-all duration-300 ${
                                            currentSlide === index ? "w-6 bg-white" : "w-2 bg-gray-400"
                                        }`}
                                    ></button>
                                ))}
                                {/* Play/Pause */}
                                <button
                                    onClick={() => setIsPlaying(p => !p)}
                                    className="ml-4 bg-black/40 p-2 rounded-full text-white hover:bg-black/70"
                                    aria-label={isPlaying ? "Pausar" : "Reproducir"}
                                >
                                    {isPlaying ? (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <rect x="6" y="4" width="4" height="16" rx="1" />
                                            <rect x="14" y="4" width="4" height="16" rx="1" />
                                        </svg>
                                    ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <polygon points="5,3 19,12 5,21" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>
                        {/* Flecha derecha */}
                        <button
                            onClick={() => setCurrentSlide(prev => (prev === slides.length - 1 ? 0 : prev + 1))}
                            className="absolute right-0 top-1/2 -translate-y-1/2 bg-black/40 text-white p-2 rounded-full hover:bg-black/70 z-20"
                            aria-label="Siguiente"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>

                    {/* Slider de notificaciones */}
                    <div className="flex justify-center pb-6">
                        <div className="bg-white/20 backdrop-blur-md rounded-full px-6 py-3 flex items-center space-x-4 shadow-lg">
                            <button
                                onClick={() =>
                                    setCurrentNotice((prev) => (prev - 1 + notices.length) % notices.length)
                                }
                                className="text-white hover:text-gray-300 transition-colors"
                            >
                                <svg
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15 19l-7-7 7-7"
                                    />
                                </svg>
                            </button>
                            <p className="text-sm text-white font-medium w-64 text-center">
                                {notices[currentNotice]}
                            </p>
                            <button
                                onClick={() => setCurrentNotice(prev => (prev + 1) % notices.length)}
                                className="text-white hover:text-gray-300 transition-colors"
                            >
                                <svg
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 5l7 7-7 7"
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <AppNotification 
                message={notification.message} 
                type={notification.type} 
                onClose={() => setNotification({ message: '', type: '' })} 
            />
        </div>
    );
}