import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, Edit3, Trash2, Settings, LogOut, User, Sun, Sunset, Filter, RefreshCw, 
  Save, ArrowDownAZ, XCircle, Search, LayoutGrid, Plus, AlertTriangle, X,
  ChevronLeft, ChevronRight, CheckCircle, Camera, MapPin, GraduationCap, HeartPulse, Phone,
  FileDown // Ícone para o botão de PDF
} from 'lucide-react';

// --- NOVOS IMPORTS PARA O PDF ---
import { PDFDownloadLink } from '@react-pdf/renderer';
import { FichaMatriculaPDF } from '../components/FichaMatriculaPDF'; // Importa o componente que criamos

import logoCedesp from '../assets/logo.png'; 
import { db } from '../services/firebaseConnection';
import { collection, query, onSnapshot, doc, deleteDoc, updateDoc, addDoc, setDoc } from 'firebase/firestore';

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  // Dados do Login
  const { role, userEmail } = location.state || { role: 'educador', userEmail: 'visitante@cedesp.com' };
  const isDiretor = role === 'diretor'; 

  // --- ESTADOS GERAIS ---
  const [activeTab, setActiveTab] = useState('alunos');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [alunos, setAlunos] = useState([]);
  
  // PAGINAÇÃO E FILTROS
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [periodoFilter, setPeriodoFilter] = useState("TODOS");
  const [sortOrder, setSortOrder] = useState("RECENTES");

  // MODAIS
  const [editingAluno, setEditingAluno] = useState(null); 
  const [tabModal, setTabModal] = useState('geral'); // Controle das abas do modal de aluno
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
    { id: 'Mecânica de Suspensão, Direção e Freios', manha: 15, tarde: 15 }, 
    { id: 'Eletricista Instalador com Automação Residencial', manha: 20, tarde: 20 },
    { id: 'Comandos Elétricos e CLP', manha: 15, tarde: 15 }
  ]);

  // --- BUSCAR DADOS DO BANCO (FIREBASE) ---
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 4000);

    try {
      if (!db) throw new Error("Firebase não configurado.");
      
      const unsubAlunos = onSnapshot(query(collection(db, "alunos")), (snap) => {
        let lista = [];
        snap.forEach(doc => {
            const data = doc.data();
            lista.push({ 
              id: doc.id, 
              ...data,
              nomeCompleto: data.nomeCompleto || data.nome || "Sem Nome", 
              fotoUrl: data.fotoPerfil || data.fotoUrl || "", 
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
              let lista = [];
              snap.forEach(doc => lista.push({ id: doc.id, ...doc.data() }));
              setEquipeList(lista);
          });
      }

      return () => { unsubAlunos(); unsubCursos(); unsubEquipe(); clearTimeout(timer); };
    } catch (e) { 
        console.error(e); 
        setLoading(false);
    }
  }, [isDiretor]);

  // --- ACTIONS (AÇÕES) ---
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
        dados.nomeCompleto = dados.nomeCompleto?.toUpperCase();
        await updateDoc(doc(db, "alunos", editingAluno.id), dados);
        alert("Dados atualizados com sucesso!");
        setIsSaving(false);
        setEditingAluno(null);
    } catch (err) { setIsSaving(false); alert("Erro: " + err.message); }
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
  
  const handleDeleteMembro = async (id) => { if(confirm("Remover acesso?")) await deleteDoc(doc(db, "login_acessos", id)); };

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

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-[#b26590] animate-pulse">Carregando Sistema...</div>;

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex font-sans text-gray-800">
      
      <aside className="w-20 lg:w-64 bg-white flex flex-col border-r border-[#EFEFEF] sticky top-0 h-screen z-30 transition-all">
        <div className="p-4 lg:p-6 text-center border-b border-[#EFEFEF]">
          <img src={logoCedesp} className="h-10 lg:h-16 mx-auto mb-4 object-contain" alt="Logo" />
          <span className="hidden lg:inline-block px-3 py-1 rounded-full text-[10px] font-extrabold tracking-widest uppercase border border-[#b26590]/20 text-[#b26590] bg-[#b26590]/5">
            {role.toUpperCase()}
          </span>
        </div>
        
        <nav className="flex-1 px-2 lg:px-4 mt-8 space-y-2">
          <NavBtn active={activeTab==='alunos'} onClick={()=>setActiveTab('alunos')} icon={<Users size={20}/>} label="Matrículas" />
          {isDiretor && (
            <>
                <NavBtn active={activeTab==='vagas'} onClick={()=>setActiveTab('vagas')} icon={<LayoutGrid size={20}/>} label="Cursos & Vagas" />
                <NavBtn active={activeTab==='equipe'} onClick={()=>setActiveTab('equipe')} icon={<User size={20}/>} label="Equipe & Acesso" />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-[#EFEFEF]">
            <button onClick={() => navigate('/')} className="flex items-center justify-center lg:justify-start gap-3 text-[#e67a41] hover:bg-[#FFF0EB] w-full p-3 rounded-xl transition-all font-bold">
                <LogOut size={20}/>
                <span className="hidden lg:block text-xs">Sair do Sistema</span>
            </button>
        </div>
      </aside>

      <main className="flex-1 p-4 lg:p-10 overflow-y-auto max-h-screen">
        <header className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-4">
            <div>
                <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight mb-1">{activeTab === 'alunos'?'Gestão de Alunos':activeTab==='vagas'?'Controle de Vagas':'Controle de Acessos'}</h1>
                <p className="text-gray-400 text-sm font-medium">Bem vindo, {userEmail}</p>
            </div>
            
            {activeTab === 'alunos' && (
                <div className="flex gap-4 w-full xl:w-auto">
                    <StatsCard label="Total" value={stats.total} color="text-gray-700" bg="bg-white" />
                    <StatsCard label="Pendentes" value={stats.pendentes} color="text-[#e67a41]" bg="bg-[#e67a41]/5" borderColor="border-[#e67a41]/20" />
                    <StatsCard label="Matriculados" value={stats.aprovados} color="text-[#b26590]" bg="bg-[#b26590]/5" borderColor="border-[#b26590]/20" />
                </div>
            )}
        </header>

        {activeTab === 'alunos' && (
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[75vh]">
                <div className="p-4 border-b border-gray-50 flex flex-col md:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full md:max-w-md group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18}/>
                        <input className="pl-12 pr-4 py-2.5 w-full bg-[#FAFAFA] border border-transparent focus:bg-white focus:border-[#b26590]/30 rounded-xl outline-none text-sm" placeholder="Buscar por nome, cpf..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} />
                    </div>
                    <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-1">
                        <SelectFilter icon={<Filter size={14}/>} val={statusFilter} set={setStatusFilter} opts={["TODOS","PENDENTE","APROVADO","REJEITADO"]} />
                        <SelectFilter icon={<Sun size={14}/>} val={periodoFilter} set={setPeriodoFilter} opts={["TODOS","Manhã","Tarde"]} />
                        <button onClick={()=>setSortOrder(s=>s==='RECENTES'?'AZ':'RECENTES')} className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-lg border border-gray-200"><ArrowDownAZ size={16}/></button>
                        <button onClick={()=>window.location.reload()} className="p-2.5 bg-[#e67a41]/10 text-[#e67a41] hover:bg-[#e67a41]/20 rounded-lg"><RefreshCw size={16}/></button>
                    </div>
                </div>
                
                <div className="flex-1 overflow-auto custom-scrollbar">
                    <table className="w-full text-left text-sm relative border-collapse">
                        <thead className="bg-[#FCFCFC] text-gray-400 text-[11px] uppercase font-bold tracking-wider sticky top-0 z-10 shadow-sm">
                            <tr><th className="p-4 pl-6">Aluno(a)</th><th className="p-4 hidden md:table-cell">Curso & Turno</th><th className="p-4 text-center">Status</th><th className="p-4 text-right pr-6">Gerenciar</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {currentData.map((aluno) => (
                                <tr key={aluno.id} className="hover:bg-[#FFFBF0] transition-colors group">
                                    <td className="p-4 pl-6">
                                        <div className="flex items-center gap-4">
                                            <div className="h-12 w-10 min-w-[40px] rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden">
                                                {aluno.fotoUrl ? (<img src={aluno.fotoUrl} alt={aluno.nomeCompleto} className="h-full w-full object-cover" />) : (<span className="font-bold text-gray-400 text-xs">{aluno.nomeCompleto ? aluno.nomeCompleto.substring(0,2).toUpperCase() : '?'}</span>)}
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-800 text-sm">{aluno.nomeCompleto}</div>
                                                <div className="text-[10px] text-gray-400 font-mono mt-0.5 flex gap-2"><span>CPF: {aluno.cpf}</span>{aluno.numeroMatricula && <span className="text-[#b26590] font-bold">MAT: {aluno.numeroMatricula}</span>}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 hidden md:table-cell">
                                        <div className="font-semibold text-gray-700 text-xs">{aluno.cursoPrincipal || aluno.nomeCurso}</div>
                                        <div className="mt-1"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${aluno.periodoCurso==='Manhã'?'text-yellow-600 bg-yellow-100':'text-orange-600 bg-orange-100'}`}>{aluno.periodoCurso || aluno.periodo}</span></div>
                                    </td>
                                    <td className="p-4 text-center"><StatusBadge status={aluno.status}/></td>
                                    <td className="p-4 text-right pr-6"><div className="flex justify-end gap-2"><button onClick={()=>{ setEditingAluno(aluno); setTabModal('geral'); }} className="p-2 text-[#b26590] hover:bg-[#b26590]/10 rounded-lg"><Edit3 size={16}/></button><button onClick={()=>setDeleteModal({ isOpen: true, id: aluno.id, nome: aluno.nomeCompleto })} className="p-2 text-gray-300 hover:text-white hover:bg-red-500 rounded-lg"><Trash2 size={16}/></button></div></td>
                                </tr>
                            ))}
                            {currentData.length === 0 && <tr><td colSpan="4" className="p-12 text-center text-gray-400">Nenhum aluno encontrado.</td></tr>}
                        </tbody>
                    </table>
                </div>
                <div className="p-3 border-t bg-[#FBFBFB] rounded-b-3xl flex justify-between items-center text-xs text-gray-500"><span>Exibindo <strong>{currentData.length}</strong> de {filteredSorted.length}</span><div className="flex gap-2"><button disabled={currentPage===1} onClick={()=>setCurrentPage(p=>p-1)} className="p-1 px-3 border rounded bg-white hover:bg-gray-50 disabled:opacity-50"><ChevronLeft size={14}/></button><button disabled={currentPage>=totalPages} onClick={()=>setCurrentPage(p=>p+1)} className="p-1 px-3 border rounded bg-white hover:bg-gray-50 disabled:opacity-50"><ChevronRight size={14}/></button></div></div>
            </div>
        )}

        {activeTab === 'vagas' && isDiretor && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fadeIn pb-10">
                {metasVagas.map(meta => (<div key={meta.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-lg group relative"><div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100"><button onClick={()=>setEditingCurso(meta)} className="bg-gray-100 hover:bg-[#b26590] hover:text-white p-2 rounded-lg text-gray-400"><Settings size={16}/></button></div><h3 className="font-extrabold text-gray-700 text-sm mb-4 h-10">{meta.id}</h3><div className="space-y-4"><VagaBarra label="Manhã" total={meta.manha} atual={contarInscritos(meta.id, 'Manhã')} color="bg-[#f0a325]"/><VagaBarra label="Tarde" total={meta.tarde} atual={contarInscritos(meta.id, 'Tarde')} color="bg-[#e67a41]"/></div></div>))}
            </div>
        )}

        {activeTab === 'equipe' && isDiretor && (
            <div className="animate-fadeIn"><h2 className="text-xl font-bold text-gray-700 mb-4 flex items-center gap-2"><Users className="text-[#b26590]"/> Membros do Sistema</h2><div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">{equipeList.map(m => (<div key={m.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md relative overflow-hidden"><div className={`absolute top-0 left-0 w-1.5 h-full ${m.cargo==='diretor'?'bg-[#b26590]':'bg-[#e67a41]'}`}></div><div className="flex justify-between items-start mb-3 pl-3"><div className="h-12 w-12 rounded-xl bg-gray-50 text-gray-700 font-bold text-lg flex items-center justify-center border">{m.nome.charAt(0)}</div><button onClick={()=>handleDeleteMembro(m.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={16}/></button></div><div className="pl-3"><h4 className="font-bold text-gray-800">{m.nome}</h4><p className="text-xs text-gray-400 font-mono break-all mb-2">{m.email}</p><span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider ${m.cargo==='diretor'?'text-[#b26590] bg-[#b26590]/10':'text-[#e67a41] bg-[#e67a41]/10'}`}>{m.cargo}</span></div></div>))}<div className="bg-gradient-to-br from-[#b26590] to-[#804867] rounded-2xl p-6 text-white shadow-xl flex flex-col justify-center items-center text-center space-y-3"><h3 className="font-bold text-lg">Novo Membro?</h3><p className="text-white/80 text-xs max-w-[200px]">Cadastre um educador ou diretor.</p><div className="w-full space-y-2 mt-2"><input placeholder="Nome" value={novoMembro.nome} onChange={e=>setNovoMembro({...novoMembro, nome:e.target.value})} className="input-dark"/><input placeholder="Email" value={novoMembro.email} onChange={e=>setNovoMembro({...novoMembro, email:e.target.value})} className="input-dark"/><input placeholder="Senha" value={novoMembro.senha} onChange={e=>setNovoMembro({...novoMembro, senha:e.target.value})} className="input-dark"/><div className="flex gap-2"><button onClick={()=>setNovoMembro({...novoMembro, cargo:'educador'})} className={`btn-role ${novoMembro.cargo==='educador'?'active':''}`}>EDUCADOR</button><button onClick={()=>setNovoMembro({...novoMembro, cargo:'diretor'})} className={`btn-role ${novoMembro.cargo==='diretor'?'active':''}`}>DIRETOR</button></div><button onClick={handleAddMembro} className="w-full py-2 bg-[#e67a41] hover:bg-[#cf6d39] rounded-lg font-bold text-xs uppercase mt-2 shadow-lg">Cadastrar</button></div></div></div></div>
        )}
      </main>

      {editingCurso && (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"><div className="bg-white rounded-2xl p-6 w-full max-w-sm"><h3 className="font-bold text-[#b26590] mb-4">Ajustar Vagas: {editingCurso.id}</h3><form onSubmit={handleSaveCursoMeta} className="space-y-3"><label className="label-form">MANHÃ</label><input type="number" className="input-form" value={editingCurso.manha} onChange={e=>setEditingCurso({...editingCurso, manha: e.target.value})} /><label className="label-form">TARDE</label><input type="number" className="input-form" value={editingCurso.tarde} onChange={e=>setEditingCurso({...editingCurso, tarde: e.target.value})} /><button type="submit" className="btn-primary w-full mt-2">Salvar</button><button type="button" onClick={()=>setEditingCurso(null)} className="w-full py-2 text-gray-400 text-xs font-bold">Cancelar</button></form></div></div>)}
      {deleteModal.isOpen && (<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm p-4"><div className="bg-white p-6 rounded-2xl w-full max-w-sm text-center shadow-2xl"><div className="w-12 h-12 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle/></div><h3 className="font-bold text-lg text-gray-800">Remover Aluno?</h3><p className="text-gray-500 text-sm mb-6 mt-1">Isso apagará <strong>{deleteModal.nome}</strong>.</p><div className="flex gap-2"><button onClick={()=>setDeleteModal({isOpen:false})} className="btn-secondary flex-1">Cancelar</button><button onClick={confirmDelete} className="btn-danger flex-1">Sim, Remover</button></div></div></div>)}
      
      {editingAluno && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-2 lg:p-6">
            <div className="bg-white w-full max-w-5xl h-full lg:h-auto lg:max-h-[90vh] rounded-3xl shadow-2xl flex flex-col lg:flex-row overflow-hidden">
                
                <div className="lg:w-72 bg-[#FAFAFA] border-r border-gray-100 flex flex-col">
                    <div className="p-6 text-center border-b border-gray-100">
                        <div className="w-32 h-40 mx-auto bg-gray-200 rounded-2xl mb-3 overflow-hidden border-4 border-white shadow-md relative group">
                            {editingAluno.fotoUrl ? <img src={editingAluno.fotoUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-400"><User size={40}/></div>}
                        </div>
                        <h2 className="font-bold text-gray-800 leading-tight mb-1">{editingAluno.nomeCompleto}</h2>
                        <p className="text-xs text-gray-400 font-mono mb-4">{editingAluno.cpf}</p>
                        
                        <div className="bg-white p-3 rounded-xl border text-left mb-2"><label className="text-[10px] font-black uppercase text-gray-400">Status</label><select className="w-full bg-transparent font-bold text-sm text-[#b26590] outline-none" value={editingAluno.status || 'PENDENTE'} onChange={(e) => setEditingAluno({...editingAluno, status: e.target.value})}><option value="PENDENTE">🟡 Pendente</option><option value="APROVADO">🟢 Aprovado</option><option value="REJEITADO">🔴 Rejeitado</option></select></div>
                        {editingAluno.status === 'APROVADO' && (<div className="bg-white p-3 rounded-xl border text-left"><label className="text-[10px] font-black uppercase text-gray-400">Matrícula</label><p className="font-mono font-bold text-gray-700">{editingAluno.numeroMatricula || 'Gerar ao Salvar'}</p></div>)}
                    </div>

                    <nav className="flex-1 overflow-y-auto p-4 space-y-1">
                        <ModalTab label="Geral e Pessoal" icon={<User size={16}/>} active={tabModal==='geral'} onClick={()=>setTabModal('geral')} />
                        <ModalTab label="Escola e Curso" icon={<GraduationCap size={16}/>} active={tabModal==='curso'} onClick={()=>setTabModal('curso')} />
                        <ModalTab label="Endereço" icon={<MapPin size={16}/>} active={tabModal==='endereco'} onClick={()=>setTabModal('endereco')} />
                        <ModalTab label="Saúde & Extras" icon={<HeartPulse size={16}/>} active={tabModal==='saude'} onClick={()=>setTabModal('saude')} />
                        <ModalTab label="Contato" icon={<Phone size={16}/>} active={tabModal==='contato'} onClick={()=>setTabModal('contato')} />
                    </nav>

                    <div className="p-4 border-t lg:hidden"><button onClick={()=>setEditingAluno(null)} className="w-full py-2 bg-gray-200 rounded-lg font-bold text-gray-600">Fechar</button></div>
                </div>

                <div className="flex-1 flex flex-col bg-white overflow-hidden">
                    <div className="p-6 border-b flex justify-between items-center bg-white sticky top-0 z-10">
                         <div>
                             <h3 className="font-bold text-xl text-[#b26590]">Editando Ficha</h3>
                             <p className="text-xs text-gray-400">Edite com atenção, todas as alterações são salvas.</p>
                         </div>
                         <div className="flex gap-2">
                             
                            {/* --- BOTÃO DE DOWNLOAD PDF --- */}
                            <PDFDownloadLink document={<FichaMatriculaPDF aluno={editingAluno} />} fileName={`ficha_${editingAluno.nomeCompleto.replace(/\s/g, '_')}.pdf`}>
                              {({ loading }) => (
                                <button className="hidden lg:flex px-4 py-2 text-sm font-bold text-[#b26590] bg-[#b26590]/10 rounded-lg items-center gap-2">
                                  <FileDown size={16}/> {loading ? 'Gerando...' : 'Exportar'}
                                </button>
                              )}
                            </PDFDownloadLink>

                             <button onClick={handleSaveEdit} className="px-6 py-2 bg-[#e67a41] hover:bg-[#d56b35] text-white rounded-lg text-sm font-bold shadow-lg shadow-orange-100 flex items-center gap-2">
                                 {isSaving ? 'Salvando...' : <><Save size={16}/> Salvar</>}
                             </button>
                         </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-50/30">
                        <div className="max-w-3xl mx-auto space-y-6">
                            
                            {tabModal === 'geral' && (<div className="space-y-4 animate-fadeIn"><h4 className="modal-section-title">Dados Pessoais</h4><div className="grid md:grid-cols-2 gap-4"><InputGroup label="Nome Completo" value={editingAluno.nomeCompleto} onChange={v=>setEditingAluno({...editingAluno,nomeCompleto:v})} full/><InputGroup label="CPF" value={editingAluno.cpf} onChange={v=>setEditingAluno({...editingAluno,cpf:v})}/><InputGroup label="RG" value={editingAluno.rg} onChange={v=>setEditingAluno({...editingAluno,rg:v})}/><InputGroup label="Data Nasc." type="date" value={editingAluno.dataNascimento} onChange={v=>setEditingAluno({...editingAluno,dataNascimento:v})}/><div className="grid grid-cols-2 gap-2"><InputGroup label="Idade" value={editingAluno.idade} onChange={v=>setEditingAluno({...editingAluno,idade:v})}/><InputGroup label="Sexo" value={editingAluno.sexo} onChange={v=>setEditingAluno({...editingAluno,sexo:v})}/></div></div></div>)}
                            {tabModal === 'curso' && (<div className="space-y-4 animate-fadeIn"><h4 className="modal-section-title">Curso e Escolaridade</h4><InputGroup label="Curso Principal" value={editingAluno.cursoPrincipal || editingAluno.nomeCurso} onChange={v=>setEditingAluno({...editingAluno,cursoPrincipal:v})}/><InputGroup label="Turno" value={editingAluno.periodoCurso || editingAluno.periodo} onChange={v=>setEditingAluno({...editingAluno,periodoCurso:v})}/><InputGroup label="Escolaridade" value={editingAluno.escolaridadeNivel} onChange={v=>setEditingAluno({...editingAluno,escolaridadeNivel:v})}/></div>)}
                            {tabModal === 'endereco' && (<div className="space-y-4 animate-fadeIn"><h4 className="modal-section-title">Endereço</h4><div className="grid grid-cols-6 gap-4"><div className="col-span-4"><InputGroup label="Rua" value={editingAluno.logradouro} onChange={v=>setEditingAluno({...editingAluno,logradouro:v})}/></div><div className="col-span-2"><InputGroup label="Nº" value={editingAluno.numero} onChange={v=>setEditingAluno({...editingAluno,numero:v})}/></div><div className="col-span-3"><InputGroup label="Bairro" value={editingAluno.bairro} onChange={v=>setEditingAluno({...editingAluno,bairro:v})}/></div><div className="col-span-3"><InputGroup label="CEP" value={editingAluno.cep} onChange={v=>setEditingAluno({...editingAluno,cep:v})}/></div><div className="col-span-6"><InputGroup label="Cidade" value={editingAluno.cidade} onChange={v=>setEditingAluno({...editingAluno,cidade:v})}/></div></div></div>)}
                            {tabModal === 'contato' && (<div className="space-y-4 animate-fadeIn"><h4 className="modal-section-title">Contato e Responsável</h4><InputGroup label="Celular" value={editingAluno.celular} onChange={v=>setEditingAluno({...editingAluno,celular:v})}/><InputGroup label="Nome do Responsável" value={editingAluno.responsavelEducando} onChange={v=>setEditingAluno({...editingAluno,responsavelEducando:v})}/><InputGroup label="CPF Responsável" value={editingAluno.cpfResponsavel} onChange={v=>setEditingAluno({...editingAluno,cpfResponsavel:v})}/></div>)}
                            {tabModal === 'saude' && (<div className="space-y-4 animate-fadeIn"><h4 className="modal-section-title">Saúde e Uniforme</h4><InputGroup label="Prob. Saúde?" value={editingAluno.problemaSaude} onChange={v=>setEditingAluno({...editingAluno,problemaSaude:v})}/><InputGroup label="Alergia?" value={editingAluno.temAlergia} onChange={v=>setEditingAluno({...editingAluno,temAlergia:v})}/><div className="grid grid-cols-4 gap-2 pt-4 border-t"><InputGroup label="Camisa" value={editingAluno.tamanhoCamiseta} onChange={v=>setEditingAluno({...editingAluno,tamanhoCamiseta:v})}/><InputGroup label="Jaleco" value={editingAluno.tamanhoJaleco} onChange={v=>setEditingAluno({...editingAluno,tamanhoJaleco:v})}/><InputGroup label="Calça" value={editingAluno.tamanhoCalca} onChange={v=>setEditingAluno({...editingAluno,tamanhoCalca:v})}/><InputGroup label="Sapato" value={editingAluno.tamanhoCalcado} onChange={v=>setEditingAluno({...editingAluno,tamanhoCalcado:v})}/></div></div>)}

                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}
      
      {/* --- ESTILOS AUXILIARES --- */}
      <style>{`
          .custom-scrollbar::-webkit-scrollbar { width: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: #f1f1f1; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }
          .modal-section-title { font-size: 0.8rem; font-weight: 800; text-transform: uppercase; color: #b26590; margin-bottom: 0.5rem; letter-spacing: 0.05em; display:flex; align-items:center; gap:8px; }
          .modal-section-title::after { content: ""; flex: 1; height: 1px; background: #EEE; }
          .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
          @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          .input-dark { width:100%; font-size: .875rem; padding: .5rem .75rem; border-radius: .5rem; background-color: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.3); color: white; outline: none; }
          .input-dark::placeholder { color: rgba(255,255,255,0.6); }
          .btn-role { flex:1; font-size: .625rem; padding: .5rem 0; border-radius: .375rem; border: 1px solid rgba(255,255,255,0.4); font-weight: 700; color: rgba(255,255,255,0.7); }
          .btn-role.active { background-color: white; color: #b26590; border-color: white; }
          .label-form { font-size: .75rem; font-weight: 700; color: #6b7280; }
          .input-form { width: 100%; padding: .75rem; border: 1px solid #e5e7eb; border-radius: .5rem; }
          .btn-primary { padding: .75rem; background-color: #b26590; color: white; border-radius: .5rem; font-weight: 700; }
          .btn-secondary { padding: .5rem; border: 1px solid #e5e7eb; border-radius: .5rem; font-weight: 700; background-color: white; }
          .btn-danger { padding: .5rem; background-color: #ef4444; color: white; border-radius: .5rem; font-weight: 700; }
          .status-badge { padding: .25rem .5rem; border-radius: .375rem; border: 1px solid; font-size: .625rem; font-weight: 700; text-transform: uppercase; display: inline-flex; align-items: center; gap: .25rem; }
      `}</style>
    </div>
  );
}

// --- SUBCOMPONENTES (CORRIGIDOS E COMPLETOS) ---
function NavBtn({ active, onClick, icon, label }) { 
    return (
        <button onClick={onClick} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition-all text-sm ${active ? 'bg-[#b26590] text-white shadow-lg' : 'text-gray-400 hover:bg-gray-100 hover:text-[#b26590]'}`}>
            {icon} <span className="hidden lg:block">{label}</span>
        </button>
    );
}

function StatsCard({ label, value, color, bg, borderColor }) { 
    return (
        <div className={`p-4 rounded-2xl min-w-[120px] text-center border ${bg} ${borderColor || 'border-transparent'}`}>
            <h4 className={`text-3xl font-black ${color}`}>{value}</h4>
            <p className={`text-[10px] uppercase font-bold tracking-wider ${color} opacity-70`}>{label}</p>
        </div>
    );
}

function SelectFilter({ icon, val, set, opts }) { 
    return (
        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-lg px-2 py-2 gap-2">
            <span className="text-gray-400">{icon}</span>
            <select value={val} onChange={e=>set(e.target.value)} className="bg-transparent text-xs font-bold text-gray-600 outline-none uppercase cursor-pointer">
                {opts.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
        </div>
    );
}

function StatusBadge({ status }) {
    const s = (status || '').toUpperCase();
    if(s === 'APROVADO') return <span className="px-2 py-1 rounded-md bg-green-100 text-green-700 border border-green-200 text-[10px] font-bold uppercase flex items-center gap-1 w-fit mx-auto"><CheckCircle size={10}/> Matriculado</span>
    if(s === 'REJEITADO') return <span className="px-2 py-1 rounded-md bg-red-50 text-red-400 border border-red-100 text-[10px] font-bold uppercase mx-auto w-fit">Recusado</span>
    return <span className="px-2 py-1 rounded-md bg-yellow-50 text-yellow-600 border border-yellow-100 text-[10px] font-bold uppercase mx-auto w-fit">Em Análise</span>
}

function VagaBarra({ label, total, atual, color }) {
    const porc = total > 0 ? Math.min((atual/total)*100, 100) : 0;
    return (
        <div>
            <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-gray-500">{label}</span>
                <span className={atual >= total ? 'text-red-500' : 'text-gray-800'}>{atual} / {total}</span>
            </div>
            <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${porc}%`}}></div>
            </div>
        </div>
    );
}

function InputGroup({ label, value, onChange, type="text", placeholder, full }) { 
    return (
        <div className={`${full ? 'col-span-full' : ''}`}>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{label}</label>
            <input 
                type={type} 
                className="w-full p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm font-semibold text-gray-700 focus:bg-white focus:border-[#b26590]/50 outline-none transition-all" 
                value={value || ''} 
                onChange={e => onChange(e.target.value)} 
                placeholder={placeholder} 
            />
        </div>
    );
}

function ModalTab({ label, icon, active, onClick }) { 
    return (
        <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${active ? 'bg-[#b26590]/10 text-[#b26590] border border-[#b26590]/20' : 'text-gray-500 hover:bg-white'}`}>
            {icon} {label}
        </button>
    );
}