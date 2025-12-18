import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Users, Edit3, Trash2, Settings, LogOut, User, Sun, Filter, RefreshCw, 
  ArrowDownAZ, XCircle, Search, LayoutGrid, Plus, AlertTriangle, X,
  ChevronLeft, ChevronRight, Hash, CheckCircle, Camera, MapPin, GraduationCap, 
  HeartPulse, Phone, Menu, FileDown, Upload, Video, FileClock, UserCheck, UserX, Eye, Clock
} from 'lucide-react';

import Cropper from 'react-easy-crop';
import Webcam from 'react-webcam';
import { db } from '../services/firebaseConnection';
import { collection, query, onSnapshot, doc, deleteDoc, updateDoc, addDoc, setDoc, orderBy, serverTimestamp, limit } from 'firebase/firestore';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { FichaMatriculaPDF } from '../components/FichaMatriculaPDF'; // Verifique se o caminho está correto
import logoCedesp from '../assets/logo.png'; // Verifique se o caminho está correto

// --- CONSTANTES E LISTAS (Importadas da Matrícula) ---
const listaUfs = ["SP", "RJ", "MG", "ES", "PR", "SC", "RS", "MS", "MT", "GO", "DF", "BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA", "TO", "PA", "AP", "RR", "AM", "AC", "RO"];
const tamanhosJalecoList = ["P", "M", "G", "GG", "G1", "G2", "G3", "Tamanho Especial"];
const tamanhosLuva = ["P", "M", "G"];
const tamanhosCalcado = Array.from({length: 14}, (_, i) => String(i + 33)); // 33 ao 46
const qtdOpcoes = Array.from({length: 10}, (_, i) => String(i + 1)).concat(["Mais de 10"]);
const escolaridadeOpcoes = ["Fundam. Incompleto", "Fundam. Completo", "Médio Incompleto", "Médio Completo", "Superior"];
const estadoCivilOpcoes = ["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)", "União Estável", "Outro"];
const racaCorOpcoes = ["Branca", "Preta", "Parda", "Amarela", "Indígena"];

// --- FUNÇÕES AUXILIARES ---

const getChanges = (original, updated) => {
  const changes = {};
  Object.keys(updated).forEach(key => {
    // Ignora campos técnicos e fotos no log
    if (['fotoUrl', 'fotoPerfil', 'dataCriacao', 'id', 'timestamp', 'dataNascimento'].includes(key)) return;

    // Normaliza para comparação (trata null vs undefined vs vazio)
    const valOriginal = original[key] ? String(original[key]).trim().toUpperCase() : "";
    const valNovo = updated[key] ? String(updated[key]).trim().toUpperCase() : "";

    if (valOriginal !== valNovo) {
      changes[key] = {
        de: original[key] || 'Vazio',
        para: updated[key] || 'Vazio'
      };
    }
  });
  return changes;
};

// Função auxiliar para recortar imagem
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous'); 
    image.src = url;
  });

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) { return null; }

  canvas.width = 256; 
  canvas.height = 256;

  ctx.drawImage(
    image,
    pixelCrop.x, pixelCrop.y,
    pixelCrop.width, pixelCrop.height,
    0, 0,
    canvas.width, canvas.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty'));
        return;
      }
      resolve(URL.createObjectURL(blob));
    }, 'image/jpeg');
  });
}

