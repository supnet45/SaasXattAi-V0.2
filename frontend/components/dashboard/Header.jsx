import React, { useState } from 'react';
import { Sun, Moon, Bell } from 'lucide-react';

export default function Header({ title }) {
  const [isDark, setIsDark] = useState(false);

  const toggleDarkMode = () => {
    setIsDark(!isDark);
    // En una app real, esto cambiaría la clase 'dark' en el elemento <html>
    // document.documentElement.classList.toggle('dark');
  };

  return (
    <header className="flex items-center justify-between h-16 px-6 bg-white border-b border-gray-200">
      <h1 className="text-2xl font-semibold text-gray-800">{title}</h1>
      <div className="flex items-center gap-4">
        <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
          {isDark ? <Sun size={22} /> : <Moon size={22} />}
        </button>
        <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
          <Bell size={22} />
        </button>
        <div className="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold">
          A
        </div>
      </div>
    </header>
  );
}