// --- IMPORTANTE: CONFIGURAÇÃO DE BUFFER ---
import { Buffer } from 'buffer';
// Garante que o sistema de PDF funcione no navegador
if (typeof window !== 'undefined') {
  window.Buffer = window.Buffer || Buffer;
}

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// --- IMPORTAR AS TELAS ---
import HomeLogin from './pages/HomeLogin';
import Matricula from './pages/Matricula';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        
        {/* Rota 1: Tela Inicial (Login) */}
        <Route path="/" element={<HomeLogin />} />
        
        {/* Rota 2: Matrícula do Aluno */}
        <Route path="/matricula" element={<Matricula />} />
        
        {/* Rota 3: Dashboard do Diretor/Educador */}
        <Route path="/dashboard" element={<Dashboard />} /> 
        
      </Routes>
    </BrowserRouter>
  );
}

export default App;