// --- COMPONENTE PRINCIPAL ---

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const { role, userEmail } = location.state || { role: 'educador', userEmail: 'visitante@cedesp.com' };
  const isDiretor = role === 'diretor'; 

  // --- ESTADOS ---
  const [activeTab, setActiveTab] = useState('alunos');
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Estados de Dados
  const [alunos, setAlunos] = useState([]);
  const [logs, setLogs] = useState([]);
  const [equipeList, setEquipeList] = useState([]);
  
  // Metas Iniciais
  const [metasVagas, setMetasVagas] = useState([ 
    { id: 'Auxiliar Administrativo', manha: 30, tarde: 30 }, 
    { id: 'Criação de Páginas Web', manha: 20, tarde: 20 }, 
    { id: 'Operador de Microcomputador', manha: 25, tarde: 25 }, 
    { id: 'Mecânica de Motor Ciclo Otto', manha: 15, tarde: 15 }, 
    { id: 'Mecânica de Suspensão e Freios', manha: 15, tarde: 15 },  
    { id: 'Eletricista Instalador com Automação Residencial', manha: 20, tarde: 20 }, 
    { id: 'Comando Elétricos e CLP', manha: 15, tarde: 15 }, 
    { id: 'Flash - Instalador de Insulfilm e Acessórios', manha: 20, tarde: 20} 
  ]);

  // Estados de Filtro e Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [cursoFilter, setCursoFilter] = useState("TODOS"); 
  const [periodoFilter, setPeriodoFilter] = useState("TODOS");
  const [sortOrder, setSortOrder] = useState("RECENTES");

  // Estados de Modais e Edição
  const [editingAluno, setEditingAluno] = useState(null); 
  const [tabModal, setTabModal] = useState('geral');
  const [editingCurso, setEditingCurso] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null, nome: '' });
  const [isPhotoEditorOpen, setIsPhotoEditorOpen] = useState(false);
  const [viewingLog, setViewingLog] = useState(null);

  // Estados de Formulários
  const [novoMembro, setNovoMembro] = useState({ nome: '', email: '', senha: '', cargo: 'educador' });

  // --- FUNÇÕES DE LOG ---
  const createLog = async (action, targetAluno, changes = null) => {
    if (!targetAluno) return;
    try {
      const logData = {
        autorEmail: userEmail,
        acao: action, 
        alvoId: targetAluno.id,
        alvoNome: targetAluno.nomeCompleto,
        timestamp: serverTimestamp()
      };
      if (changes && Object.keys(changes).length > 0) {
        logData.alteracoes = changes;
      }
      await addDoc(collection(db, "logs"), logData);
    } catch (error) { 
      console.error("Erro ao criar log:", error); 
    }
  };

  // --- EFEITOS (CARREGAMENTO DE DADOS) ---
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 5000);
    let unsubAlunos = () => {}; let unsubCursos = () => {}; let unsubEquipe = () => {}; let unsubLogs = () => {};

    try {
      // Observer de Alunos
      unsubAlunos = onSnapshot(query(collection(db, "alunos")), (snap) => {
        let lista = []; 
        snap.forEach(doc => { 
          const d = doc.data(); 
          // Tratamento para limpar e padronizar o nome do curso ao ler do banco
          const cursoRaw = d.cursoPrincipal || d.nomeCurso || "NÃO INFORMADO";
          
          lista.push({ 
            id: doc.id, 
            ...d, 
            nomeCompleto: d.nomeCompleto || d.nome || "SEM NOME", 
            fotoUrl: d.fotoPerfil || d.fotoUrl || "", 
            // Normaliza rigorosamente para o Frontend não se perder
            cursoPrincipal: String(cursoRaw).trim().toUpperCase(),
            periodoCurso: d.periodoCurso || d.periodo || "NÃO DEFINIDO" 
          }); 
        });
        setAlunos(lista); 
        setLoading(false); 
        clearTimeout(timer);
      });

      // Observer de Cursos (Metas)
      unsubCursos = onSnapshot(query(collection(db, "config_cursos")), (snap) => {
        let listaFirestore = []; 
        snap.forEach(doc => listaFirestore.push({ id: doc.id, ...doc.data() }));
        
        if (listaFirestore.length > 0) { 
            setMetasVagas(prev => prev.map(padrao => listaFirestore.find(c => c.id === padrao.id) || padrao)); 
        } else if (isDiretor) { 
            // Inicializa no firebase se vazio (somente diretor)
             // Nota: Evitando loops de gravação se não for necessário
        }
      });

      if (isDiretor) {
        unsubEquipe = onSnapshot(query(collection(db, "login_acessos")), (snap) => { 
          let l = []; 
          snap.forEach(doc => l.push({ id: doc.id, ...doc.data() })); 
          setEquipeList(l); 
        });
        
        const logsQuery = query(collection(db, "logs"), orderBy("timestamp", "desc"), limit(100));
        unsubLogs = onSnapshot(logsQuery, (snap) => {
          let logsData = []; 
          snap.forEach(doc => logsData.push({ id: doc.id, ...doc.data() }));
          setLogs(logsData);
        });
      }
      return () => { 
        unsubAlunos(); unsubCursos(); unsubEquipe(); unsubLogs(); clearTimeout(timer); 
      };
    } catch (e) { 
      console.error(e); 
      setLoading(false); 
    }
  }, [isDiretor]);


  // --- HANDLERS ---
  const handleSaveCroppedPhoto = async (croppedImageBlobUrl) => { 
    if (!croppedImageBlobUrl) return; 
    const response = await fetch(croppedImageBlobUrl); 
    const blob = await response.blob(); 
    const reader = new FileReader(); 
    reader.readAsDataURL(blob); 
    reader.onloadend = () => { 
      const base64data = reader.result; 
      setEditingAluno(prev => ({ ...prev, fotoUrl: base64data, fotoPerfil: base64data })); 
    }; 
    setIsPhotoEditorOpen(false); 
  };
  
  const confirmDelete = async () => {
    try {
      const alunoParaExcluir = alunos.find(a => a.id === deleteModal.id);
      if(alunoParaExcluir) { await createLog('EXCLUIU_FICHA', alunoParaExcluir); }
      await deleteDoc(doc(db, "alunos", deleteModal.id));
      setDeleteModal({ isOpen: false, id: null, nome: '' });
    } catch (err) { alert("Erro ao excluir: " + err.message); }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    const alunoOriginal = alunos.find(a => a.id === editingAluno.id);

    try {
        const dados = { ...editingAluno };

        // Remove campos legados/fantasmas para limpar banco
        if ('nomeCurso' in dados) delete dados.nomeCurso;
        if ('periodo' in dados) delete dados.periodo;
        if ('nome' in dados) delete dados.nome;

        // Uppercase Geral
        const camposIgnorar = ['id', 'fotoUrl', 'fotoPerfil', 'email', 'dataCriacao', 'timestamp', 'dataNascimento'];
        Object.keys(dados).forEach(key => {
            if (typeof dados[key] === 'string' && dados[key] && !camposIgnorar.includes(key)) {
                dados[key] = dados[key].toUpperCase().trim();
            }
        });
        
        // Gera matricula se aprovado
        if (dados.status === 'APROVADO' && !dados.numeroMatricula) { 
            dados.numeroMatricula = `2026.${Math.floor(1000 + Math.random() * 9000)}`; 
        }
        
        // Logs
        if(alunoOriginal) {
            const statusOriginal = (alunoOriginal.status || 'PENDENTE').toUpperCase();
            const statusNovo = (dados.status || 'PENDENTE').toUpperCase();

            if (statusOriginal !== statusNovo) {
                if(statusNovo === 'APROVADO') await createLog('APROVOU_ALUNO', dados);
                else if (statusNovo === 'REJEITADO') await createLog('REJEITOU_ALUNO', dados);
                else await createLog('ALTEROU_STATUS', dados, { de: statusOriginal, para: statusNovo });
            } 
            const changes = getChanges(alunoOriginal, dados);
            if (Object.keys(changes).length > 0) {
                await createLog('EDITOU_FICHA', dados, changes);
            }
        }

        await updateDoc(doc(db, "alunos", editingAluno.id), dados);
        alert("Ficha atualizada com sucesso!"); 
        setEditingAluno(null);

    } catch (err) { 
        console.error("Erro Save:", err);
        alert("Erro ao salvar: " + err.message); 
    } finally { 
        setIsSaving(false); 
    }
  };

  const handleSaveCursoMeta = async (e) => { 
      e.preventDefault(); 
      setIsSaving(true); 
      try { 
          await setDoc(doc(db, "config_cursos", editingCurso.id), { manha: Number(editingCurso.manha), tarde: Number(editingCurso.tarde) }); 
          setEditingCurso(null); 
      } catch (err) { alert(err.message); } finally { setIsSaving(false); } 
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
  
  const handleDeleteMembro = async (id) => { 
      if(window.confirm("Remover acesso?")) await deleteDoc(doc(db, "login_acessos", id)); 
  };

  // --- FILTROS E BUSCA ---
  const contarInscritos = useCallback((nomeCurso, periodoCurso) => {
    return alunos.filter(aluno => {
      const cursoAluno = String(aluno.cursoPrincipal || '').trim().toUpperCase();
      const periodoAluno = String(aluno.periodoCurso || '').trim().toUpperCase();
      const statusAluno = String(aluno.status || '').toUpperCase();
      // Ajuste frouxo para nome de curso as vezes vindo incompleto do banco
      const nomeMatch = cursoAluno.includes(nomeCurso.trim().toUpperCase()) || nomeCurso.trim().toUpperCase().includes(cursoAluno);
      const periodoMatch = periodoAluno === periodoCurso.trim().toUpperCase();
      const statusMatch = statusAluno === 'APROVADO'; 
      return nomeMatch && periodoMatch && statusMatch;
    }).length;
  }, [alunos]);

  const filteredSorted = alunos.filter(a => { 
    const s = searchTerm.toLowerCase(); 
    const search = (a.nomeCompleto || '').toLowerCase().includes(s) || 
                   (a.cpf || '').includes(s) || 
                   (a.numeroMatricula || '').includes(s);
    const studentStatus = (a.status || 'PENDENTE').toUpperCase(); 
    const statusMatches = statusFilter === 'TODOS' || studentStatus === statusFilter; 
    const periodoMatches = periodoFilter === 'TODOS' ? true : String(a.periodoCurso || '').trim().toUpperCase() === periodoFilter.toUpperCase(); 
    const cursoAluno = String(a.cursoPrincipal || '').trim().toUpperCase();
    const cursoFiltroLimpo = cursoFilter.trim().toUpperCase();
    const cursoMatches = cursoFilter === 'TODOS' ? true : (cursoAluno === cursoFiltroLimpo);
    return search && statusMatches && periodoMatches && cursoMatches; 
  }).sort((a, b) => { 
    if (sortOrder === 'AZ') return (a.nomeCompleto||'').localeCompare(b.nomeCompleto||''); 
    if (sortOrder === 'RECENTES') { 
      const timeA = a.dataCriacao?.seconds || 0; 
      const timeB = b.dataCriacao?.seconds || 0; 
      return timeB - timeA; 
    } 
    return 0; 
  });
  
  const currentData = filteredSorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredSorted.length / itemsPerPage);
  
  const stats = { 
    total: alunos.length, 
    pendentes: alunos.filter(a => (a.status||'PENDENTE').toUpperCase() === 'PENDENTE').length, 
    aprovados: alunos.filter(a => (a.status||'').toUpperCase() === 'APROVADO').length,
    espera: alunos.filter(a => (a.status||'').toUpperCase() === 'LISTA_DE_ESPERA').length 
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-[#b26590] animate-pulse">Carregando Sistema CEDESP...</div>;

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex font-sans text-gray-800">
      {/* Menu Mobile */}
      {showMobileMenu && <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden" onClick={() => setShowMobileMenu(false)}></div>}
      <div className="fixed top-4 left-4 z-50 lg:hidden">
        <button onClick={() => setShowMobileMenu(true)} className="p-3 bg-white text-[#b26590] rounded-xl shadow-lg border active:scale-95 transition-transform"><Menu size={20}/></button>
      </div>

      <aside className={`fixed lg:sticky top-0 h-screen w-72 bg-white border-r border-[#EFEFEF] shadow-xl z-50 transition-transform duration-300 ${showMobileMenu ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 text-center border-b border-[#EFEFEF] relative">
          <button onClick={() => setShowMobileMenu(false)} className="absolute top-4 right-4 lg:hidden text-gray-400 hover:text-[#b26590]"><X size={20}/></button>
          <img src={logoCedesp} className="h-16 mx-auto mb-4 object-contain" alt="Logo" />
          <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#b26590]/10 text-[#b26590] border border-[#b26590]/20`}>{isDiretor ? 'Painel Diretoria' : 'Painel Educador'}</span>
        </div>
        <nav className="flex-1 px-4 mt-8 space-y-3">
          <NavBtn active={activeTab==='alunos'} onClick={()=>{setActiveTab('alunos');setShowMobileMenu(false)}} icon={<Users size={18}/>} label="Matrículas" />
          {isDiretor && <>
              <NavBtn active={activeTab==='vagas'} onClick={()=>{setActiveTab('vagas');setShowMobileMenu(false)}} icon={<LayoutGrid size={18}/>} label="Cursos & Vagas" />
              <NavBtn active={activeTab==='equipe'} onClick={()=>{setActiveTab('equipe');setShowMobileMenu(false)}} icon={<User size={18}/>} label="Acessos & Equipe" />
              <NavBtn active={activeTab==='logs'} onClick={()=>{setActiveTab('logs');setShowMobileMenu(false)}} icon={<FileClock size={18}/>} label="Logs do Sistema" />
          </>}
        </nav>
        <div className="p-5 border-t border-[#EFEFEF] bg-[#FCFCFC]"><p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Logado como</p><p className="text-xs font-bold truncate mb-3" title={userEmail}>{userEmail}</p><button onClick={() => navigate('/')} className="flex items-center justify-center gap-2 text-[#e67a41] hover:bg-[#e67a41] hover:text-white w-full py-2.5 text-xs font-bold border border-[#e67a41]/20 rounded-xl transition-all"><LogOut size={16}/> Sair</button></div>
      </aside>

      <main className="flex-1 p-4 lg:p-10 overflow-y-auto max-h-screen lg:pt-10 pt-20">
        <header className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-8 gap-4">
            <div><h1 className="text-2xl lg:text-3xl font-extrabold text-gray-800 tracking-tight mb-1">{activeTab === 'alunos'?'Gestão de Alunos':activeTab==='vagas'?'Vagas por Turma': activeTab==='equipe'?'Controle de Acessos':'Logs de Atividade'}</h1><p className="text-gray-400 text-sm font-medium">Controle Interno - Matrícula 2026</p></div>
            {activeTab === 'alunos' && (
                <div className="flex gap-4 w-full xl:w-auto overflow-x-auto pb-2 custom-scrollbar">
                    <StatsCard label="Total Inscritos" value={stats.total} color="text-gray-700" bg="bg-white" />
                    <StatsCard label="Pendentes" value={stats.pendentes} color="text-[#e67a41]" bg="bg-[#e67a41]/5" borderColor="border-[#e67a41]/20" />
                    <StatsCard label="Espera" value={stats.espera} color="text-blue-500" bg="bg-blue-50" borderColor="border-blue-100" />
                    <StatsCard label="Aprovados" value={stats.aprovados} color="text-[#b26590]" bg="bg-[#b26590]/5" borderColor="border-[#b26590]/20" />
                </div>
            )}
        </header>

        {activeTab === 'alunos' && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col h-[75vh]">
              <div className="p-4 border-b border-gray-50 flex flex-col lg:flex-row gap-4 justify-between items-center">
                  <div className="relative w-full lg:max-w-md group"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18}/><input className="pl-12 pr-4 py-2.5 w-full bg-[#FAFAFA] border border-transparent focus:bg-white focus:border-[#b26590]/30 rounded-xl outline-none text-sm" placeholder="Nome, CPF ou N° Matrícula..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} /></div>
                  <div className="flex flex-wrap md:flex-nowrap gap-2 w-full lg:w-auto justify-end">
                      <SelectFilter icon={<GraduationCap size={14}/>} val={cursoFilter} set={setCursoFilter} opts={["TODOS", ...metasVagas.map(c=>c.id.toUpperCase())]} width="w-32 lg:w-48" />
                      <SelectFilter icon={<Filter size={14}/>} val={statusFilter} set={setStatusFilter} opts={["TODOS","PENDENTE","APROVADO","LISTA_DE_ESPERA","REJEITADO"]} />
                      <SelectFilter icon={<Sun size={14}/>} val={periodoFilter} set={setPeriodoFilter} opts={["TODOS","MANHÃ","TARDE"]} />
                      <button onClick={()=>setSortOrder(s=>s==='RECENTES'?'AZ':'RECENTES')} className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-500 rounded-lg border border-gray-200" title="Ordernar"><ArrowDownAZ size={16}/></button>
                      <button onClick={()=>window.location.reload()} className="p-2.5 bg-[#e67a41]/10 text-[#e67a41] hover:bg-[#e67a41]/20 rounded-lg" title="Atualizar"><RefreshCw size={16}/></button>
                  </div>
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar bg-[#FCFCFC]">
                  <table className="w-full text-left text-sm relative border-collapse min-w-[900px]">
                      <thead className="bg-[#fcfcfc] text-gray-400 uppercase text-[10px] font-bold tracking-widest sticky top-0 z-10 border-b shadow-sm"><tr><th className="p-5 pl-8">Identificação</th><th className="p-5">Curso & Período</th><th className="p-5 text-center">Status</th><th className="p-5 text-right pr-8">Controles</th></tr></thead>
                      <tbody className="divide-y divide-gray-50 bg-white">
                          {currentData.map((aluno) => (<tr key={aluno.id} className="hover:bg-[#FFFBF0] transition-colors group">
                                <td className="p-5 pl-8"><div className="flex items-center gap-4">{aluno.fotoUrl ? <img src={aluno.fotoUrl} alt={aluno.nomeCompleto} className="w-10 h-10 rounded-full object-cover border border-gray-200 group-hover:scale-105 transition-transform"/> : <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-400">{aluno.nomeCompleto?.[0]}</div>}<div><div className="font-bold text-gray-800 text-sm line-clamp-1">{aluno.nomeCompleto}</div><div className="text-[10px] text-gray-400 font-mono mt-0.5 flex items-center gap-2"><span>{aluno.cpf}</span>{aluno.numeroMatricula && <span className="bg-[#b26590]/10 text-[#b26590] px-1 rounded font-bold">{aluno.numeroMatricula}</span>}</div></div></div></td>
                                <td className="p-5"><div className="font-semibold text-gray-600 text-xs mb-1 line-clamp-1">{aluno.cursoPrincipal}</div><span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${(aluno.periodoCurso||"").toLowerCase()==='manhã'?'text-[#f0a325] bg-[#f0a325]/10':'text-[#e67a41] bg-[#e67a41]/10'}`}>{aluno.periodoCurso}</span></td>
                                <td className="p-5 text-center"><StatusBadge status={aluno.status}/></td>
                                <td className="p-5 text-right pr-8"><div className="flex justify-end gap-1 items-center opacity-70 group-hover:opacity-100 transition-opacity"><button onClick={()=>{setEditingAluno(aluno); setTabModal('geral')}} className="p-2 text-[#b26590] hover:bg-[#b26590]/10 rounded-xl flex items-center gap-1 font-bold text-[10px]" title="Abrir Ficha"><Edit3 size={16}/> <span className="hidden xl:inline">ABRIR</span></button><button onClick={()=>setDeleteModal({ isOpen: true, id: aluno.id, nome: aluno.nomeCompleto })} className="p-2 text-gray-300 hover:text-red-500 rounded-xl" title="Excluir"><Trash2 size={16}/></button></div></td>
                              </tr>))}
                          {currentData.length === 0 && <tr><td colSpan={4} className="text-center p-10 text-gray-400">Nenhum aluno encontrado.</td></tr>}
                      </tbody>
                  </table>
              </div>
              <div className="p-4 border-t flex justify-between items-center text-xs text-gray-500"><span className="hidden md:inline font-bold">Mostrando {currentData.length} de {filteredSorted.length} fichas</span><div className="flex gap-2"><button disabled={currentPage===1} onClick={()=>setCurrentPage(p=>p-1)} className="btn-page"><ChevronLeft size={14}/></button><button disabled={currentPage>=totalPages} onClick={()=>setCurrentPage(p=>p+1)} className="btn-page"><ChevronRight size={14}/></button></div></div>
          </div>
        )}
        
        {/* Renderiza TAB VAGAS, TAB EQUIPE e TAB LOGS (igual código original)... mantive igual. */}
        {activeTab === 'vagas' && isDiretor && (<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fadeIn pb-10">{metasVagas.map(meta => (<div key={meta.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:border-[#b26590] transition-colors relative group"><div className="flex justify-between items-start mb-6"><h3 className="font-extrabold text-gray-700 text-sm border-l-4 border-[#b26590] pl-4 h-10 line-clamp-2 leading-relaxed flex items-center">{meta.id}</h3><button onClick={()=>setEditingCurso(meta)} className="bg-gray-50 hover:bg-[#b26590] hover:text-white p-2 rounded-xl text-gray-400 transition-colors"><Settings size={16}/></button></div><div className="grid grid-cols-2 gap-4"><VagaBarra label="Manhã" total={meta.manha} atual={contarInscritos(meta.id, 'Manhã')} color="bg-[#f0a325]"/><VagaBarra label="Tarde" total={meta.tarde} atual={contarInscritos(meta.id, 'Tarde')} color="bg-[#e67a41]"/></div></div>))}</div>)}
        {activeTab === 'equipe' && isDiretor && (<div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn"><div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 p-8"><h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 text-lg"><User size={20} className="text-[#b26590]"/> Membros do Sistema</h3><div className="grid gap-3">{equipeList.map(m=>(<div key={m.id} className="flex justify-between items-center p-4 bg-white border border-gray-100 rounded-2xl hover:shadow-md transition-all group"><div className="flex gap-4 items-center"><div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-md ${m.cargo==='diretor'?'bg-[#b26590]':'bg-[#e67a41]'}`}>{m.cargo?.[0].toUpperCase()}</div><div><p className="font-bold text-sm text-gray-800">{m.nome}</p><p className="text-xs text-gray-400">{m.email}</p></div></div><button onClick={()=>handleDeleteMembro(m.id)} className="p-3 text-gray-300 hover:text-red-500 rounded-xl bg-gray-50 hover:bg-red-50"><Trash2 size={16}/></button></div>))}</div></div><div className="bg-[#b26590] p-8 rounded-[32px] text-white h-fit shadow-xl"><h3 className="font-bold text-xl mb-4 flex items-center gap-2"><Plus className="bg-white/20 rounded-full p-1"/> Novo Acesso</h3><p className="text-white/60 text-xs mb-6">Cadastre um novo educador ou diretor.</p><form onSubmit={handleAddMembro} className="space-y-4"><input className="input-dark" placeholder="Nome completo" value={novoMembro.nome} onChange={e=>setNovoMembro({...novoMembro, nome:e.target.value})} /><input className="input-dark" placeholder="Email de acesso" value={novoMembro.email} onChange={e=>setNovoMembro({...novoMembro, email:e.target.value})} /><input className="input-dark" type="password" placeholder="Senha provisória" value={novoMembro.senha} onChange={e=>setNovoMembro({...novoMembro, senha:e.target.value})} /><div className="flex gap-2"><button type="button" onClick={()=>setNovoMembro({...novoMembro,cargo:'educador'})} className={`btn-role ${novoMembro.cargo==='educador'?'active':''}`}>EDUCADOR</button><button type="button" onClick={()=>setNovoMembro({...novoMembro,cargo:'diretor'})} className={`btn-role ${novoMembro.cargo==='diretor'?'active':''}`}>DIRETOR</button></div><button type="submit" className="w-full py-3 bg-[#e67a41] hover:bg-[#d4662d] rounded-xl font-bold mt-4 shadow-lg text-xs uppercase tracking-widest transition-colors">CADASTRAR</button></form></div></div>)}
        {activeTab === 'logs' && isDiretor && (<div className="bg-white rounded-3xl shadow-sm border border-gray-100 animate-fadeIn"><div className="p-4 border-b"><h3 className="font-bold text-gray-700">Atividades Recentes</h3></div><div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto custom-scrollbar">{logs.length > 0 ? logs.map(log => (<LogItem key={log.id} log={log} onViewDetails={() => setViewingLog(log)} />)) : (<p className="text-center text-gray-400 p-8">Nenhuma atividade registrada.</p>)}</div></div>)}
      </main>

      {/* --- MODAIS DE EDICAO e FOTO (Igual) --- */}
      {editingCurso && (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white rounded-3xl p-8 w-full max-w-sm relative shadow-2xl"><button onClick={()=>setEditingCurso(null)} className="absolute top-4 right-4 text-gray-300 hover:text-gray-500"><XCircle size={24}/></button><h3 className="text-center font-bold text-lg mb-6 text-[#b26590]">{editingCurso.id}</h3><form onSubmit={handleSaveCursoMeta} className="space-y-4"><InputMeta label="Manhã" color="#f0a325" value={editingCurso.manha} onChange={e=>setEditingCurso({...editingCurso, manha: e.target.value})} /><InputMeta label="Tarde" color="#e67a41" value={editingCurso.tarde} onChange={e=>setEditingCurso({...editingCurso, tarde: e.target.value})} /><button type="submit" disabled={isSaving} className="w-full py-3 bg-[#b26590] text-white rounded-xl font-bold shadow-lg hover:brightness-110 transition-all">{isSaving? 'Salvando...' : 'Confirmar Alterações'}</button></form></div></div>)}
      {deleteModal.isOpen && (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white p-6 rounded-2xl w-full max-w-sm text-center shadow-2xl border-t-4 border-red-500"><div className="w-14 h-14 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner"><AlertTriangle size={32} /></div><h3 className="font-bold text-lg text-gray-800">Excluir Matrícula?</h3><p className="text-gray-500 text-sm mb-6 mt-1">Você está prestes a apagar <strong>{deleteModal.nome}</strong>. Esta ação não pode ser desfeita.</p><div className="flex gap-2"><button onClick={()=>setDeleteModal({isOpen:false})} className="btn-secondary flex-1 py-3">Cancelar</button><button onClick={confirmDelete} className="btn-danger flex-1 py-3 bg-red-500 hover:bg-red-600">Sim, Excluir</button></div></div></div>)}
      {isPhotoEditorOpen && <PhotoEditorModal onSave={handleSaveCroppedPhoto} onCancel={() => setIsPhotoEditorOpen(false)} />}
      {viewingLog && <LogDetailsModal log={viewingLog} onClose={() => setViewingLog(null)} />}
      
      {/* 
         #####################################################
         ####   AQUI COMEÇA A PARTE QUE VOCÊ PEDIU  #######
         #####################################################
      */}
      {editingAluno && (<div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-[60] flex items-center justify-center lg:p-6 overflow-hidden">
        <div className="bg-white w-full h-full lg:h-[90vh] lg:rounded-3xl shadow-2xl flex flex-col lg:flex-row overflow-hidden animate-fadeIn relative">
          <button onClick={()=>setEditingAluno(null)} className="absolute top-4 right-4 z-50 bg-white/20 p-2 rounded-full text-white lg:hidden"><X size={20}/></button>
          
          <div className="w-full lg:w-72 bg-[#FAFAFA] border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col lg:h-full">
            <div className="p-4 lg:p-6 bg-white lg:bg-transparent shadow-sm lg:shadow-none flex lg:flex-col items-center gap-4 lg:gap-0 lg:text-center z-20">
              <div className="relative group w-24 h-24 lg:w-28 lg:h-28 mx-auto mb-2 cursor-pointer" onClick={() => setIsPhotoEditorOpen(true)}>
                {editingAluno.fotoUrl ? <img src={editingAluno.fotoUrl} alt={editingAluno.nomeCompleto} className="w-full h-full rounded-full object-cover border-4 border-white shadow-md bg-gray-200"/> : <div className="w-full h-full bg-gray-200 rounded-full flex items-center justify-center text-gray-400 border-4 border-white shadow-md"><User size={40}/></div>}
                <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer backdrop-blur-sm"><Camera size={24}/></div>
              </div>
              <div className="flex-1 lg:w-full"><h3 className="font-bold text-gray-800 text-sm lg:text-base line-clamp-1">{editingAluno.nomeCompleto}</h3><p className="text-[10px] text-gray-400 font-mono flex items-center gap-1 lg:justify-center">{editingAluno.cpf}</p></div>
            </div>
            <div className="flex-1 lg:overflow-y-auto custom-scrollbar"><nav className="flex lg:flex-col p-2 lg:p-4 gap-2 overflow-x-auto lg:overflow-visible no-scrollbar"><ModalTab label="Geral" icon={<User size={16}/>} active={tabModal==='geral'} onClick={()=>setTabModal('geral')} /><ModalTab label="Escolar" icon={<GraduationCap size={16}/>} active={tabModal==='curso'} onClick={()=>setTabModal('curso')} /><ModalTab label="Local" icon={<MapPin size={16}/>} active={tabModal==='endereco'} onClick={()=>setTabModal('endereco')} /><ModalTab label="Família" icon={<Users size={16}/>} active={tabModal==='familia'} onClick={()=>setTabModal('familia')} /><ModalTab label="Saúde" icon={<HeartPulse size={16}/>} active={tabModal==='saude'} onClick={()=>setTabModal('saude')} /><ModalTab label="Contato" icon={<Phone size={16}/>} active={tabModal==='contato'} onClick={()=>setTabModal('contato')} /></nav></div>
            <div className="p-4 border-t hidden lg:block"><button onClick={()=>setEditingAluno(null)} className="w-full py-3 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-gray-500 text-xs uppercase tracking-wide">Fechar</button></div>
          </div>
          <div className="flex-1 flex flex-col bg-white overflow-hidden relative">
            <div className="px-4 py-3 lg:px-8 lg:py-5 border-b border-gray-100 flex justify-between items-center bg-white z-10 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
              <div className="bg-[#FFFBF0] px-3 py-1.5 rounded-xl border border-[#F5E6CA] flex items-center gap-2">
                <span className="text-[10px] font-black text-[#d97706] uppercase hidden sm:inline">STATUS:</span>
                <select className="bg-transparent font-bold text-xs text-yellow-900 outline-none cursor-pointer uppercase" value={(editingAluno.status||'PENDENTE').toUpperCase()} onChange={e => setEditingAluno({...editingAluno, status: e.target.value})}><option value="PENDENTE">EM ANÁLISE</option><option value="APROVADO">MATRICULADO</option><option value="LISTA_DE_ESPERA">LISTA DE ESPERA</option><option value="REJEITADO">REJEITADO</option></select>
              </div>
              <div className="flex gap-2"><PDFDownloadLink document={<FichaMatriculaPDF aluno={editingAluno} />} fileName={`ficha_${editingAluno.nomeCompleto?.replace(/\s+/g, '_') || 'aluno'}.pdf`} className="no-underline">{({ loading }) => (<button type="button" disabled={loading} className="px-4 py-2 text-xs font-bold text-white bg-[#b26590] rounded-xl flex items-center gap-2 hover:bg-[#964f76] transition-all shadow-md shadow-[#b26590]/20">{loading ? '...' : <><FileDown size={16}/> <span className="hidden sm:inline">BAIXAR PDF</span></>}</button>)}</PDFDownloadLink><button onClick={()=>setEditingAluno(null)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400 hidden lg:block"><X size={20}/></button></div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar bg-slate-50/50">
              <form onSubmit={handleSaveEdit} className="space-y-6 max-w-3xl mx-auto pb-24 lg:pb-10">
                
                {/* --- ABA GERAL: Substituido Inputs por Selects (UF, Sexo, Raca, etc) --- */}
                {tabModal === 'geral' && (<div className="space-y-5 animate-fadeIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><User className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Dados Pessoais</h4></div>
                  <InputGroup label="Nome Completo" value={editingAluno.nomeCompleto} onChange={v=>setEditingAluno({...editingAluno,nomeCompleto:v})}/>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="CPF" value={editingAluno.cpf} onChange={v=>setEditingAluno({...editingAluno,cpf:v})}/><InputGroup label="RG" value={editingAluno.rg} onChange={v=>setEditingAluno({...editingAluno,rg:v})}/></div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <InputGroup label="Data Nasc" type="date" value={editingAluno.dataNascimento} onChange={v=>setEditingAluno({...editingAluno,dataNascimento:v})}/>
                      <SelectGroup label="UF RG" value={editingAluno.ufRg} onChange={v=>setEditingAluno({...editingAluno,ufRg:v})} options={listaUfs} />
                      <InputGroup label="Org Emissor" value={editingAluno.orgaoExpeditor} onChange={v=>setEditingAluno({...editingAluno,orgaoExpeditor:v})}/>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                      <InputGroup label="Naturalidade" value={editingAluno.naturalidade} onChange={v=>setEditingAluno({...editingAluno,naturalidade:v})}/>
                      <SelectGroup label="Estado Nasc." value={editingAluno.estadoNascimento} onChange={v=>setEditingAluno({...editingAluno,estadoNascimento:v})} options={listaUfs} />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                      <SelectGroup label="Sexo" value={editingAluno.sexo} onChange={v=>setEditingAluno({...editingAluno,sexo:v})} options={["Masculino","Feminino","Outro"]} />
                      <SelectGroup label="Raça/Cor" value={editingAluno.racaCor} onChange={v=>setEditingAluno({...editingAluno,racaCor:v})} options={racaCorOpcoes} />
                      <SelectGroup label="Estado Civil" value={editingAluno.estadoCivil} onChange={v=>setEditingAluno({...editingAluno,estadoCivil:v})} options={estadoCivilOpcoes} />
                  </div>
                  <div className="grid grid-cols-2 gap-3 bg-gray-100 p-4 rounded-xl">
                      <InputGroup label="NIS" value={editingAluno.nis} onChange={v=>setEditingAluno({...editingAluno,nis:v})}/>
                      <SelectGroup label="Nacionalidade" value={editingAluno.nacionalidade} onChange={v=>setEditingAluno({...editingAluno,nacionalidade:v})} options={["Brasileira","Estrangeira"]} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                      <SelectGroup label="Possui Filhos?" value={editingAluno.temFilhos} onChange={v=>setEditingAluno({...editingAluno,temFilhos:v})} options={["Sim", "Não"]} />
                      <SelectGroup label="Quantos Filhos?" value={editingAluno.quantosFilhos} onChange={v=>setEditingAluno({...editingAluno,quantosFilhos:v})} options={qtdOpcoes} />
                  </div>
                </div>)}
                
                {/* --- ABA CURSO: Substituido Escolaridade por Select --- */}
                {tabModal === 'curso' && (<div className="space-y-5 animate-fadeIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><GraduationCap className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Escolaridade e Curso</h4></div>
                  
                  <div className="bg-[#b26590]/5 p-4 rounded-xl border border-[#b26590]/10 mb-4">
                    <SelectGroup label="Opção 1 de Curso (Principal)" value={(editingAluno.cursoPrincipal || '').trim().toUpperCase()} onChange={v => setEditingAluno({...editingAluno, cursoPrincipal: v})} options={metasVagas.map(meta => meta.id.toUpperCase())} placeholder="Selecione..." />
                  </div>
                  <SelectGroup label="Opção 2 (Reserva)" value={(editingAluno.cursoSecundario || '').trim().toUpperCase()} onChange={v => setEditingAluno({...editingAluno, cursoSecundario: v})} options={metasVagas.map(meta => meta.id.toUpperCase())} placeholder="Selecione..." />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SelectGroup label="Turno Preferencial" value={(editingAluno.periodoCurso || '').trim().toUpperCase()} onChange={v => setEditingAluno({...editingAluno, periodoCurso: v})} options={["MANHÃ", "TARDE"]} />
                    <SelectGroup label="Escolaridade" value={editingAluno.escolaridadeNivel} onChange={v => setEditingAluno({...editingAluno, escolaridadeNivel: v})} options={escolaridadeOpcoes} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <InputGroup label="Escola Anterior / Atual" value={editingAluno.nomeEscola} onChange={v => setEditingAluno({...editingAluno, nomeEscola: v})}/>
                      <SelectGroup label="Tipo de Escola" value={editingAluno.tipoEscola} onChange={v => setEditingAluno({...editingAluno, tipoEscola: v})} options={["Sim (Pública)", "Sim (Particular)", "Não"]} />
                  </div>
                </div>)}

                {/* --- ABA LOCAL: Adicionado Select de UF Endereco --- */}
                {tabModal === 'endereco' && (<div className="space-y-5 animate-fadeIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><MapPin className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Localização</h4></div>
                  <InputGroup label="Logradouro" value={editingAluno.logradouro} onChange={v=>setEditingAluno({...editingAluno,logradouro:v})}/>
                  <div className="grid grid-cols-[1fr_2fr] gap-3"><InputGroup label="Número" value={editingAluno.numero} onChange={v=>setEditingAluno({...editingAluno,numero:v})}/><InputGroup label="Bairro" value={editingAluno.bairro} onChange={v=>setEditingAluno({...editingAluno,bairro:v})}/></div>
                  <div className="grid grid-cols-2 gap-3"><InputGroup label="CEP" value={editingAluno.cep} onChange={v=>setEditingAluno({...editingAluno,cep:v})}/><InputGroup label="Cidade" value={editingAluno.cidade} onChange={v=>setEditingAluno({...editingAluno,cidade:v})}/></div>
                  <div className="grid grid-cols-2 gap-3">
                      <InputGroup label="Complemento" value={editingAluno.complemento} onChange={v=>setEditingAluno({...editingAluno,complemento:v})}/>
                      <SelectGroup label="UF Endereço" value={editingAluno.ufEndereco} onChange={v=>setEditingAluno({...editingAluno,ufEndereco:v})} options={listaUfs} />
                  </div>
                  <InputGroup label="Ponto de Referência" value={editingAluno.pontoReferencia} onChange={v=>setEditingAluno({...editingAluno,pontoReferencia:v})}/>
                </div>)}
                
                {tabModal === 'familia' && (<div className="space-y-5 animate-fadeIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><Users className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Socioeconômico</h4></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3"><InputGroup label="Nome da Mãe" value={editingAluno.nomeMae} onChange={v=>setEditingAluno({...editingAluno,nomeMae:v})}/><InputGroup label="Nome do Pai" value={editingAluno.nomePai} onChange={v=>setEditingAluno({...editingAluno,nomePai:v})}/></div>
                  <div className="my-4 border-t border-dashed pt-4"><InputGroup label="Responsável (Se menor)" value={editingAluno.responsavelEducando} onChange={v=>setEditingAluno({...editingAluno,responsavelEducando:v})}/>
                    <div className="grid grid-cols-2 gap-3 mt-3"><InputGroup label="Parentesco" value={editingAluno.grauParentesco} onChange={v=>setEditingAluno({...editingAluno,grauParentesco:v})}/><InputGroup label="CPF Responsável" value={editingAluno.cpfResponsavel} onChange={v=>setEditingAluno({...editingAluno,cpfResponsavel:v})}/></div>
                  </div>
                  <InputGroup label="Profissão Resp. Financeiro" value={editingAluno.ocupacaoResponsavel} onChange={v=>setEditingAluno({...editingAluno,ocupacaoResponsavel:v})}/>
                  <div className="bg-[#e67a41]/5 p-4 rounded-xl border border-[#e67a41]/20 grid grid-cols-2 gap-3"><InputGroup label="Renda Familiar R$" value={editingAluno.rendaFamiliarTotal} onChange={v=>setEditingAluno({...editingAluno,rendaFamiliarTotal:v})}/><InputGroup label="Benefício? Qual?" value={editingAluno.nomeBeneficio} onChange={v=>setEditingAluno({...editingAluno,nomeBeneficio:v})}/></div>
                </div>)}
                
                {/* --- ABA SAUDE: Substituido inputs por selects (tamanhos e Sim/Nao) --- */}
                {tabModal === 'saude' && (<div className="space-y-5 animate-fadeIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><HeartPulse className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Saúde e Uniforme</h4></div>
                  <div className="grid grid-cols-2 gap-3">
                      <SelectGroup label="Deficiência?" value={editingAluno.deficiencia} onChange={v=>setEditingAluno({...editingAluno,deficiencia:v})} options={["Não", "Sim"]} />
                      <InputGroup label="Qual Deficiência?" value={editingAluno.qualDeficiencia} onChange={v=>setEditingAluno({...editingAluno,qualDeficiencia:v})}/>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      <SelectGroup label="Alergia?" value={editingAluno.temAlergia} onChange={v=>setEditingAluno({...editingAluno,temAlergia:v})} options={["Não", "Sim"]} />
                      <InputGroup label="Alergia a quê?" value={editingAluno.alergia} onChange={v=>setEditingAluno({...editingAluno,alergia:v})}/>
                  </div>
                  <InputGroup label="Problema Crônico de Saúde?" value={editingAluno.problemaSaude} onChange={v=>setEditingAluno({...editingAluno,problemaSaude:v})}/>
                  <InputGroup label="Tratamento / Remédio?" value={editingAluno.tratamentoMedico} onChange={v=>setEditingAluno({...editingAluno,tratamentoMedico:v})}/>
                  <div className="grid grid-cols-2 gap-3 mt-2">
                      <SelectGroup label="Vacinas em Dia?" value={editingAluno.vacinacaoEmDia} onChange={v=>setEditingAluno({...editingAluno,vacinacaoEmDia:v})} options={["Sim", "Não", "Não sei"]} />
                      <InputGroup label="UBS de Referência" value={editingAluno.ubsReferencia} onChange={v=>setEditingAluno({...editingAluno,ubsReferencia:v})}/>
                  </div>
                  <div className="bg-gray-100 p-4 rounded-xl mt-4">
                      <p className="text-[10px] font-bold uppercase text-gray-500 mb-2">Medidas para EPI e Uniforme</p>
                      <div className="grid grid-cols-3 gap-2">
                          <SelectGroup label="Tamanho Camiseta" value={editingAluno.tamanhoJaleco} onChange={v=>setEditingAluno({...editingAluno,tamanhoJaleco:v})} options={tamanhosJalecoList} />
                          <SelectGroup label="Bota" value={editingAluno.tamanhoCalcado} onChange={v=>setEditingAluno({...editingAluno,tamanhoCalcado:v})} options={tamanhosCalcado} />
                          <SelectGroup label="Luva" value={editingAluno.tamanhoLuva} onChange={v=>setEditingAluno({...editingAluno,tamanhoLuva:v})} options={tamanhosLuva} />
                      </div>
                  </div>
                  <div className="pt-4"><label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Observações Gerais</label><textarea className="w-full p-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#b26590] uppercase" value={editingAluno.observacao||''} onChange={e=>setEditingAluno({...editingAluno,observacao:e.target.value})} rows="3"></textarea></div>
                </div>)}
                
                {tabModal === 'contato' && (<div className="space-y-5 animate-fadeIn">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-200 mb-4"><Phone className="text-[#b26590]"/> <h4 className="text-sm font-black text-gray-700 uppercase">Canais de Contato</h4></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="Celular (WhatsApp)" value={editingAluno.celular} onChange={v=>setEditingAluno({...editingAluno,celular:v})}/><InputGroup label="Telefone Fixo" value={editingAluno.telefone} onChange={v=>setEditingAluno({...editingAluno,telefone:v})}/></div>
                  <InputGroup label="Email Pessoal" value={editingAluno.email} onChange={v=>setEditingAluno({...editingAluno,email:v})}/>
                  <div className="bg-[#FFFBF0] border border-[#F5E6CA] p-4 rounded-xl mt-4"><h5 className="text-[10px] font-black text-[#d97706] uppercase mb-3">Em caso de Emergência</h5><div className="grid grid-cols-1 md:grid-cols-2 gap-3"><InputGroup label="Telefone Recado" value={editingAluno.celularRecado} onChange={v=>setEditingAluno({...editingAluno,celularRecado:v})}/><InputGroup label="Falar com (Nome)" value={editingAluno.recadoCom} onChange={v=>setEditingAluno({...editingAluno,recadoCom:v})}/></div></div>
                </div>)}
                <div className="fixed bottom-0 left-0 lg:static w-full p-4 border-t lg:border-none bg-white/80 lg:bg-transparent backdrop-blur-sm lg:p-0"><button type="submit" className="w-full py-4 bg-[#e67a41] hover:bg-[#d56b35] active:scale-[0.99] text-white rounded-xl font-bold shadow-xl shadow-[#e67a41]/20 transition-all text-sm uppercase tracking-widest">{isSaving ? 'Salvando...' : 'Salvar Ficha'}</button></div>
              </form>
            </div>
          </div>
        </div>
      </div>)}
      
      {/* MANTEVE ESTILO IGUAL */}
      <style>{`.custom-scrollbar::-webkit-scrollbar{width:6px;height:6px;}.custom-scrollbar::-webkit-scrollbar-track{background:transparent;}.custom-scrollbar::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:4px;}.custom-scrollbar::-webkit-scrollbar-thumb:hover{background:#94a3b8;}.animate-fadeIn{animation:fadeIn .4s ease-out forwards;}@keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}.input-dark{width:100%;padding:.8rem;border-radius:.75rem;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.2);color:#fff;font-size:.8rem;outline:none;transition:all .2s;}.input-dark:focus{background:rgba(255,255,255,.25);border-color:#fff;}.btn-role{flex:1;font-size:.7rem;padding:.5rem 0;border-radius:.5rem;border:1px solid rgba(255,255,255,.3);font-weight:800;color:rgba(255,255,255,.8);transition:all .2s;}.btn-role.active{background-color:#fff;color:#b26590;border-color:#fff;box-shadow:0 4px 10px rgba(0,0,0,.1);}.btn-page{width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #e2e8f0;border-radius:8px;color:#64748b;}.btn-page:disabled{opacity:.5;cursor:not-allowed;}.btn-secondary{background:#fff;border:1px solid #e5e7eb;color:#4b5563;font-weight:700;border-radius:.75rem;}.no-scrollbar::-webkit-scrollbar{display:none;}.no-scrollbar{-ms-overflow-style:none;scrollbar-width:none;}`}</style>
    </div>
  );
}


// --- SUB-COMPONENTES (Alterado apenas InputGroup para manter consistência, os outros iguais) ---

function PhotoEditorModal({ onSave, onCancel }) {
  const [step, setStep] = useState(1);
  const [source, setSource] = useState(null);
  const [isWebcamActive, setWebcamActive] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const webcamRef = useRef(null);
  const fileInputRef = useRef(null);

  const onCropComplete = useCallback((_, croppedAreaPixelsValue) => { setCroppedAreaPixels(croppedAreaPixelsValue); }, []);

  const handleFileChange = (e) => { if (e.target.files && e.target.files.length > 0) { const file = e.target.files[0]; const reader = new FileReader(); reader.addEventListener('load', () => { setSource(reader.result?.toString() || ''); setStep(2); }); reader.readAsDataURL(file); } };
  const handleCapture = useCallback(() => { const imageSrc = webcamRef.current?.getScreenshot(); if (imageSrc) { setSource(imageSrc); setWebcamActive(false); } }, [webcamRef]);
  const handleSave = useCallback(async () => { if (source && croppedAreaPixels) { try { const croppedImage = await getCroppedImg(source, croppedAreaPixels); onSave(croppedImage); } catch(e) { console.error(e); alert("Não foi possível processar a imagem."); } } }, [source, croppedAreaPixels, onSave]);

  const resetAndClose = () => { setStep(1); setSource(null); setWebcamActive(false); onCancel(); };
  
  const renderStepOne = () => (<><h3 className="text-lg font-bold text-gray-800 mb-2 text-center">Alterar Foto de Perfil</h3><p className="text-sm text-gray-500 mb-6 text-center">Escolha uma opção</p><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-2 p-6 bg-gray-50 hover:bg-[#b26590]/10 border-2 border-dashed border-gray-200 hover:border-[#b26590] rounded-2xl text-gray-600 hover:text-[#b26590] font-bold transition-all"><Upload size={24}/>Carregar Imagem</button><input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} /><button onClick={() => { setWebcamActive(true); setStep(2); }} className="flex flex-col items-center justify-center gap-2 p-6 bg-gray-50 hover:bg-[#b26590]/10 border-2 border-dashed border-gray-200 hover:border-[#b26590] rounded-2xl text-gray-600 hover:text-[#b26590] font-bold transition-all"><Video size={24}/>Tirar Foto</button></div></>);
  const renderStepTwo = () => (<><h3 className="text-lg font-bold text-gray-800 mb-4 text-center">{isWebcamActive ? "Posicione seu Rosto" : "Ajuste o Enquadramento"}</h3><div className="relative w-full h-72 bg-gray-200 rounded-xl overflow-hidden mb-4">{isWebcamActive ? <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" className="w-full h-full object-cover" videoConstraints={{ facingMode: "user", width: 1280, height: 720 }} /> : (source && <Cropper image={source} crop={crop} zoom={zoom} aspect={1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} cropShape="round" showGrid={false} /> )}</div>{isWebcamActive ? (<div className="flex gap-2"><button onClick={() => { setStep(1); setWebcamActive(false) }} className="btn-secondary w-full py-3">Voltar</button><button onClick={handleCapture} className="w-full py-3 bg-[#e67a41] text-white rounded-xl font-bold">Capturar</button></div>) : (<div className="flex flex-col gap-4"><div className="flex items-center gap-2"><span className="text-xs font-bold text-gray-500">Zoom</span><input type="range" value={zoom} min={1} max={3} step={0.1} onChange={(e) => setZoom(Number(e.target.value))} className="w-full" /></div><div className="flex gap-2"><button onClick={() => { setSource(null); setStep(1); }} className="btn-secondary w-full py-3">Voltar</button><button onClick={handleSave} className="w-full py-3 bg-[#e67a41] text-white rounded-xl font-bold">Salvar Foto</button></div></div>)}</>);

  return (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white rounded-3xl p-6 w-full max-w-md relative shadow-2xl"><button onClick={resetAndClose} className="absolute top-4 right-4 text-gray-300 hover:text-gray-500"><XCircle size={24}/></button>{step === 1 ? renderStepOne() : renderStepTwo()}</div></div>);
}

function LogItem({ log, onViewDetails }) { 
    let icon, text; 
    const hasDetails = log.acao === 'EDITOU_FICHA' && log.alteracoes && Object.keys(log.alteracoes).length > 0;
    const logUser = log.autorEmail || 'Usuário';
    switch (log.acao) { 
        case 'APROVOU_ALUNO': icon = <UserCheck className="text-green-500" size={20} />; text = <span>aprovou a matrícula de <strong>{log.alvoNome}</strong></span>; break; 
        case 'REJEITOU_ALUNO': icon = <UserX className="text-red-500" size={20} />; text = <span>rejeitou a matrícula de <strong>{log.alvoNome}</strong></span>; break; 
        case 'ALTEROU_STATUS': icon = <Clock className="text-blue-500" size={18} />; text = <span>alterou o status de <strong>{log.alvoNome}</strong></span>; break;
        case 'EDITOU_FICHA': icon = <Edit3 className="text-blue-500" size={18} />; text = <span>editou a ficha de <strong>{log.alvoNome}</strong></span>; break; 
        case 'EXCLUIU_FICHA': icon = <Trash2 className="text-gray-500" size={18} />; text = <span>excluiu a ficha de <strong>{log.alvoNome}</strong></span>; break; 
        default: icon = <FileClock size={18} />; text = <span>realizou uma ação em <strong>{log.alvoNome}</strong></span>; 
    } 
    return (<div className="flex items-start gap-3 p-3 bg-gray-50/80 rounded-lg border"><div className="flex-shrink-0 w-8 h-8 flex items-center justify-center">{icon}</div><div className="flex-1"><p className="text-xs text-gray-700"><span className="font-bold text-gray-900">{logUser}</span> {text}</p><p className="text-[10px] text-gray-400 mt-0.5">{log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Data inválida'}</p></div>{hasDetails && (<button onClick={onViewDetails} className="text-xs font-bold text-blue-600 hover:bg-blue-100/50 py-1 px-2.5 rounded-md flex items-center gap-1.5"><Eye size={14} /> Ver Alterações</button>)}</div>); 
}

function LogDetailsModal({ log, onClose }) {
    const changes = log.alteracoes || {};
    return (<div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white rounded-3xl p-6 w-full max-w-2xl relative shadow-2xl flex flex-col max-h-[90vh]"><button onClick={onClose} className="absolute top-4 right-4 text-gray-300 hover:text-gray-500"><XCircle size={24}/></button><h3 className="text-lg font-bold text-gray-800 mb-2">Detalhes da Alteração</h3><p className="text-xs text-gray-500 mb-1"><strong>Autor:</strong> {log.autorEmail}</p><p className="text-xs text-gray-500 mb-1"><strong>Aluno:</strong> {log.alvoNome}</p><div className="flex-1 overflow-y-auto custom-scrollbar border-t pt-4"><table className="w-full text-left text-sm"><thead className="bg-gray-50"><tr><th className="p-2 font-bold text-gray-600">Campo</th><th className="p-2 font-bold text-gray-600">Valor Antigo</th><th className="p-2 font-bold text-gray-600">Valor Novo</th></tr></thead><tbody className="divide-y">{Object.keys(changes).map(key => (<tr key={key}><td className="p-2 font-semibold text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</td><td className="p-2 text-red-600 bg-red-50/80 rounded my-1 font-mono text-xs max-w-[150px] truncate" title={String(changes[key].de)}>{String(changes[key].de)}</td><td className="p-2 text-green-700 bg-green-50/80 rounded my-1 font-mono text-xs max-w-[150px] truncate" title={String(changes[key].para)}>{String(changes[key].para)}</td></tr>))}</tbody></table></div></div></div>);
}

function NavBtn({ active, onClick, icon, label }) { return (<button onClick={onClick} className={`flex items-center gap-3 w-full p-3 rounded-xl font-bold transition-all text-xs lg:text-sm ${active ? 'bg-[#b26590] text-white shadow-lg shadow-[#b26590]/30 translate-x-1' : 'text-gray-400 hover:bg-gray-50 hover:text-[#b26590]'}`}>{icon} <span className="hidden lg:block lg:flex-1 text-left">{label}</span></button>); }
function StatsCard({ label, value, color, bg, borderColor }) { return (<div className={`p-4 rounded-2xl min-w-[130px] border ${bg} ${borderColor || 'border-transparent'} text-center shadow-sm`}><h4 className={`text-2xl font-black ${color}`}>{value}</h4><p className={`text-[10px] uppercase font-bold tracking-wider ${color} opacity-80 mt-1`}>{label}</p></div>); }
function SelectFilter({ icon, val, set, opts, width }) { return (<div className={`flex items-center bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-2 gap-2 hover:border-gray-200 transition-colors`}><span className="text-gray-400 flex-shrink-0">{icon}</span><select value={val} onChange={e=>set(e.target.value)} className={`bg-transparent text-[10px] md:text-xs font-bold text-gray-500 outline-none uppercase cursor-pointer ${width ? width : 'w-full md:w-auto min-w-[60px]'}`}>{opts.map(o => <option key={o} value={o}>{o}</option>)}</select></div>); }
function StatusBadge({ status }) { const s = (status || '').toUpperCase(); if(s==='APROVADO') return <span className="px-2 py-1 rounded bg-green-50 text-green-600 border border-green-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto"><CheckCircle size={10}/> MATRICULADO</span>; if(s==='LISTA_DE_ESPERA') return <span className="px-2 py-1 rounded bg-blue-50 text-blue-500 border border-blue-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto"><Clock size={10}/> LISTA DE ESPERA</span>; if(s==='REJEITADO') return <span className="px-2 py-1 rounded bg-red-50 text-red-500 border border-red-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto opacity-70">REJEITADO</span>; return <span className="px-2 py-1 rounded bg-yellow-50 text-yellow-600 border border-yellow-100 text-[9px] font-black tracking-wide flex w-fit items-center gap-1 mx-auto"><Hash size={10}/> EM ANÁLISE</span> }
function VagaBarra({ label, total, atual, color }) { const p = total>0?Math.min((atual/total)*100,100):0; return (<div><div className="flex justify-between text-[10px] font-bold mb-1"><span className="text-gray-400 uppercase tracking-wide">{label}</span><span className={atual>=total?'text-red-500 font-black':'text-gray-600'}>{atual} / {total}</span></div><div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden"><div className={`h-full ${color} transition-all duration-500`} style={{width:`${p}%`}}></div></div></div>); }

function InputGroup({ label, value, onChange, type="text", full }) { 
    return (
        <div className={full?'col-span-full':''}>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-0.5">{label}</label>
            <input 
                type={type} 
                className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 outline-none focus:border-[#b26590] focus:ring-1 focus:ring-[#b26590]/20 transition-all placeholder:text-gray-300 uppercase"
                value={value||''} 
                onChange={e=>onChange(e.target.value)} 
                placeholder="..."
            />
        </div>
    ); 
}

// ADICIONEI O COMPONENTE DE SELECT QUE FALTAVA (Similar ao InputGroup mas com Select)
function SelectGroup({ label, value, onChange, options = [], placeholder = "Selecione..." }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 ml-0.5">{label}</label>
      <select 
        className="w-full p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 outline-none focus:border-[#b26590] focus:ring-1 focus:ring-[#b26590]/20 transition-all cursor-pointer uppercase" 
        value={value || ''} 
        onChange={e => onChange(e.target.value)}
      >
        <option value="" disabled>{placeholder}</option>
        {options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

function InputMeta({ label, color, value, onChange }) { return (<div className="bg-gray-50 p-4 rounded-2xl border border-gray-100"><label className="text-[10px] font-black uppercase mb-1 block tracking-wider" style={{color}}>{label}</label><input type="number" className="w-full bg-transparent text-center font-bold text-2xl outline-none text-gray-700" value={value} onChange={onChange}/></div>) }
function ModalTab({ label, icon, active, onClick}) { return (<button type="button" onClick={onClick} className={`flex items-center gap-2 lg:gap-3 px-3 py-2 lg:py-3 rounded-lg text-xs font-bold transition-all whitespace-nowrap lg:whitespace-normal ${active?'bg-[#b26590]/10 text-[#b26590] ring-1 ring-[#b26590]/20':'text-gray-500 hover:bg-gray-100'}`}>{icon} {label}</button>); }