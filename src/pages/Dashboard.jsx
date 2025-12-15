import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, Edit3, Trash2, Settings, LogOut, User, Sun, Sunset, Filter, RefreshCw, 
  Save, ArrowDownAZ, XCircle, Search, LayoutGrid, Plus, AlertTriangle, FileText, X,
  ChevronLeft, ChevronRight, Hash, FileCheck, CheckCircle, 
  Camera, MapPin, GraduationCap, HeartPulse, Phone, Menu, FileDown, Briefcase
} from 'lucide-react';

import logoCedesp from '../assets/logo.png'; 
import { db } from '../services/firebaseConnection';
import { collection, query, onSnapshot, doc, deleteDoc, updateDoc, addDoc, setDoc } from 'firebase/firestore';

// IMPORT PARA PDF
import { PDFDownloadLink } from '@react-pdf/renderer';
import { FichaMatriculaPDF } from '../components/FichaMatriculaPDF';

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const { role, userEmail } = location.state || { role: 'educador', userEmail: 'visitante@cedesp.com' };
  const isDiretor = role === 'diretor'; 

  // --- ESTADOS GERAIS ---
  const [activeTab, setActiveTab] = useState('alunos');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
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

  // MODAIS
  const [editingAluno, setEditingAluno] = useState(null); 
  const [tabModal, setTabModal] = useState('geral');
  const [editingCurso, setEditingCurso] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null, nome: '' });

  // EQUIPE
  const [equipeList, setEquipeList] = useState([]);
  const [novoMembro, setNovoMembro] = useState({ nome: '', email: '', senha: '', cargo: 'educador' });

  // METAS DE VAGAS
  const [metasVagas, setMetasVagas] = useState([
    { id: 'Auxiliar Administrativo', manha: 30, tarde: 30 },
    { id: 'Criação de Páginas Web', manha: 20, tarde: 20 },
    { id: 'Operador de Microcomputador', manha: 25, tarde: 25 },
    { id: 'Mecânica de Motor Ciclo Otto', manha: 15, tarde: 15 },
    { id: 'Mecânica de Suspensão e Freios', manha: 15, tarde: 15 }, 
    { id: 'Eletricista Instalador com Automação Residencial', manha: 20, tarde: 20 },
    { id: 'Comando Elétricos e CLP', manha: 15, tarde: 15 }
  ]);

  // --- BUSCAR DADOS ---
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 4000);

    try {
      if (!db) throw new Error("Firebase não configurado.");
      
      const unsubAlunos = onSnapshot(query(collection(db, "alunos")), (snap) => {
        let lista = [];
        snap.forEach(doc => {
            const d = doc.data();
            lista.push({ 
              id: doc.id, 
              ...d,
              nomeCompleto: d.nomeCompleto || d.nome || "Sem Nome", 
              fotoUrl: d.fotoPerfil || d.fotoUrl || "", 
            });
        });
        setAlunos(lista);
        setLoading(false); 
        clearTimeout(timer);
      });

      const unsubCursos = onSnapshot(query(collection(db, "config_cursos")), (snap) => {
        let lista = [];
        snap.forEach(doc => lista.push({ id: doc.id, ...doc.data() }));
        if (lista.length > 0) {
            setMetasVagas(prev => prev.map(padrao => lista.find(c => c.id === padrao.id) || padrao));
        } else if (isDiretor) {
            metasVagas.forEach(c => setDoc(doc(db, "config_cursos", c.id), { manha: c.manha, tarde: c.tarde }).catch(console.error));
        }
      });

      let unsubEquipe = () => {};
      if (isDiretor) {
          unsubEquipe = onSnapshot(query(collection(db, "login_acessos")), (snap) => {
              let l = []; snap.forEach(doc => l.push({ id: doc.id, ...doc.data() }));
              setEquipeList(l);
          });
      }

      return () => { unsubAlunos(); unsubCursos(); unsubEquipe(); clearTimeout(timer); };
    } catch (e) { 
        console.error(e); 
        setLoading(false);
    }
  }, [isDiretor]);

  // --- ACTIONS ---
  const confirmDelete = async () => {
      try {
          await deleteDoc(doc(db, "alunos", deleteModal.id));
          setDeleteModal({ isOpen: false, id: null, nome: '' });
      } catch (err) { alert("Erro ao excluir: " + err.message); }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
        const dados = { ...editingAluno };
        if (dados.status === 'APROVADO' && !dados.numeroMatricula) {
            dados.numeroMatricula = `2026.${Math.floor(1000 + Math.random() * 9000)}`;
        }
        if (dados.nomeCompleto) dados.nomeCompleto = dados.nomeCompleto.toUpperCase();
        
        await updateDoc(doc(db, "alunos", editingAluno.id), dados);
        alert("Ficha atualizada com sucesso!");
        setIsSaving(false);
        setEditingAluno(null); // Fecha o modal após salvar
    } catch (err) { setIsSaving(false); alert("Erro ao salvar: " + err.message); }
  };

  const handleSaveCursoMeta = async (e) => {
      e.preventDefault();
      setIsSaving(true);
      try {
          await setDoc(doc(db, "config_cursos", editingCurso.id), { manha: Number(editingCurso.manha), tarde: Number(editingCurso.tarde) });
          setEditingCurso(null);
          setIsSaving(false);
      } catch (err) { setIsSaving(false); alert(err.message); }
  };

  const handleAddMembro = async (e) => {
      e.preventDefault();
      if(!novoMembro.nome || !novoMembro.email || !novoMembro.senha) return alert("Preencha todos os campos.");
      try { 
          await addDoc(collection(db, "login_acessos"), novoMembro); 
          setNovoMembro({ nome: '', email: '', senha: '', cargo: 'educador' }); 
          alert("Membro cadastrado!"); 
      } catch (err) { alert(err.message); }
  };
  
  const handleDeleteMembro = async (id) => { if(window.confirm("Remover acesso?")) await deleteDoc(doc(db, "login_acessos", id)); };

  const contarInscritos = (nome, periodo) => alunos.filter(a => (a.cursoPrincipal || a.nomeCurso) === nome && (a.periodoCurso === periodo || a.periodo === periodo) && (a.status || '').toUpperCase() === 'APROVADO').length;

  // --- FILTRAGEM ---
  const filteredSorted = alunos.filter(a => {
        const s = searchTerm.toLowerCase();
        const search = (a.nomeCompleto?.toLowerCase().includes(s)) || (a.cpf?.includes(s));
        const status = statusFilter === 'TODOS' ? true : (statusFilter === 'REJEITADO' ? (a.status||'').toUpperCase() === 'REJEITADO' : (a.status||'PENDENTE').toUpperCase() === statusFilter);
        const periodo = periodoFilter === 'TODOS' ? true : (a.periodoCurso || a.periodo || '').trim() === periodoFilter;
        return search && status && periodo;
    }).sort((a, b) => {
        if (sortOrder === 'AZ') return (a.nomeCompleto||'').localeCompare(b.nomeCompleto||'');
        if (sortOrder === 'RECENTES') return (b.dataCriacao?.seconds || 0) - (a.dataCriacao?.seconds || 0);
        return 0;
    });

  const currentData = filteredSorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredSorted.length / itemsPerPage);

  const stats = {
    total: alunos.length,
    pendentes: alunos.filter(a => (a.status||'PENDENTE').toUpperCase() === 'PENDENTE').length,
    aprovados: alunos.filter(a => (a.status||'').toUpperCase() === 'APROVADO').length
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-[#b26590] animate-pulse">Carregando Sistema CEDESP...</div>;

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex font-sans text-gray-800">
      
      {/* MENU MOBILE OVERLAY & BOTÃO */}
      {showMobileMenu && <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden" onClick={() => setShowMobileMenu(false)}></div>}
      <div className="fixed top-4 left-4 z-40 lg:hidden">
          <button onClick={() => setShowMobileMenu(true)} className="p-3 bg-white text-[#b26590] rounded-xl shadow-lg border active:scale-95 transition-transform">
             <Menu size={20}/>
          </button>
      </div>

      {/* SIDEBAR NAVEGAÇÃO */}
      <aside className={`fixed lg:sticky top-0 h-screen w-72 bg-white border-r border-[#EFEFEF] shadow-xl z-50 transition-transform duration-300 ${showMobileMenu ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 text-center border-b border-[#EFEFEF] relative">
          <button onClick={() => setShowMobileMenu(false)} className="absolute top-4 right-4 lg:hidden text-gray-400 hover:text-[#b26590]"><X size={20}/></button>
          <img src={logoCedesp} className="h-16 mx-auto mb-4 object-contain" alt="Logo" />
          <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#b26590]/10 text-[#b26590] border border-[#b26590]/20`}>
            {isDiretor ? 'Painel Diretoria' : 'Painel Educador'}
          </span>
        </div>
        <nav className="flex-1 px-4 mt-8 space-y-3">
          <NavBtn active={activeTab==='alunos'} onClick={()=>{setActiveTab('alunos');setShowMobileMenu(false)}} icon={<Users size={18}/>} label="Matrículas" />
          {isDiretor && <>
              <NavBtn active={activeTab==='vagas'} onClick={()=>{setActiveTab('vagas');setShowMobileMenu(false)}} icon={<LayoutGrid size={18}/>} label="Cursos & Vagas" />
              <NavBtn active={activeTab==='equipe'} onClick={()=>{setActiveTab('equipe');setShowMobileMenu(false)}} icon={<User size={18}/>} label="Acessos & Equipe" />
          </>}
        </nav>
        <div className="p-5 border-t border-[#EFEFEF] bg-[#FCFCFC]">
            <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Logado como</p>
            <p className="text-xs font-bold truncate mb-3" title={userEmail}>{userEmail}</p>
            <button onClick={() => navigate('/')} className="flex items-center justify-center gap-2 text-[#e67a41] hover:bg-[#e67a41] hover:text-white w-full py-2.5 text-xs font-bold border border-[#e67a41]/20 rounded-xl transition-all"><LogOut size={16}/> Sair</button>
        </div>
      </aside>

      <main className="flex-1 p-4 lg:p-10 overflow-y-auto max-h-screen lg:pt-10 pt-20">
        <header className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-4">
            <div>
                <h1 className="text-2xl lg:text-3xl font-extrabold text-gray-800 tracking-tight mb-1">{activeTab === 'alunos'?'Gestão de Alunos':activeTab==='vagas'?'Vagas por Turma':'Controle de Acessos'}</h1>
                <p className="text-gray-400 text-sm font-medium">Controle Interno - Matrícula 2026</p>
            </div>
            
            {activeTab === 'alunos' && (
                <div className="flex gap-4 w-full xl:w-auto overflow-x-auto pb-2 custom-scrollbar">
                    <StatsCard label="Total Inscritos" value={stats.total} color="text-gray-700" bg="bg-white" />
                    <StatsCard label="Pendentes" value={stats.pendentes} color="text-[#e67a41]" bg="bg-[#e67a41]/5" borderColor="border-[#e67a41]/20" />
                    <StatsCard label="Aprovados" value={stats.aprovados} color="text-[#b26590]" bg="bg-[#b26590]/5" borderColor="border-[#b26590]/20" />
                </div>
            )}
        </header>

        {activeTab === 'alunos' && (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[75vh]">
                <div className="p-4 border-b border-gray-50 flex flex-col lg:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full lg:max-w-md group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                        <input className="pl-12 pr-4 py-2.5 w-full bg-[#FAFAFA] border border-transparent focus:bg-white focus:border-[#b26590]/30 rounded-xl outline-none text-sm" placeholder="Buscar por nome, cpf, matrícula..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} />
                    </div>
                    <div className="flex flex-wrap md:flex-nowrap gap-2 w-full lg:w-auto justify-end">
                        <SelectFilter icon={<Filter size={14}/>} val={statusFilter} set={setStatusFilter} opts={["TODOS","PENDENTE","APROVADO","REJEITADO"]} />
                        <SelectFilter icon={<Sun size={14}/>} val={periodoFilter} set={setPeriodoFilter} opts={["TODOS","Manhã","Tarde"]} />
                        <button onClick={()=>setSortOrder(s=>s==='RECENTES'?'AZ':'RECENTES')} className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-lg border border-gray-200" title="Ordernar"><ArrowDownAZ size={16}/></button>
                        <button onClick={()=>window.location.reload()} className="p-2.5 bg-[#e67a41]/10 text-[#e67a41] hover:bg-[#e67a41]/20 rounded-lg" title="Atualizar"><RefreshCw size={16}/></button>
                    </div>
                </div>
                
                {/* TABELA DE ALUNOS COM SCROLL RESPONSIVO */}
                <div className="flex-1 overflow-auto custom-scrollbar bg-[#FCFCFC]">
                    <table className="w-full text-left text-sm relative border-collapse min-w-[900px]">
                        <thead className="bg-[#fcfcfc] text-gray-400 uppercase text-[10px] font-bold tracking-widest sticky top-0 z-10 border-b shadow-sm">
                          <tr><th className="p-5 pl-8">Identificação</th><th className="p-5">Curso & Período</th><th className="p-5 text-center">Status</th><th className="p-5 text-right pr-8">Controles</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 bg-white">
                            {currentData.map((aluno) => (
                                <tr key={aluno.id} className="hover:bg-[#FFFBF0] transition-colors group">
                                    <td className="p-5 pl-8">
                                        <div className="flex items-center gap-4">
                                            {aluno.fotoUrl ? (
                                                <img src={aluno.fotoUrl} className="w-10 h-10 rounded-full object-cover border border-gray-200 group-hover:scale-105 transition-transform"/>
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-400">{aluno.nomeCompleto?.[0]}</div>
                                            )}
                                            <div>
                                                <div className="font-bold text-gray-800 text-sm line-clamp-1">{aluno.nomeCompleto}</div>
                                                <div className="text-[10px] text-gray-400 font-mono mt-0.5 flex items-center gap-2">
                                                    <span>{aluno.cpf}</span>
                                                    {aluno.numeroMatricula && <span className="bg-[#b26590]/10 text-[#b26590] px-1 rounded font-bold">{aluno.numeroMatricula}</span>}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-5">
                                        <div className="font-semibold text-gray-600 text-xs mb-1 line-clamp-1">{aluno.cursoPrincipal}</div>
                                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${aluno.periodoCurso==='Manhã'?'text-[#f0a325] bg-[#f0a325]/10':'text-[#e67a41] bg-[#e67a41]/10'}`}>{aluno.periodoCurso}</span>
                                    </td>
                                    <td className="p-5 text-center"><StatusBadge status={aluno.status}/></td>
                                    <td className="p-5 text-right pr-8">
                                      <div className="flex justify-end gap-1 items-center opacity-70 group-hover:opacity-100 transition-opacity">
                                        <button onClick={()=>{setEditingAluno(aluno); setTabModal('geral')}} className="p-2 text-[#b26590] hover:bg-[#b26590]/10 rounded-xl flex items-center gap-1 font-bold text-[10px]" title="Abrir Ficha"><Edit3 size={16}/> <span className="hidden xl:inline">ABRIR</span></button>
                                        <button onClick={()=>setDeleteModal({ isOpen: true, id: aluno.id, nome: aluno.nomeCompleto })} className="p-2 text-gray-300 hover:text-red-500 rounded-xl" title="Excluir"><Trash2 size={16}/></button>
                                      </div>
                                    </td>
                                </tr>
                            ))}
                            {currentData.length === 0 && <tr><td colSpan={4} className="text-center p-10 text-gray-400">Nenhum aluno encontrado.</td></tr>}
                        </tbody>
                    </table>
                </div>
                <div className="p-4 border-t flex justify-between items-center text-xs text-gray-500"><span className="hidden md:inline font-bold">Mostrando {currentData.length} de {filteredSorted.length} fichas</span><div className="flex gap-2"><button disabled={currentPage===1} onClick={()=>setCurrentPage(p=>p-1)} className="btn-page"><ChevronLeft size={14}/></button><button disabled={currentPage>=totalPages} onClick={()=>setCurrentPage(p=>p+1)} className="btn-page"><ChevronRight size={14}/></button></div></div>
            </div>
        )}

        {/* ABA VAGAS */}
        {activeTab === 'vagas' && isDiretor && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fadeIn pb-10">
                {metasVagas.map(meta => (<div key={meta.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:border-[#b26590] transition-colors relative group"><div className="flex justify-between items-start mb-6"><h3 className="font-extrabold text-gray-700 text-sm border-l-4 border-[#b26590] pl-4 h-10 line-clamp-2 leading-relaxed flex items-center">{meta.id}</h3><button onClick={()=>setEditingCurso(meta)} className="bg-gray-50 hover:bg-[#b26590] hover:text-white p-2 rounded-xl text-gray-400 transition-colors"><Settings size={16}/></button></div><div className="grid grid-cols-2 gap-4"><VagaBarra label="Manhã" total={meta.manha} atual={contarInscritos(meta.id, 'Manhã')} color="bg-[#f0a325]"/><VagaBarra label="Tarde" total={meta.tarde} atual={contarInscritos(meta.id, 'Tarde')} color="bg-[#e67a41]"/></div></div>))}
            </div>
        )}

        {/* ABA EQUIPE */}
        {activeTab === 'equipe' && isDiretor && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn"><div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 p-8"><h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 text-lg"><User size={20} className="text-[#b26590]"/> Membros do Sistema</h3><div className="grid gap-3">{equipeList.map(m=>(<div key={m.id} className="flex justify-between items-center p-4 bg-white border border-gray-100 rounded-2xl hover:shadow-md transition-all group"><div className="flex gap-4 items-center"><div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-md ${m.cargo==='diretor'?'bg-[#b26590]':'bg-[#e67a41]'}`}>{m.cargo?.[0].toUpperCase()}</div><div><p className="font-bold text-sm text-gray-800">{m.nome}</p><p className="text-xs text-gray-400">{m.email}</p></div></div><button onClick={()=>handleDeleteMembro(m.id)} className="p-3 text-gray-300 hover:text-red-500 rounded-xl bg-gray-50 hover:bg-red-50"><Trash2 size={16}/></button></div>))}</div></div><div className="bg-[#b26590] p-8 rounded-[32px] text-white h-fit shadow-xl"><h3 className="font-bold text-xl mb-4 flex items-center gap-2"><Plus className="bg-white/20 rounded-full p-1"/> Novo Acesso</h3><p className="text-white/60 text-xs mb-6">Cadastre um novo educador ou diretor para acessar o sistema.</p><form onSubmit={handleAddMembro} className="space-y-4"><input className="input-dark" placeholder="Nome completo" value={novoMembro.nome} onChange={e=>setNovoMembro({...novoMembro, nome:e.target.value})} /><input className="input-dark" placeholder="Email de acesso" value={novoMembro.email} onChange={e=>setNovoMembro({...novoMembro, email:e.target.value})} /><input className="input-dark" type="password" placeholder="Senha provisória" value={novoMembro.senha} onChange={e=>setNovoMembro({...novoMembro, senha:e.target.value})} /><div className="flex gap-2"><button type="button" onClick={()=>setNovoMembro({...novoMembro,cargo:'educador'})} className={`btn-role ${novoMembro.cargo==='educador'?'active':''}`}>EDUCADOR</button><button type="button" onClick={()=>setNovoMembro({...novoMembro,cargo:'diretor'})} className={`btn-role ${novoMembro.cargo==='diretor'?'active':''}`}>DIRETOR</button></div><button type="submit" className="w-full py-3 bg-[#e67a41] hover:bg-[#d4662d] rounded-xl font-bold mt-4 shadow-lg text-xs uppercase tracking-widest transition-colors">CADASTRAR</button></form></div></div>
        )}
      </main>

      {/* --- MODAL EDITAR META --- */}
      {editingCurso && (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white rounded-3xl p-8 w-full max-w-sm relative shadow-2xl"><button onClick={()=>setEditingCurso(null)} className="absolute top-4 right-4 text-gray-300 hover:text-gray-500"><XCircle size={24}/></button><h3 className="text-center font-bold text-lg mb-6 text-[#b26590]">{editingCurso.id}</h3><form onSubmit={handleSaveCursoMeta} className="space-y-4"><InputMeta label="Manhã" color="#f0a325" value={editingCurso.manha} onChange={e=>setEditingCurso({...editingCurso, manha: e.target.value})} /><InputMeta label="Tarde" color="#e67a41" value={editingCurso.tarde} onChange={e=>setEditingCurso({...editingCurso, tarde: e.target.value})} /><button type="submit" disabled={isSaving} className="w-full py-3 bg-[#b26590] text-white rounded-xl font-bold shadow-lg hover:brightness-110 transition-all">Confirmar Alterações</button></form></div></div>)}
      
      {/* --- MODAL EXCLUIR --- */}
      {deleteModal.isOpen && (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white p-6 rounded-2xl w-full max-w-sm text-center shadow-2xl border-t-4 border-red-500"><div className="w-14 h-14 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner"><AlertTriangle size={32} /></div><h3 className="font-bold text-lg text-gray-800">Excluir Matrícula?</h3><p className="text-gray-500 text-sm mb-6 mt-1">Você está prestes a apagar <strong>{deleteModal.nome}</strong>. Esta ação não pode ser desfeita.</p><div className="flex gap-2"><button onClick={()=>setDeleteModal({isOpen:false})} className="btn-secondary flex-1 py-3">Cancelar</button><button onClick={confirmDelete} className="btn-danger flex-1 py-3 bg-red-500 hover:bg-red-600">Sim, Excluir</button></div></div></div>)}
      
      {/* --- MODAL EDITOR PRINCIPAL (Responsivo Mobile) --- */}
      {editingAluno && (
        <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-[60] flex items-center justify-center lg:p-6 overflow-hidden">
            <div className="bg-white w-full h-full lg:h-[90vh] lg:rounded-3xl shadow-2xl flex flex-col lg:flex-row overflow-hidden animate-fadeIn relative">
                
                {/* BUTTON FECHAR MOBILE */}
                <button onClick={()=>setEditingAluno(null)} className="absolute top-4 right-4 z-50 bg-white/20 p-2 rounded-full text-white lg:hidden"><X size={20}/></button>

                {/* SIDEBAR DO MODAL (Adaptável Mobile -> Horizontal, Desktop -> Vertical) */}
                <div className="w-full lg:w-72 bg-[#FAFAFA] border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col lg:h-full">
                    {/* INFO HEADER MOBILE/DESKTOP */}
                    <div className="p-4 lg:p-6 bg-white lg:bg-transparent shadow-sm lg:shadow-none flex lg:flex-col items-center gap-4 lg:gap-0 lg:text-center z-20">
                         {editingAluno.fotoUrl ? (
                            <img src={editingAluno.fotoUrl} className="w-12 h-12 lg:w-24 lg:h-24 rounded-full object-cover border-4 border-white shadow-md lg:mb-4 bg-gray-200"/> 
                         ) : (
                            <div className="w-12 h-12 lg:w-24 lg:h-24 bg-gray-200 rounded-full flex items-center justify-center text-gray-400 lg:mb-4"><User size={30}/></div>
                         )}
                         <div className="flex-1 lg:w-full">
                             <h3 className="font-bold text-gray-800 text-sm lg:text-base line-clamp-1">{editingAluno.nomeCompleto}</h3>
                             <p className="text-[10px] text-gray-400 font-mono flex items-center gap-1 lg:justify-center">{editingAluno.cpf}</p>
                         </div>
                    </div>
                    
                    {/* NAVEGAÇÃO ABAS - SCROLL HORIZONTAL NO MOBILE */}
                    <div className="flex-1 lg:overflow-y-auto custom-scrollbar">
                        <nav className="flex lg:flex-col p-2 lg:p-4 gap-2 overflow-x-auto lg:overflow-visible no-scrollbar">
                            <ModalTab label="Geral" icon={<User size={16}/>} active={tabModal==='geral'} onClick={()=>setTabModal('geral')} mobileCompact />
                            <ModalTab label="Escolar" icon={<GraduationCap size={16}/>} active={tabModal==='curso'} onClick={()=>setTabModal('curso')} mobileCompact />
                            <ModalTab label="Local" icon={<MapPin size={16}/>} active={tabModal==='endereco'} onClick={()=>setTabModal('endereco')} mobileCompact />
                            <ModalTab label="Família" icon={<Users size={16}/>} active={tabModal==='familia'} onClick={()=>setTabModal('familia')} mobileCompact />
                            <ModalTab label="Saúde" icon={<HeartPulse size={16}/>} active={tabModal==='saude'} onClick={()=>setTabModal('saude')} mobileCompact />
                            <ModalTab label="Contato" icon={<Phone size={16}/>} active={tabModal==='contato'} onClick={()=>setTabModal('contato')} mobileCompact />
                        </nav>
                    </div>

                    <div className="p-4 border-t hidden lg:block"><button onClick={()=>setEditingAluno(null)} className="w-full py-3 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-500 text-xs uppercase tracking-wide">Fechar ou Esc</button></div>
                </div>

                {/* CONTEÚDO DO FORMULÁRIO */}
                <div className="flex-1 flex flex-col bg-white overflow-hidden relative">
                    <div className="px-4 py-3 lg:px-8 lg:py-5 border-b border-gray-100 flex justify-between items-center bg-white z-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
                        <div className="bg-[#FFFBF0] px-3 py-1.5 rounded-xl border border-[#F5E6CA] flex items-center gap-2">
                             <span className="text-[10px] font-black text-[#d97706] uppercase hidden sm:inline">STATUS ATUAL:</span>
                             <select className="bg-transparent font-bold text-xs text-yellow-900 outline-none cursor-pointer uppercase" value={(editingAluno.status||'PENDENTE').toUpperCase()} onChange={e => setEditingAluno({...editingAluno, status: e.target.value})}><option value="PENDENTE">🟡 Análise</option><option value="APROVADO">🟢 Matriculado</option><option value="REJEITADO">🔴 Recusado</option></select>
                        </div>
                        
                        {/* --- CORREÇÃO DO BOTÃO PDF --- */}
                        <div className="flex gap-2">
                             {typeof PDFDownloadLink !== 'undefined' && editingAluno ? (
                                <PDFDownloadLink
                                    document={<FichaMatriculaPDF aluno={editingAluno} />}
                                    fileName={`ficha_${editingAluno.nomeCompleto?.replace(/\s+/g, '_') || 'matricula'}.pdf`}
                                    className="no-underline"
                                >
                                    {({ blob, url, loading, error }) => (
                                        <button type="button" disabled={loading} className="px-4 py-2 text-xs font-bold text-white bg-[#b26590] rounded-xl flex items-center gap-2 hover:bg-[#964f76] transition-all shadow-md shadow-[#b26590]/20">
                                            {loading ? '...' : <><FileDown size={16}/> <span className="hidden sm:inline">BAIXAR PDF</span></>}
                                        </button>
                                    )}
                                </PDFDownloadLink>
                            ) : null}
                            <button onClick={()=>setEditingAluno(null)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400 hidden lg:block"><X size={20}/></button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar bg-slate-50/50">
                        <form onSubmit={handleSaveEdit} className="space-y-6 max-w-3xl mx-auto pb-10">
                            
                            {/* TABS DE CONTEUDO */}
                            {tabModal === 'geral' && (
                                <div className="space-y-5 animate-fadeIn">
                                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><User className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Dados Pessoais</h4></div>
                                  <InputGroup label="Nome Completo do Aluno" value={editingAluno.nomeCompleto} onChange={v=>setEditingAluno({...editingAluno,nomeCompleto:v})}/>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="CPF" value={editingAluno.cpf} onChange={v=>setEditingAluno({...editingAluno,cpf:v})}/><InputGroup label="RG" value={editingAluno.rg} onChange={v=>setEditingAluno({...editingAluno,rg:v})}/></div>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3"><InputGroup label="Data Nasc" type="date" value={editingAluno.dataNascimento} onChange={v=>setEditingAluno({...editingAluno,dataNascimento:v})}/><InputGroup label="UF RG" value={editingAluno.ufRg} onChange={v=>setEditingAluno({...editingAluno,ufRg:v})}/><InputGroup label="Org Emissor" value={editingAluno.orgaoExpeditor} onChange={v=>setEditingAluno({...editingAluno,orgaoExpeditor:v})}/></div>
                                  <div className="grid grid-cols-2 gap-4"><InputGroup label="Naturalidade" value={editingAluno.naturalidade} onChange={v=>setEditingAluno({...editingAluno,naturalidade:v})}/><InputGroup label="Estado Nasc" value={editingAluno.estadoNascimento} onChange={v=>setEditingAluno({...editingAluno,estadoNascimento:v})}/></div>
                                  <div className="grid grid-cols-3 gap-2"><InputGroup label="Sexo" value={editingAluno.sexo} onChange={v=>setEditingAluno({...editingAluno,sexo:v})}/><InputGroup label="Raça/Cor" value={editingAluno.racaCor} onChange={v=>setEditingAluno({...editingAluno,racaCor:v})}/><InputGroup label="Civil" value={editingAluno.estadoCivil} onChange={v=>setEditingAluno({...editingAluno,estadoCivil:v})}/></div>
                                  <div className="grid grid-cols-2 gap-3 bg-gray-100 p-4 rounded-xl"><InputGroup label="Possui NIS?" value={editingAluno.nis} onChange={v=>setEditingAluno({...editingAluno,nis:v})}/><InputGroup label="Nacionalidade" value={editingAluno.nacionalidade} onChange={v=>setEditingAluno({...editingAluno,nacionalidade:v})}/></div>
                                  <div className="grid grid-cols-2 gap-4"><InputGroup label="Possui Filhos?" value={editingAluno.temFilhos} onChange={v=>setEditingAluno({...editingAluno,temFilhos:v})}/><InputGroup label="Qtd Filhos" value={editingAluno.quantosFilhos} onChange={v=>setEditingAluno({...editingAluno,quantosFilhos:v})}/></div>
                                </div>
                            )}

                            {tabModal === 'curso' && (
                                <div className="space-y-5 animate-fadeIn">
                                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><GraduationCap className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Escolaridade e Curso</h4></div>
                                  <div className="bg-[#b26590]/5 p-4 rounded-xl border border-[#b26590]/10 mb-4"><InputGroup label="Opção 1 de Curso (Principal)" value={editingAluno.cursoPrincipal} onChange={v=>setEditingAluno({...editingAluno,cursoPrincipal:v})}/></div>
                                  <InputGroup label="Opção 2 (Reserva)" value={editingAluno.cursoSecundario} onChange={v=>setEditingAluno({...editingAluno,cursoSecundario:v})}/>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="Turno Preferencial" value={editingAluno.periodoCurso} onChange={v=>setEditingAluno({...editingAluno,periodoCurso:v})}/><InputGroup label="Escolaridade Atual" value={editingAluno.escolaridadeNivel} onChange={v=>setEditingAluno({...editingAluno,escolaridadeNivel:v})}/></div>
                                  <InputGroup label="Escola Anterior / Atual" value={editingAluno.nomeEscola} onChange={v=>setEditingAluno({...editingAluno,nomeEscola:v})}/>
                                </div>
                            )}

                            {tabModal === 'endereco' && (
                                <div className="space-y-5 animate-fadeIn">
                                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><MapPin className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Localização</h4></div>
                                  <InputGroup label="Logradouro (Rua, Av)" value={editingAluno.logradouro} onChange={v=>setEditingAluno({...editingAluno,logradouro:v})}/>
                                  <div className="grid grid-cols-[1fr_2fr] gap-3"><InputGroup label="Número" value={editingAluno.numero} onChange={v=>setEditingAluno({...editingAluno,numero:v})}/><InputGroup label="Bairro" value={editingAluno.bairro} onChange={v=>setEditingAluno({...editingAluno,bairro:v})}/></div>
                                  <div className="grid grid-cols-2 gap-3"><InputGroup label="CEP" value={editingAluno.cep} onChange={v=>setEditingAluno({...editingAluno,cep:v})}/><InputGroup label="Cidade" value={editingAluno.cidade} onChange={v=>setEditingAluno({...editingAluno,cidade:v})}/></div>
                                  <div className="grid grid-cols-2 gap-3"><InputGroup label="Complemento" value={editingAluno.complemento} onChange={v=>setEditingAluno({...editingAluno,complemento:v})}/><InputGroup label="Ponto de Referência" value={editingAluno.pontoReferencia} onChange={v=>setEditingAluno({...editingAluno,pontoReferencia:v})}/></div>
                                </div>
                            )}

                            {tabModal === 'familia' && (
                                <div className="space-y-5 animate-fadeIn">
                                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><Users className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Socioeconômico</h4></div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3"><InputGroup label="Nome da Mãe" value={editingAluno.nomeMae} onChange={v=>setEditingAluno({...editingAluno,nomeMae:v})}/><InputGroup label="Nome do Pai" value={editingAluno.nomePai} onChange={v=>setEditingAluno({...editingAluno,nomePai:v})}/></div>
                                  <div className="my-4 border-t border-dashed pt-4">
                                      <InputGroup label="Responsável Legal (Se menor)" value={editingAluno.responsavelEducando} onChange={v=>setEditingAluno({...editingAluno,responsavelEducando:v})}/>
                                      <div className="grid grid-cols-2 gap-3 mt-3"><InputGroup label="Grau Parentesco" value={editingAluno.grauParentesco} onChange={v=>setEditingAluno({...editingAluno,grauParentesco:v})}/><InputGroup label="CPF Responsável" value={editingAluno.cpfResponsavel} onChange={v=>setEditingAluno({...editingAluno,cpfResponsavel:v})}/></div>
                                  </div>
                                  <InputGroup label="Profissão Resp. Financeiro" value={editingAluno.ocupacaoResponsavel} onChange={v=>setEditingAluno({...editingAluno,ocupacaoResponsavel:v})}/>
                                  <div className="bg-[#e67a41]/5 p-4 rounded-xl border border-[#e67a41]/20 grid grid-cols-2 gap-3"><InputGroup label="Renda Familiar Total R$" value={editingAluno.rendaFamiliarTotal} onChange={v=>setEditingAluno({...editingAluno,rendaFamiliarTotal:v})}/><InputGroup label="Recebe Benefício? Qual?" value={editingAluno.nomeBeneficio} onChange={v=>setEditingAluno({...editingAluno,nomeBeneficio:v})}/></div>
                                </div>
                            )}

                            {tabModal === 'saude' && (
                                <div className="space-y-5 animate-fadeIn">
                                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><HeartPulse className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Saúde e Uniforme</h4></div>
                                  <div className="grid grid-cols-2 gap-3"><InputGroup label="Possui Deficiência?" value={editingAluno.qualDeficiencia} onChange={v=>setEditingAluno({...editingAluno,qualDeficiencia:v})}/><InputGroup label="Alergia a algo?" value={editingAluno.alergia} onChange={v=>setEditingAluno({...editingAluno,alergia:v})}/></div>
                                  <InputGroup label="Problema de Saúde Crônico?" value={editingAluno.problemaSaude} onChange={v=>setEditingAluno({...editingAluno,problemaSaude:v})}/>
                                  <InputGroup label="Faz tratamento médico / Remédio?" value={editingAluno.tratamentoMedico} onChange={v=>setEditingAluno({...editingAluno,tratamentoMedico:v})}/>
                                  <div className="grid grid-cols-2 gap-3 mt-2"><InputGroup label="Vacinas em Dia?" value={editingAluno.vacinacaoEmDia} onChange={v=>setEditingAluno({...editingAluno,vacinacaoEmDia:v})}/><InputGroup label="UBS Referência" value={editingAluno.ubsReferencia} onChange={v=>setEditingAluno({...editingAluno,ubsReferencia:v})}/></div>
                                  <div className="bg-gray-100 p-4 rounded-xl mt-4">
                                      <p className="text-[10px] font-bold uppercase text-gray-500 mb-2">Medidas para EPI e Uniforme</p>
                                      <div className="grid grid-cols-4 gap-2"><InputGroup label="Jaleco" value={editingAluno.tamanhoJaleco} onChange={v=>setEditingAluno({...editingAluno,tamanhoJaleco:v})}/><InputGroup label="Camisa" value={editingAluno.tamanhoCamiseta} onChange={v=>setEditingAluno({...editingAluno,tamanhoCamiseta:v})}/><InputGroup label="Bota" value={editingAluno.tamanhoCalcado} onChange={v=>setEditingAluno({...editingAluno,tamanhoCalcado:v})}/><InputGroup label="Luva" value={editingAluno.tamanhoLuva} onChange={v=>setEditingAluno({...editingAluno,tamanhoLuva:v})}/></div>
                                  </div>
                                  <div className="pt-4"><label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Observações Gerais</label><textarea className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#b26590]" value={editingAluno.observacao||''} onChange={e=>setEditingAluno({...editingAluno,observacao:e.target.value})} rows="3"></textarea></div>
                                </div>
                            )}
                            
                            {tabModal === 'contato' && (
                                <div className="space-y-5 animate-fadeIn">
                                   <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><Phone className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Canais de Contato</h4></div>
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="Celular (WhatsApp)" value={editingAluno.celular} onChange={v=>setEditingAluno({...editingAluno,celular:v})}/><InputGroup label="Telefone Fixo" value={editingAluno.telefone} onChange={v=>setEditingAluno({...editingAluno,telefone:v})}/></div>
                                   <InputGroup label="Email Pessoal" value={editingAluno.email} onChange={v=>setEditingAluno({...editingAluno,email:v})}/>
                                   <div className="bg-[#FFFBF0] border border-[#F5E6CA] p-4 rounded-xl mt-4"><h5 className="text-[10px] font-black text-[#d97706] uppercase mb-3">Em caso de Emergência</h5><div className="grid grid-cols-1 md:grid-cols-2 gap-3"><InputGroup label="Telefone Recado" value={editingAluno.celularRecado} onChange={v=>setEditingAluno({...editingAluno,celularRecado:v})}/><InputGroup label="Falar com (Nome)" value={editingAluno.recadoCom} onChange={v=>setEditingAluno({...editingAluno,recadoCom:v})}/></div></div>
                                </div>
                            )}

                            <div className="pt-4 sticky bottom-0 bg-white/95 backdrop-blur border-t lg:static lg:bg-transparent lg:border-none lg:pt-0">
                                <button type="submit" className="w-full py-4 bg-[#e67a41] hover:bg-[#d56b35] active:scale-[0.99] text-white rounded-xl font-bold shadow-xl shadow-[#e67a41]/20 transition-all text-sm uppercase tracking-widest">{isSaving ? 'Salvando Alterações...' : 'Salvar Ficha'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
      )}
      
      {/* CSS E UTILS */}
      <style>{`
          .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; } .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; } .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; } @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } } .input-dark { width:100%; padding: 0.8rem; border-radius: 0.75rem; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.2); color:white; font-size: 0.8rem; outline: none; transition: all 0.2s; } .input-dark:focus { background: rgba(255,255,255,0.25); border-color: white; } .btn-role { flex:1; font-size: 0.7rem; padding: 0.5rem 0; border-radius: 0.5rem; border: 1px solid rgba(255,255,255,0.3); font-weight: 800; color: rgba(255,255,255,0.8); transition:all 0.2s; } .btn-role.active { background-color: white; color: #b26590; border-color: white; box-shadow: 0 4px 10px rgba(0,0,0,0.1); } .btn-page { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; background: white; border: 1px solid #e2e8f0; border-radius: 8px; color: #64748b; } .btn-page:disabled { opacity: 0.5; } .btn-secondary { background: white; border: 1px solid #e5e7eb; color: #4b5563; font-weight: 700; border-radius: 0.75rem; } .no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}

// SUBCOMPONENTES
function NavBtn({ active, onClick, icon, label }) { return (<button onClick={onClick} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition-all text-xs lg:text-sm ${active ? 'bg-[#b26590] text-white shadow-lg shadow-[#b26590]/30 translate-x-1' : 'text-gray-400 hover:bg-gray-50 hover:text-[#b26590]'}`}>{icon} <span className="hidden lg:block lg:flex-1 text-left">{label}</span></button>); }
function StatsCard({ label, value, color, bg, borderColor }) { return (<div className={`p-4 rounded-2xl min-w-[130px] border ${bg} ${borderColor || 'border-transparent'} text-center shadow-sm`}><h4 className={`text-2xl font-black ${color}`}>{value}</h4><p className={`text-[10px] uppercase font-bold tracking-wider ${color} opacity-80 mt-1`}>{label}</p></div>); }
function SelectFilter({ icon, val, set, opts }) { return (<div className="flex items-center bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-2 gap-2 hover:border-gray-200 transition-colors"><span className="text-gray-400">{icon}</span><select value={val} onChange={e=>set(e.target.value)} className="bg-transparent text-[10px] md:text-xs font-bold text-gray-500 outline-none uppercase cursor-pointer w-full md:w-auto min-w-[60px]">{opts.map(o => <option key={o} value={o}>{o}</option>)}</select></div>); }
function StatusBadge({ status }) { const s = (status || '').toUpperCase(); if(s==='APROVADO') return <span className="px-2 py-1 rounded bg-green-50 text-green-600 border border-green-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto"><CheckCircle size={10}/> MATRICULADO</span>; if(s==='REJEITADO') return <span className="px-2 py-1 rounded bg-red-50 text-red-500 border border-red-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto opacity-70">N. CLASSIFICADO</span>; return <span className="px-2 py-1 rounded bg-yellow-50 text-yellow-600 border border-yellow-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto"><Hash size={10}/> EM ANÁLISE</span> }
function VagaBarra({ label, total, atual, color }) { const p = total>0?Math.min((atual/total)*100,100):0; return (<div><div className="flex justify-between text-[10px] font-bold mb-1"><span className="text-gray-400 uppercase tracking-wide">{label}</span><span className={atual>=total?'text-red-500 font-black':'text-gray-600'}>{atual} / {total}</span></div><div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden"><div className={`h-full ${color} transition-all duration-500`} style={{width:`${p}%`}}></div></div></div>); }
function InputGroup({ label, value, onChange, type="text", full }) { return (<div className={full?'col-span-full':''}><label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-0.5">{label}</label><input type={type} className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 outline-none focus:border-[#b26590] focus:ring-1 focus:ring-[#b26590]/20 transition-all placeholder:text-gray-300" value={value||''} onChange={e=>onChange(e.target.value)} placeholder="..."/></div>); }
function InputMeta({ label, color, value, onChange }) { return (<div className="bg-gray-50 p-4 rounded-2xl border border-gray-100"><label className="text-[10px] font-black uppercase mb-1 block tracking-wider" style={{color}}>{label}</label><input type="number" className="w-full bg-transparent text-center font-bold text-2xl outline-none text-gray-700" value={value} onChange={onChange}/></div>) }
function ModalTab({ label, icon, active, onClick, mobileCompact }) { return (<button onClick={onClick} className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap lg:whitespace-normal ${active?'bg-[#b26590]/10 text-[#b26590] ring-1 ring-[#b26590]/20':'text-gray-500 hover:bg-gray-100'}`}>{icon} {label}</button>); }