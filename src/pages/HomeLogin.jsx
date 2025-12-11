import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Briefcase, UserCog, ArrowRight, Lock, X } from 'lucide-react';
import logoCedesp from '../assets/logo.png'; 

// --- IMPORTS DO BANCO DE DADOS (PARA LOGIN REAL) ---
import { db } from '../services/firebaseConnection';
import { collection, query, where, getDocs } from 'firebase/firestore';

export default function HomeLogin() {
  const navigate = useNavigate();

  // --- ESTADOS ---
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null); // 'diretor' ou 'educador'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // 1. Função que abre o modal
  const openLogin = (cargo) => {
    setSelectedRole(cargo);
    setEmail(''); 
    setPassword('');
    setShowLoginModal(true);
  };

  // 2. Lógica de Autenticação (Banco de Dados + Admin Mestre)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return alert("Preencha todos os campos!");

    setIsLoading(true);

    // --- PORTA DOS FUNDOS (BACKDOOR) PARA O PRIMEIRO ACESSO ---
    // Use isso para entrar e cadastrar os outros usuários no Dashboard
    if (email === "admin" && password === "admin") {
        setShowLoginModal(false);
        setIsLoading(false);
        // Entra como Diretor Mestre
        navigate('/dashboard', { state: { role: 'diretor', userEmail: 'SuperAdmin' } });
        return;
    }

    try {
        // Busca no banco se existe alguém com esse email, senha e cargo
        const q = query(collection(db, "login_acessos"), 
            where("email", "==", email),
            where("senha", "==", password), // Nota: Em app real, não salvar senha em texto puro! Mas para Hackathon ok.
            where("cargo", "==", selectedRole)
        );
        
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            // LOGIN SUCESSO!
            const userData = querySnapshot.docs[0].data();
            setShowLoginModal(false);
            navigate('/dashboard', { 
                state: { 
                    role: userData.cargo, 
                    userEmail: userData.email, 
                    userName: userData.nome 
                } 
            });
        } else {
            alert("Acesso Negado! Verifique email, senha e se você tem permissão para este cargo.");
        }
    } catch (err) {
        console.error(err);
        alert("Erro ao conectar com servidor de login.");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] flex flex-col items-center justify-between py-6 font-sans relative">
      
      {/* 1. CABEÇALHO */}
      <div className="flex flex-col items-center justify-center pt-8 animate-fadeIn">
            <img 
              src={logoCedesp} 
              alt="Logo CEDESP" 
              className="h-24 w-auto object-contain mb-4 hover:scale-105 transition-transform" 
            />
            <p className="text-gray-400 text-sm font-semibold tracking-wide uppercase">Sistema de Matrículas 2026</p>
      </div>

      {/* 2. O GRANDÃO (VAGAS) */}
      <div className="w-full max-w-md px-6 my-6 animate-fadeIn">
        <button 
          onClick={() => navigate('/matricula')}
          className="group relative w-full bg-white rounded-3xl p-8 shadow-xl border-2 border-transparent hover:border-[#e67a41] transition-all duration-300 transform hover:-translate-y-2 text-left"
        >
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
            <GraduationCap size={150} color="#e67a41" />
          </div>

          <div className="relative z-10">
            <div className="inline-block bg-orange-100 text-[#e67a41] px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider mb-5">
              Vagas Abertas
            </div>
            
            <h2 className="text-4xl font-extrabold text-gray-800 mb-3 group-hover:text-[#e67a41] transition-colors">
              Quero Estudar
            </h2>
            
            <p className="text-gray-500 font-medium leading-relaxed mb-8 max-w-[220px]">
              Garanta sua vaga nos cursos profissionalizantes do CEDESP.
            </p>
            
            <div className="w-full bg-[#e67a41] text-white py-4 rounded-xl font-bold text-center shadow-lg group-hover:bg-[#d56b35] transition-all flex items-center justify-center gap-2">
              Fazer Inscrição <ArrowRight size={22} />
            </div>
          </div>
        </button>
      </div>

      {/* 3. RODAPÉ (ADMINISTRATIVO) */}
      <div className="w-full max-w-md px-6 animate-fadeIn">
        <div className="relative flex py-5 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink-0 mx-4 text-gray-300 text-[10px] uppercase font-bold tracking-widest">Acesso Restrito</span>
            <div className="flex-grow border-t border-gray-200"></div>
        </div>

        <div className="grid grid-cols-2 gap-4 pb-4">
          <button 
            onClick={() => openLogin('diretor')}
            className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group"
          >
            <div className="bg-gray-50 p-2 rounded-lg group-hover:bg-gray-100 transition-colors">
               <Briefcase size={18} className="text-gray-500" />
            </div>
            <div className="text-left">
               <span className="block text-xs font-bold text-gray-700">Sou Técnico</span>
               <span className="block text-[10px] text-gray-400">Direção</span>
            </div>
          </button>

          <button 
            onClick={() => openLogin('educador')}
            className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all group"
          >
            <div className="bg-gray-50 p-2 rounded-lg group-hover:bg-gray-100 transition-colors">
               <UserCog size={18} className="text-gray-500" />
            </div>
            <div className="text-left">
               <span className="block text-xs font-bold text-gray-700">Sou Educador</span>
               <span className="block text-[10px] text-gray-400">Alunos</span>
            </div>
          </button>
        </div>
      </div>

      {/* --- 4. MODAL DE LOGIN (JANELINHA) --- */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl p-8 relative overflow-hidden">
            {/* Botão Fechar */}
            <button onClick={() => setShowLoginModal(false)} className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200 text-gray-500">
              <X size={20} />
            </button>

            {/* Icone */}
            <div className="flex flex-col items-center mb-6">
              <div className={`p-4 rounded-full mb-3 ${selectedRole === 'diretor' ? 'bg-purple-100 text-purple-600' : 'bg-orange-100 text-orange-600'}`}>
                <Lock size={32} />
              </div>
              <h2 className="text-xl font-bold text-gray-800">
                Acesso {selectedRole === 'diretor' ? 'Técnico' : 'Educador'}
              </h2>
              <p className="text-xs text-gray-400">Digite suas credenciais.</p>
            </div>

            {/* Form */}
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 ml-1">E-mail</label>
                <input 
                  type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@cedesp.com" autoFocus
                  className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#b26590] bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1 ml-1">Senha</label>
                <input 
                  type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
                  className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#b26590] bg-gray-50"
                />
              </div>
              <button 
                type="submit" disabled={isLoading}
                className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg mt-2 transition-transform active:scale-95 flex justify-center items-center gap-2
                  ${selectedRole === 'diretor' ? 'bg-[#b26590] hover:bg-[#914d73]' : 'bg-[#e67a41] hover:bg-[#cf622b]'}`}
              >
                {isLoading ? "Entrando..." : "Acessar Painel"} <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}