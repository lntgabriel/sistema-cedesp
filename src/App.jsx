import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// --- IMPORTAR AS TELAS ---
// O React precisa saber onde estão os arquivos
import HomeLogin from './pages/HomeLogin';
import Matricula from './pages/Matricula';
import Dashboard from './pages/Dashboard'; // <--- ESTA LINHA É ESSENCIAL

function App() {
  return (
    <BrowserRouter>
      <Routes>
        
        {/* Rota 1: Tela Inicial (Login) */}
        <Route path="/" element={<HomeLogin />} />
        
        {/* Rota 2: Matrícula do Aluno */}
        <Route path="/matricula" element={<Matricula />} />
        
        {/* Rota 3: Dashboard do Diretor/Educador */}
        {/* SEM ESSA LINHA, A TELA FICA BRANCA AO ENTRAR! */}
        <Route path="/dashboard" element={<Dashboard />} /> 
        
      </Routes>
    </BrowserRouter>
  );
}

export default App;