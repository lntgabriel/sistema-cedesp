import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, CheckCircle, XCircle, Search, Edit3, Trash2, 
  Settings, LogOut, User, Sun, Sunset, Filter, RefreshCw, 
  Save, ArrowDownAZ, Calendar, Hash, ChevronLeft, ChevronRight, 
  FileCheck, Plus, Lock, LayoutGrid, X 
} from 'lucide-react';

import logoCedesp from '../assets/logo.png'; 
import { db } from '../services/firebaseConnection';
import { collection, query, onSnapshot, doc, deleteDoc, updateDoc, addDoc } from 'firebase/firestore';

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const { role, userEmail } = location.state || { role: 'educador', userEmail: 'visitante@cedesp.com' };
  const isDiretor = role === 'diretor'; 

  // --- ESTADOS GERAIS ---
  const [activeTab, setActiveTab] = useState('alunos');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [alunos, setAlunos] = useState([]);
  
  // PAGINAÇÃO E FILTROS
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [periodoFilter, setPeriodoFilter] = useState("TODOS");
  const [sortOrder, setSortOrder] = useState("RECENTES");

  // EDIÇÃO DE ALUNO
  const [editingAluno, setEditingAluno] = useState(null); 

  // --- EDIÇÃO DE CURSO (MODAL NOVO) ---
  const [editingCurso, setEditingCurso] = useState(null);

  // EQUIPE
  const [equipeList, setEquipeList] = useState([]);
  const [novoMembro, setNovoMembro] = useState({ nome: '', email: '', senha: '', cargo: 'educador' });

  // VAGAS (Estado local simulando a configuração vinda do banco)
  const [metasVagas, setMetasVagas] = useState([
    { id: 'Auxiliar Administrativo', manha: 30, tarde: 30 },
    { id: 'Criação de Páginas Web', manha: 20, tarde: 20 },
    { id: 'Elétrica', manha: 20, tarde: 20 },
    { id: 'Mecânica de Ciclo Otto', manha: 15, tarde: 15 },
    { id: 'Mecânica Suspensão e Freios', manha: 15, tarde: 15 },
    { id: 'Operador de Microcomputador', manha: 25, tarde: 25 },
  ]);

  // --- FETCH DATA ---
  useEffect(() => {
    try {
      if (!db) throw new Error("Firebase não config.");
      
      const unsubAlunos = onSnapshot(query(collection(db, "alunos")), (snap) => {
        let lista = [];
        snap.forEach(doc => lista.push({ 
            id: doc.id, 
            ...doc.data(), 
            nomeCompleto: doc.data().nomeCompleto || "Sem Nome", 
            cpf: doc.data().cpf || "---",
            cursoPrincipal: doc.data().cursoPrincipal || "Não Inf.",
            periodoCurso: doc.data().periodoCurso || "Indef."
        }));
        setAlunos(lista);
        setLoading(false);
      });

      let unsubEquipe = () => {};
      if (isDiretor) {
          unsubEquipe = onSnapshot(query(collection(db, "login_acessos")), (snap) => {
              let lista = [];
              snap.forEach(doc => lista.push({ id: doc.id, ...doc.data() }));
              setEquipeList(lista);
          });
      }

      return () => { unsubAlunos(); unsubEquipe(); };
    } catch (e) { console.log(e); setLoading(false); }
  }, [isDiretor]);

  // --- ACTIONS ---
  const handleDelete = async (id) => {
    if (!isDiretor) return alert("Permissão negada.");
    if (confirm("Deseja apagar definitivamente esta ficha?")) await deleteDoc(doc(db, "alunos", id));
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
        const dados = { ...editingAluno };
        if (dados.status === 'APROVADO' && !dados.numeroMatricula) {
            dados.numeroMatricula = `2026.${editingAluno.id.substring(0,4).toUpperCase()}`;
        }
        await updateDoc(doc(db, "alunos", editingAluno.id), dados);
        setTimeout(() => { setIsSaving(false); setEditingAluno(null); }, 500);
    } catch (err) { setIsSaving(false); alert("Erro: " + err.message); }
  };

  // --- SALVAR META DO CURSO (MODAL) ---
  const handleSaveCursoMeta = (e) => {
      e.preventDefault();
      // Atualiza a lista principal com os dados do modal
      setMetasVagas(metasVagas.map(m => m.id === editingCurso.id ? editingCurso : m));
      setEditingCurso(null);
      // Aqui entraria: await updateDoc(...) no firebase config_cursos
  };

  // EQUIPE ACTIONS
  const handleAddMembro = async (e) => {
      e.preventDefault();
      if(!novoMembro.nome || !novoMembro.email || !novoMembro.senha) return alert("Preencha campos");
      try {
          await addDoc(collection(db, "login_acessos"), novoMembro);
          setNovoMembro({ nome: '', email: '', senha: '', cargo: 'educador' });
          alert("Criado!");
      } catch (err) { alert(err.message); }
  };
  const handleDeleteMembro = async (id) => {
      if(confirm("Remover usuário?")) await deleteDoc(doc(db, "login_acessos", id));
  };

  // LÓGICA VAGAS
  const contarInscritos = (nome, periodo) => {
    return alunos.filter(a => a.cursoPrincipal === nome && a.periodoCurso === periodo && (a.status || '').toUpperCase() === 'APROVADO').length;
  };

  // FILTRAGEM
  const filteredSorted = alunos.filter(a => {
        const s = searchTerm.toLowerCase();
        const search = (a.nomeCompleto?.toLowerCase().includes(s)) || (a.cpf?.includes(s));
        const status = statusFilter === 'TODOS' ? true : 
                       (statusFilter === 'REJEITADO' ? (a.status||'').toUpperCase() === 'REJEITADO' : 
                       (a.status||'PENDENTE').toUpperCase() === statusFilter);
        const periodo = periodoFilter === 'TODOS' ? true : (a.periodoCurso || '').trim() === periodoFilter;
        return search && status && periodo;
    }).sort((a, b) => {
        if (sortOrder === 'AZ') return a.nomeCompleto.localeCompare(b.nomeCompleto);
        if (sortOrder === 'RECENTES') return b.dataCriacao?.seconds - a.dataCriacao?.seconds;
        return 0;
    });

  const currentData = filteredSorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredSorted.length / itemsPerPage);

  const stats = {
    total: alunos.length,
    pendentes: alunos.filter(a => (a.status||'').toUpperCase() === 'PENDENTE').length,
    aprovados: alunos.filter(a => (a.status||'').toUpperCase() === 'APROVADO').length
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-gray-400">Carregando painel...</div>;

  return (
    <div className="min-h-screen bg-[#f3f4f6] flex font-sans text-gray-800">
      
      {/* SIDEBAR */}
      <aside className="w-64 bg-white hidden md:flex flex-col border-r border-gray-100 shadow-xl z-20 relative">
        <div className="p-6 text-center border-b border-gray-50">
          <img src={logoCedesp} className="h-12 mx-auto mb-3" alt="Logo" />
          <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase ${isDiretor?'bg-purple-100 text-purple-600':'bg-orange-100 text-orange-600'}`}>{isDiretor ? 'Diretoria' : 'Educador'}</span>
        </div>
        <nav className="flex-1 px-4 mt-6 space-y-2">
          <button onClick={() => setActiveTab('alunos')} className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab==='alunos' ? 'bg-[#b26590] text-white shadow-lg shadow-pink-200 translate-x-1' : 'text-gray-400 hover:bg-gray-50'}`}><Users size={18}/> Matrículas</button>
          {isDiretor && (
            <>
                <button onClick={() => setActiveTab('vagas')} className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab==='vagas' ? 'bg-[#b26590] text-white shadow-lg shadow-pink-200 translate-x-1' : 'text-gray-400 hover:bg-gray-50'}`}><Settings size={18}/> Gestão Cursos</button>
                <button onClick={() => setActiveTab('equipe')} className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab==='equipe' ? 'bg-[#b26590] text-white shadow-lg shadow-pink-200 translate-x-1' : 'text-gray-400 hover:bg-gray-50'}`}><User size={18}/> Equipe & Acesso</button>
            </>
          )}
        </nav>
        <div className="p-4 border-t bg-gray-50">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Usuário</p>
            <p className="text-xs font-bold text-gray-700 truncate mb-3" title={userEmail}>{userEmail}</p>
            <button onClick={() => navigate('/')} className="flex items-center justify-center gap-2 text-red-500 hover:bg-red-50 w-full py-2 text-xs font-bold border border-red-100 rounded-lg transition-colors"><LogOut size={14}/> Sair</button>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <header className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-4 animate-fadeIn">
            <div>
                <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight">
                    {activeTab === 'alunos' && 'Matrículas'}
                    {activeTab === 'vagas' && 'Gestão de Cursos'}
                    {activeTab === 'equipe' && 'Acessos'}
                </h1>
                <p className="text-gray-400 text-sm mt-1 font-medium">Controle geral da unidade.</p>
            </div>
            {activeTab === 'alunos' && (
                <div className="flex gap-4">
                    <div className="bg-white px-6 py-3 rounded-2xl shadow-sm border border-gray-100"><span className="text-2xl font-bold text-gray-800 block">{stats.total}</span><span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Inscritos</span></div>
                    <div className="bg-[#fff9e6] border border-yellow-100 px-6 py-3 rounded-2xl shadow-sm text-yellow-700"><span className="text-2xl font-bold block">{stats.pendentes}</span><span className="text-[10px] uppercase font-bold tracking-wider opacity-70">Pendentes</span></div>
                    <div className="bg-green-50 border border-green-100 px-6 py-3 rounded-2xl shadow-sm text-green-700"><span className="text-2xl font-bold block">{stats.aprovados}</span><span className="text-[10px] uppercase font-bold tracking-wider opacity-70">Matriculados</span></div>
                </div>
            )}
        </header>

        {/* --- ABA 1: MATRÍCULAS --- */}
        {activeTab === 'alunos' && (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden animate-fadeIn flex flex-col h-[75vh]">
                <div className="p-5 border-b border-gray-50 flex flex-col xl:flex-row gap-4 justify-between items-center bg-white shrink-0">
                    <div className="relative w-full xl:max-w-md"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18}/><input className="pl-12 pr-4 py-2.5 w-full border border-gray-100 bg-gray-50 rounded-2xl outline-none focus:ring-2 focus:ring-[#b26590]/20 text-sm font-medium transition-all" placeholder="Buscar..." onChange={(e)=>setSearchTerm(e.target.value)} /></div>
                    <div className="flex gap-2 w-full xl:w-auto overflow-x-auto pb-1 xl:pb-0 items-center">
                        <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 min-w-fit"><Filter size={14} className="text-gray-400" /><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-transparent text-xs font-bold text-gray-600 outline-none cursor-pointer"><option value="TODOS">Todos Status</option><option value="PENDENTE">Pendentes</option><option value="APROVADO">Matriculados</option><option value="REJEITADO">N. Classificados</option></select></div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 min-w-fit"><Sun size={14} className="text-gray-400" /><select value={periodoFilter} onChange={(e) => setPeriodoFilter(e.target.value)} className="bg-transparent text-xs font-bold text-gray-600 outline-none cursor-pointer"><option value="TODOS">Todos Turnos</option><option value="Manhã">Manhã</option><option value="Tarde">Tarde</option></select></div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100 min-w-fit"><ArrowDownAZ size={14} className="text-gray-400"/><select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="bg-transparent text-xs font-bold text-gray-600 outline-none cursor-pointer"><option value="RECENTES">Mais Recentes</option><option value="AZ">Alfabetica</option></select></div>
                        <button onClick={()=>window.location.reload()} className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl"><RefreshCw size={16}/></button>
                    </div>
                </div>
                
                <div className="overflow-y-auto flex-1 custom-scrollbar">
                    <table className="w-full text-left text-sm relative">
                        <thead className="bg-gray-50/90 text-gray-400 uppercase text-[10px] font-bold tracking-widest sticky top-0 z-10 backdrop-blur-sm shadow-sm"><tr><th className="p-5 pl-8">Aluno</th><th className="p-5">Curso & Turno</th><th className="p-5">Status</th><th className="p-5">Data</th><th className="p-5 text-right pr-8">Ações</th></tr></thead>
                        <tbody className="divide-y divide-gray-50">
                            {currentData.map((aluno) => (
                                <tr key={aluno.id} className="hover:bg-purple-50/30 transition-colors group">
                                    <td className="p-5 pl-8"><div className="font-bold text-gray-800">{aluno.nomeCompleto}</div><div className="text-xs text-gray-400 font-mono mt-1 opacity-70 flex gap-2"><span>{aluno.cpf}</span>{aluno.numeroMatricula && <span className="text-purple-600 font-bold">Mat: {aluno.numeroMatricula}</span>}</div></td>
                                    <td className="p-5"><div className="font-medium text-gray-700">{aluno.cursoPrincipal}</div><div className={`inline-flex items-center gap-1.5 mt-1.5 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${aluno.periodoCurso==='Manhã'?'bg-orange-50 text-orange-500':'bg-blue-50 text-blue-500'}`}>{aluno.periodoCurso==='Manhã' ? <Sun size={10}/> : <Sunset size={10}/>} {aluno.periodoCurso}</div></td>
                                    <td className="p-5">
                                        {(() => { const st = (aluno.status||'').toUpperCase(); if (st === 'APROVADO') return <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-bold inline-flex items-center gap-1"><FileCheck size={12}/> Matriculado</span>; if (st === 'REJEITADO') return <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-500 text-xs font-bold line-through inline-flex items-center gap-1"><XCircle size={12}/> N. Classif.</span>; return <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-bold inline-flex items-center gap-1">Em Análise</span> })()}
                                    </td>
                                    <td className="p-5 text-gray-400 font-medium text-xs">{aluno.dataCriacao?.seconds ? new Date(aluno.dataCriacao.seconds * 1000).toLocaleDateString() : '---'}</td>
                                    <td className="p-5 text-right pr-8 flex justify-end gap-2"><button onClick={()=>setEditingAluno(aluno)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg"><Edit3 size={18}/></button>{isDiretor && <button onClick={()=>handleDelete(aluno.id)} className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={18}/></button>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {currentData.length === 0 && <div className="p-10 text-center text-gray-400 text-sm">Nenhum resultado.</div>}
                </div>
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center shrink-0"><span className="text-xs text-gray-400 font-bold">Total: {filteredSorted.length}</span><div className="flex gap-2"><button disabled={currentPage===1} onClick={()=>setCurrentPage(prev=>Math.max(prev-1, 1))} className="p-2 bg-white border rounded disabled:opacity-50"><ChevronLeft size={16}/></button><span className="px-4 py-2 bg-white border rounded text-xs font-bold flex items-center">Pág {currentPage}</span><button disabled={currentPage>=totalPages} onClick={()=>setCurrentPage(prev=>Math.min(prev+1, totalPages))} className="p-2 bg-white border rounded disabled:opacity-50"><ChevronRight size={16}/></button></div></div>
            </div>
        )}

        {/* --- ABA 2: VAGAS (COM BOTÃO DE EDITAR INDIVIDUAL) --- */}
        {activeTab === 'vagas' && isDiretor && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-fadeIn pb-10">
                {metasVagas.map(meta => {
                    const ocupM = contarInscritos(meta.id, 'Manhã');
                    const ocupT = contarInscritos(meta.id, 'Tarde');
                    
                    const pctM = (ocupM / meta.manha) * 100;
                    const pctT = (ocupT / meta.tarde) * 100;
                    
                    return (
                        <div key={meta.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 group transition-all hover:border-[#b26590]">
                            <div className="flex justify-between items-start mb-6">
                                <h3 className="font-bold text-gray-800 text-lg border-l-4 border-[#b26590] pl-4">{meta.id}</h3>
                                <button onClick={()=>setEditingCurso(meta)} className="p-2 bg-gray-50 text-gray-500 rounded-xl hover:bg-[#b26590] hover:text-white transition-colors" title="Editar Vagas"><Edit3 size={18}/></button>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-orange-50/60 p-4 rounded-xl border border-orange-100"><div className="flex justify-between mb-2"><span className="text-xs font-bold text-orange-600 flex items-center gap-1"><Sun size={14}/> MANHÃ</span><span className={`text-xs font-extrabold ${(ocupM/meta.manha)>=1 ? 'text-red-600':'text-orange-700'}`}>{ocupM}/{meta.manha}</span></div><div className="h-2 w-full bg-orange-200 rounded-full overflow-hidden"><div className={`h-full transition-all duration-700 ${(ocupM/meta.manha)>=1?'bg-red-500':'bg-orange-500'}`} style={{width: `${Math.min(pctM, 100)}%`}}></div></div></div>
                                <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-100"><div className="flex justify-between mb-2"><span className="text-xs font-bold text-blue-600 flex items-center gap-1"><Sunset size={14}/> TARDE</span><span className={`text-xs font-extrabold ${(ocupT/meta.tarde)>=1 ? 'text-red-600':'text-blue-700'}`}>{ocupT}/{meta.tarde}</span></div><div className="h-2 w-full bg-blue-200 rounded-full overflow-hidden"><div className={`h-full transition-all duration-700 ${(ocupT/meta.tarde)>=1?'bg-red-500':'bg-blue-500'}`} style={{width: `${Math.min(pctT, 100)}%`}}></div></div></div>
                            </div>
                        </div>
                    )
                })}
            </div>
        )}

        {/* --- ABA 3: EQUIPE --- */}
        {activeTab === 'equipe' && isDiretor && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn">
                <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 p-6 overflow-hidden">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><User size={20}/> Membros Cadastrados</h3>
                    {equipeList.length === 0 ? <p className="text-gray-400 text-sm italic">Nenhum outro usuário cadastrado.</p> : (
                        <div className="space-y-3">
                            {equipeList.map(m => (
                                <div key={m.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-purple-200 transition-colors">
                                    <div className="flex gap-3 items-center">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-xs shadow-sm ${m.cargo==='diretor'?'bg-purple-600':'bg-orange-500'}`}>{m.cargo?.[0].toUpperCase()}</div>
                                        <div><p className="font-bold text-sm text-gray-800">{m.nome}</p><p className="text-xs text-gray-400 font-mono">{m.email}</p></div>
                                    </div>
                                    <div className="flex items-center gap-3"><span className="text-[9px] uppercase font-bold tracking-wider text-gray-400 border px-2 py-1 rounded bg-white">{m.cargo}</span><button onClick={()=>handleDeleteMembro(m.id)} className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16}/></button></div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <div className="bg-[#b26590] p-8 rounded-3xl shadow-lg text-white h-fit">
                    <h3 className="font-bold text-xl mb-6 flex items-center gap-2"> Novo Acesso</h3>
                    <form onSubmit={handleAddMembro} className="space-y-4">
                        <div><label className="text-xs font-bold opacity-70 uppercase ml-1">Nome Completo</label><input className="input-transparente" value={novoMembro.nome} onChange={e=>setNovoMembro({...novoMembro, nome: e.target.value})} /></div>
                        <div><label className="text-xs font-bold opacity-70 uppercase ml-1">Email</label><input type="email" className="input-transparente" value={novoMembro.email} onChange={e=>setNovoMembro({...novoMembro, email: e.target.value})} /></div>
                        <div><label className="text-xs font-bold opacity-70 uppercase ml-1">Senha</label><input className="input-transparente" value={novoMembro.senha} onChange={e=>setNovoMembro({...novoMembro, senha: e.target.value})} /></div>
                        <div className="grid grid-cols-2 gap-2 mt-4"><button type="button" onClick={()=>setNovoMembro({...novoMembro, cargo: 'educador'})} className={`py-2 rounded-lg font-bold text-sm transition-all border ${novoMembro.cargo==='educador' ? 'bg-white text-[#b26590]' : 'border-white/30 text-white/50 hover:bg-white/10'}`}>Educador</button><button type="button" onClick={()=>setNovoMembro({...novoMembro, cargo: 'diretor'})} className={`py-2 rounded-lg font-bold text-sm transition-all border ${novoMembro.cargo==='diretor' ? 'bg-white text-[#b26590]' : 'border-white/30 text-white/50 hover:bg-white/10'}`}>Diretor</button></div>
                        <button type="submit" className="w-full py-3.5 bg-white text-[#b26590] rounded-xl font-bold mt-4 shadow-lg hover:shadow-xl hover:bg-opacity-95 transform active:scale-95 transition-all flex justify-center gap-2 items-center"><Plus size={18}/> Cadastrar</button>
                    </form>
                </div>
            </div>
        )}
      </main>

      {/* --- MODAL: EDITAR ALUNO (MESMA COISA DE ANTES) --- */}
      {editingAluno && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
                <div className="p-5 border-b flex justify-between items-center bg-gray-50"><h3 className="font-bold text-gray-800 text-lg">Ficha Completa</h3><button onClick={()=>setEditingAluno(null)} className="p-1.5 rounded-full hover:bg-gray-200 transition-colors"><XCircle size={22} className="text-gray-400"/></button></div>
                <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                    <form onSubmit={handleSaveEdit} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className={`p-4 rounded-xl border ${isDiretor ? 'bg-yellow-50 border-yellow-200' : 'bg-gray-50 border-gray-100'}`}><label className="label-admin">Status</label><select disabled={!isDiretor} className={`input-admin font-bold ${isDiretor?'text-yellow-900 bg-white':'text-gray-500 bg-transparent'}`} value={(editingAluno.status || 'PENDENTE').toUpperCase()} onChange={e => setEditingAluno({...editingAluno, status: e.target.value})}><option value="PENDENTE">🟡 Aguardando</option><option value="APROVADO">🟢 MATRICULADO</option><option value="REJEITADO">🔴 Não Classificado</option></select></div>
                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-200"><label className="label-admin text-blue-800">Nº Matrícula</label><div className="bg-white/50 text-blue-900 font-mono font-bold text-lg w-full">{editingAluno.numeroMatricula || (editingAluno.status === 'APROVADO' ? `2026.${editingAluno.id.slice(0,4).toUpperCase()}` : '---')}</div></div>
                        </div>
                        <div className="space-y-3"><h4 className="text-xs font-extrabold text-[#b26590] border-b pb-1 uppercase">Identificação</h4><div className="grid grid-cols-1 md:grid-cols-2 gap-3"><div><label className="label-admin">Nome</label><input className="input-admin" value={editingAluno.nomeCompleto} onChange={e=>setEditingAluno({...editingAluno, nomeCompleto: e.target.value})}/></div><div><label className="label-admin">CPF</label><input className="input-admin" value={editingAluno.cpf} onChange={e=>setEditingAluno({...editingAluno, cpf: e.target.value})}/></div><div><label className="label-admin">Curso</label><input className="input-admin bg-gray-50" value={editingAluno.cursoPrincipal} onChange={e=>setEditingAluno({...editingAluno, cursoPrincipal: e.target.value})}/></div><div><label className="label-admin">Turno</label><select className="input-admin" value={editingAluno.periodoCurso} onChange={e=>setEditingAluno({...editingAluno, periodoCurso: e.target.value})}><option>Manhã</option><option>Tarde</option></select></div></div></div>
                        <div className="space-y-3"><h4 className="text-xs font-extrabold text-[#b26590] border-b pb-1 uppercase">Contato</h4><div className="grid grid-cols-2 gap-3"><div><label className="label-admin">Celular</label><input className="input-admin" value={editingAluno.celular} onChange={e=>setEditingAluno({...editingAluno, celular: e.target.value})}/></div><div><label className="label-admin">E-mail</label><input className="input-admin" value={editingAluno.email} onChange={e=>setEditingAluno({...editingAluno, email: e.target.value})}/></div></div></div>
                    </form>
                </div>
                <div className="p-5 border-t flex justify-end gap-3 bg-gray-50"><button onClick={()=>setEditingAluno(null)} className="px-5 py-2.5 text-sm font-bold text-gray-500 hover:text-gray-700">Cancelar</button><button onClick={handleSaveEdit} disabled={isSaving} className="px-6 py-2.5 bg-[#e67a41] text-white rounded-xl font-bold shadow-md hover:bg-[#d56b35] flex items-center gap-2">{isSaving ? '...' : 'Salvar'}</button></div>
            </div>
        </div>
      )}

      {/* --- MODAL NOVO: EDITAR VAGAS DO CURSO --- */}
      {editingCurso && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm relative">
                <button onClick={() => setEditingCurso(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={20}/></button>
                <div className="mb-6 text-center">
                    <h3 className="text-[#b26590] font-bold text-lg leading-tight mb-1">{editingCurso.id}</h3>
                    <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">Ajuste de Metas de Vagas</p>
                </div>
                <form onSubmit={handleSaveCursoMeta} className="space-y-4">
                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-200">
                        <label className="text-xs font-extrabold text-orange-600 flex items-center gap-2 mb-2"><Sun size={14}/> TURMA MANHÃ</label>
                        <input type="number" className="w-full p-2 text-center font-bold text-xl border rounded-lg focus:ring-2 focus:ring-orange-400 outline-none" value={editingCurso.manha} onChange={(e) => setEditingCurso({ ...editingCurso, manha: e.target.value })} />
                    </div>
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                        <label className="text-xs font-extrabold text-blue-600 flex items-center gap-2 mb-2"><Sunset size={14}/> TURMA TARDE</label>
                        <input type="number" className="w-full p-2 text-center font-bold text-xl border rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" value={editingCurso.tarde} onChange={(e) => setEditingCurso({ ...editingCurso, tarde: e.target.value })} />
                    </div>
                    <button type="submit" className="w-full py-3 bg-gray-800 text-white rounded-xl font-bold hover:bg-black transition-colors mt-2">Atualizar Metas</button>
                </form>
            </div>
        </div>
      )}

      <style>{`.input-transparente { width: 100%; padding: 12px; background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.3); border-radius: 12px; color: white; outline: none; font-size: 0.95rem; } .input-transparente::placeholder { color: rgba(255,255,255,0.7); } .label-admin { display: block; font-size: 0.65rem; font-weight: 800; text-transform: uppercase; color: #9ca3af; margin-bottom: 3px; letter-spacing: 0.05em; } .input-admin { width: 100%; padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 0.85rem; font-weight: 600; outline: none; transition: 0.2s; color: #1f2937; background: #fff; } .input-admin:focus { border-color: #b26590; box-shadow: 0 0 0 3px rgba(178, 101, 144, 0.1); }`}</style>
    </div>
  );
}  