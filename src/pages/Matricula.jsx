import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ArrowRight, CheckCircle, AlertTriangle, Camera, Trash2, 
  ChevronDown, Maximize2, ZoomIn, X, Upload, Clock
} from 'lucide-react'; 

// FIREBASE
import { db } from '../services/firebaseConnection';
import { collection, addDoc, serverTimestamp, query, onSnapshot, getDocs } from 'firebase/firestore';

export default function Matricula() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const totalSteps = 9; 
  const [isSaving, setIsSaving] = useState(false);

  // Estados de Controle de Vagas (NOVO)
  const [loadingVagas, setLoadingVagas] = useState(true);
  const [dadosVagas, setDadosVagas] = useState({}); // Armazena a info se tem vaga ou não

  // Estados Camera
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  
  // Editor (Crop)
  const [editor, setEditor] = useState({ isOpen: false, imgSrc: null, zoom: 1, pan: { x: 0, y: 0 }, dragStart: null });
  const editorImgRef = useRef(null);

  // Modais e Erros
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  const [errors, setErrors] = useState({});
  const [loadingCep, setLoadingCep] = useState(false);

  // --- DADOS DO FORMULÁRIO ---
  const [formData, setFormData] = useState({
    nomeCurso: '', periodo: '', cursoSecundario: '', 
    fotoPerfil: '',
    nomeCompleto: '', cpf: '', nis: '', rg: '', orgaoExpeditor: '', ufRg: '',
    dataNascimento: '', idade: '', nacionalidade: 'Brasileira', naturalidade: '', estadoNascimento: '',
    sexo: '', racaCor: '', estadoCivil: '', temFilhos: '', quantosFilhos: '',
    tamanhoJaleco: '', tamanhoJalecoManual: '',
    tamanhoLuva: '', tamanhoCalcado: '', tipoOculos: '', 
    email: '', telefone: '', celular: '', celularRecado: '', recadoCom: '',
    cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', ufEndereco: '', pontoReferencia: '',
    nomePai: '', nomeMae: '', responsavelEducando: '', grauParentesco: '', ocupacaoResponsavel: '', cpfResponsavel: '',
    qtdPessoasCasa: '', qtdComodos: '', tipoMoradia: '', valorAluguel: '', temBanheiro: '', saneamento: '', 
    rendaFamiliarTotal: '', possuiBeneficio: '', nomeBeneficio: '', valorBeneficio: '', situacaoFamiliar: '',
    tipoEscola: '', escolaridadeNivel: '', nomeEscola: '', trabalhoFormal: '', ocupacaoAtual: '', 
    deficiencia: '', qualDeficiencia: '', temAlergia: '', alergia: '', 
    problemaSaude: '', tratamentoMedico: '', ubsReferencia: '', vacinacaoEmDia: '',
    direitoImagem: false, permissaoPasseio: false, observacao: ''
  });

  const closeModal = () => setModal({ ...modal, isOpen: false });
  const showModal = (type, title, message) => setModal({ isOpen: true, type, title, message });

  // AUTO-SAVE
  useEffect(() => {
    const saved = localStorage.getItem('cedesp_rascunho');
    if (saved) { try { setFormData(JSON.parse(saved)); } catch (e) {} }
  }, []);

  useEffect(() => { localStorage.setItem('cedesp_rascunho', JSON.stringify(formData)); }, [formData]);

  // --- LISTA FIXA DE NOMES (APENAS REFERÊNCIA, O FILTRO É DINÂMICO) ---
  const listaCursosPadrao = [
    "Auxiliar Administrativo", "Criação de Páginas Web", "Operador de Microcomputador",
    "Mecânica de Motor Ciclo Otto", "Mecânica de Suspensão e Freios", 
    "Eletricista Instalador com Automação Residencial", "Comando Elétricos e CLP", 
    "Flash - Instalador de Insulfilm e Acessórios"
  ];

  // --- (NOVO) LÓGICA DE VERIFICAÇÃO DE VAGAS EM TEMPO REAL ---
  useEffect(() => {
    async function fetchVagas() {
      try {
        setLoadingVagas(true);

        // 1. Pega as configurações de vagas (limites) definidos no Dashboard
        const metasSnap = await getDocs(collection(db, "config_cursos"));
        const limites = {};
        
        // Se não tiver config no banco, usa um padrão de 30 vagas para tudo
        listaCursosPadrao.forEach(c => limites[c] = { manha: 30, tarde: 30 });
        metasSnap.forEach(doc => {
            if(doc.data()) limites[doc.id] = doc.data(); 
        });

        // 2. Pega todos os alunos para contar
        // OBS: Num sistema com milhares de alunos, ideal é usar contadores no backend (Functions).
        // Como é um curso local, ler a coleção 'alunos' (snapshot) funciona bem.
        const alunosSnap = await getDocs(collection(db, "alunos"));
        
        const contagem = {};

        // Inicializa contagem
        listaCursosPadrao.forEach(curso => {
            contagem[curso] = { manha: 0, tarde: 0 };
        });

        alunosSnap.forEach((doc) => {
            const data = doc.data();
            // Contamos APROVADOS e PENDENTES (Lista de espera e Rejeitados não ocupam vaga teórica de inscrição ativa)
            if (data.status === 'REJEITADO' || data.status === 'LISTA_DE_ESPERA') return;
            
            // Verifica se o curso existe na nossa lista e soma
            const cursoNome = (data.cursoPrincipal || data.nomeCurso); // Tenta pegar nome novo ou antigo
            const turno = (data.periodoCurso || data.periodo)?.toLowerCase();
            
            // Faz um match aproximado para evitar erros de digitação antigos
            const cursoReal = listaCursosPadrao.find(c => c.toUpperCase() === String(cursoNome).toUpperCase());
            
            if (cursoReal) {
                if (turno === 'manhã' || turno === 'manha') contagem[cursoReal].manha++;
                if (turno === 'tarde') contagem[cursoReal].tarde++;
            }
        });

        // 3. Monta objeto de disponibilidade final
        const disponibilidade = {};
        listaCursosPadrao.forEach(c => {
            const limiteM = limites[c]?.manha || 0;
            const limiteT = limites[c]?.tarde || 0;
            const usadosM = contagem[c]?.manha || 0;
            const usadosT = contagem[c]?.tarde || 0;

            disponibilidade[c] = {
                temVagaManha: usadosM < limiteM,
                temVagaTarde: usadosT < limiteT,
                // Curso aparece na lista se tiver vaga em PELO MENOS um turno
                cursoDisponivel: (usadosM < limiteM) || (usadosT < limiteT)
            };
        });

        setDadosVagas(disponibilidade);

      } catch (error) {
        console.error("Erro ao carregar vagas:", error);
      } finally {
        setLoadingVagas(false);
      }
    }

    fetchVagas();
  }, []);

  // --- FILTRA CURSOS QUE TÊM VAGA PARA O DROPDOWN ---
  const cursosAtivosDropdown = useMemo(() => {
      // Se ainda carregando, retorna lista vazia ou completa (prefiro vazia para evitar erro)
      if(loadingVagas) return [];
      return listaCursosPadrao.filter(cursoName => {
         // Se não tiver dado de vaga, assume que tem (fail safe)
         if (!dadosVagas[cursoName]) return true;
         return dadosVagas[cursoName].cursoDisponivel === true;
      });
  }, [loadingVagas, dadosVagas]);


  // Constantes padrão
  const listaUfs = ["SP", "RJ", "MG", "ES", "PR", "SC", "RS", "MS", "MT", "GO", "DF", "BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA", "TO", "PA", "AP", "RR", "AM", "AC", "RO"];
  const tamanhosJalecoList = ["P", "M", "G", "GG", "G1", "G2", "G3", "Tamanho Especial"];
  const tamanhosLuva = ["P", "M", "G"];
  const tamanhosCalcado = Array.from({length: 14}, (_, i) => String(i + 33));
  const qtdOpcoes = Array.from({length: 10}, (_, i) => String(i + 1)).concat(["Mais de 10"]);

  // --- UTILS ---
  const formatCurrency = (value) => {
    const onlyDigits = value.replace(/\D/g, "");
    if (onlyDigits === "") return "";
    const number = Number(onlyDigits) / 100;
    return number.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const checkCEP = async (e) => {
    const cep = e.target.value.replace(/\D/g, '');
    if (cep.length === 8) {
      setLoadingCep(true);
      try {
        const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await res.json();
        if (!data.erro) {
            setFormData(prev => ({ ...prev, logradouro: data.logradouro, bairro: data.bairro, cidade: data.localidade, ufEndereco: data.uf }));
        }
      } catch (err) {} 
      finally { setLoadingCep(false); }
    }
  };

  const checkIsTecnico = () => ["Mecânica de Motor Ciclo Otto", "Mecânica de Suspensão e Freios", "Eletricista Instalador com Automação Residencial", "Comando Elétricos e CLP"].includes(formData.nomeCurso) || ["Mecânica de Motor Ciclo Otto", "Mecânica de Suspensão e Freios", "Eletricista Instalador com Automação Residencial", "Comando Elétricos e CLP"].includes(formData.cursoSecundario);
  
  // --- CAMERA ---
  const startCamera = async () => { setIsCameraOpen(true); try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } } }); setStream(s); setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 500); } catch (err) { alert("Câmera indisponível."); setIsCameraOpen(false); } };
  const stopCamera = () => { if(stream) stream.getTracks().forEach(t=>t.stop()); setStream(null); setIsCameraOpen(false); };
  const capturePhoto = () => { if(!videoRef.current)return; const cvs=document.createElement("canvas"); cvs.width=videoRef.current.videoWidth; cvs.height=videoRef.current.videoHeight; cvs.getContext("2d").drawImage(videoRef.current,0,0); stopCamera(); openEditor(cvs.toDataURL("image/jpeg")); };
  const handlePhotoUpload = (e) => { const f=e.target.files[0]; if(f){ const r=new FileReader(); r.onload=ev=>openEditor(ev.target.result); r.readAsDataURL(f); } };
  const removePhoto = () => setFormData(prev => ({ ...prev, fotoPerfil: '' }));
  
  // EDITOR FOTO
  const openEditor = (imgSrc) => setEditor({ isOpen: true, imgSrc, zoom: 1, pan: { x: 0, y: 0 }, dragStart: null });
  const closeEditor = () => setEditor({ ...editor, isOpen: false });
  const handlePointerDown = (e) => { e.preventDefault(); const cx = e.touches ? e.touches[0].clientX : e.clientX; const cy = e.touches ? e.touches[0].clientY : e.clientY; setEditor(p => ({ ...p, dragStart: { x: cx - p.pan.x, y: cy - p.pan.y } })); };
  const handlePointerMove = (e) => { if (!editor.dragStart) return; e.preventDefault(); const cx = e.touches ? e.touches[0].clientX : e.clientX; const cy = e.touches ? e.touches[0].clientY : e.clientY; setEditor(p => ({ ...p, pan: { x: cx - p.dragStart.x, y: cy - p.dragStart.y } })); };
  const handlePointerUp = () => setEditor(p => ({ ...p, dragStart: null }));
  const saveEditedPhoto = () => { const finalW = 480; const finalH = 640; const cvs = document.createElement('canvas'); cvs.width = finalW; cvs.height = finalH; const ctx = cvs.getContext('2d'); const img = editorImgRef.current; ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0,0, finalW, finalH); const scale = finalW / 240; const dW = img.naturalWidth * editor.zoom * scale; const dH = img.naturalHeight * editor.zoom * scale; const dX = (editor.pan.x * scale) + (finalW / 2) - (dW / 2); const dY = (editor.pan.y * scale) + (finalH / 2) - (dH / 2); ctx.drawImage(img, dX, dY, dW, dH); setFormData(prev => ({ ...prev, fotoPerfil: cvs.toDataURL("image/jpeg", 0.8) })); closeEditor(); };

  // --- VALIDACOES E INPUT ---
  const validateAge = (val) => { 
      if(!val || val.length !== 10) return { valid: true, idade: '' };
      const nasc=new Date(val); const hoje=new Date(); let idade=hoje.getFullYear()-nasc.getFullYear(); const m=hoje.getMonth()-nasc.getMonth(); if(m<0 || (m===0 && hoje.getDate()<nasc.getDate())) idade--; 
      return { valid: (idade >= 15 && idade <= 59), idade }; 
  };
  const handleChange = (e) => {
    let { name, value, type, checked } = e.target;
    if (type === 'file') return;
    if (type === 'checkbox') return setFormData(prev => ({ ...prev, [name]: checked }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
    const m = { cpf: v=>v.replace(/\D/g,'').slice(0,11), tel: v=>v.replace(/\D/g,'').slice(0,11), cep: v=>v.replace(/\D/g,'').slice(0,8) };
    if (['cpf', 'cpfResponsavel'].includes(name)) value = m.cpf(value).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    if (['celular', 'telefone', 'celularRecado'].includes(name)) value = m.tel(value).replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
    if (name === 'cep') value = m.cep(value).replace(/(\d{5})(\d{3})/, "$1-$2");
    if (['rendaFamiliarTotal', 'valorAluguel', 'valorBeneficio'].includes(name)) value = formatCurrency(value);
    
    // Reset do período caso mude de curso
    if (name === 'nomeCurso') {
        setFormData(prev => ({ ...prev, [name]: value, periodo: '' }));
        return; 
    }

    if (name === 'dataNascimento') { const check = validateAge(value); setFormData(prev => ({...prev, [name]: value, idade: check.idade >= 0 ? check.idade : ''})); } 
    else { setFormData(prev => ({ ...prev, [name]: value })); }
  };

  const validateStep = () => {
    const d = formData; let newErr = {}; let isValid = true; const req = (f) => { if(!d[f]) { newErr[f]=true; isValid=false; } };
    if (step===1) { 
        req('nomeCurso'); 
        if(!d.periodo) { // Validar periodo
            newErr['periodo'] = true; 
            showModal('error', 'Selecione o Turno', 'É necessário escolher Manhã ou Tarde.');
            isValid = false; 
        } 
        req('nomeCompleto'); 
    }
    if (step===2) { req('cpf'); req('rg'); req('dataNascimento'); const c = validateAge(d.dataNascimento); if(!c.valid && d.dataNascimento.length === 10) { showModal('error', 'Idade Não Permitida', `Você tem ${c.idade} anos. Requer 15 a 59 anos.`); isValid = false; } }
    if (step===3) { req('racaCor'); req('nacionalidade'); req('estadoCivil'); }
    if (step===4) { req('celular'); req('email'); if(!/\S+@\S+\.\S+/.test(d.email)){ newErr['email']=true; isValid=false; } }
    if (step===5) { req('cep'); req('logradouro'); req('numero'); req('bairro'); req('cidade'); }
    if (step===6) { req('nomeMae'); if(d.idade<18 && (!d.responsavelEducando || !d.cpfResponsavel)) { showModal('error','Menor de Idade','É obrigatório dados do responsável.'); isValid=false; } }
    if (step===7) req('rendaFamiliarTotal'); 
    if (step===8 && checkIsTecnico() && (!d.tamanhoCalcado || !d.tamanhoLuva || !d.tipoOculos)) { showModal('error','EPI','EPI obrigatório.'); isValid=false; }
    setErrors(newErr); return isValid;
  };
  const handleNext = () => { if(validateStep()) setStep(step + 1); };
  
  // NOVO: Adicionei campos para o banco (periodoCurso e cursoPrincipal para ficar igual Dashboard novo)
  const handleSubmit = async () => {
    if (!validateStep()) return;
    setIsSaving(true);
    try {
        const payload = {
            ...formData,
            status: "PENDENTE",
            dataCriacao: serverTimestamp(),
            // GARANTE QUE O DASHBOARD NOVO ENTENDA
            cursoPrincipal: formData.nomeCurso, 
            periodoCurso: formData.periodo
        };
        await addDoc(collection(db, "alunos"), payload);
        localStorage.removeItem('cedesp_rascunho');
        showModal('success', 'Pré-Matrícula Recebida!', 'Seus dados foram enviados com sucesso.');
    } catch (e) { showModal('error', 'Erro no Envio', 'Verifique sua conexão.'); } finally { setIsSaving(false); }
  };

  const handleModalClose = () => { closeModal(); if(modal.type==='success') navigate('/'); };
  const stepTitles = ["", "Curso", "Pessoal", "Perfil", "Contatos", "Endereço", "Família", "Sócio-Econ.", "Saúde/EPI", "Finalizar"];

  // Funções Auxiliares para Vagas
  const isManhaDisponivel = () => {
    if (!formData.nomeCurso) return false;
    // Se não carregou ainda ou não tem o dado, permite
    if (!dadosVagas[formData.nomeCurso]) return true; 
    return dadosVagas[formData.nomeCurso].temVagaManha;
  };

  const isTardeDisponivel = () => {
    if (!formData.nomeCurso) return false;
    if (!dadosVagas[formData.nomeCurso]) return true;
    return dadosVagas[formData.nomeCurso].temVagaTarde;
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] flex flex-col items-center justify-center p-4 font-sans text-gray-800">
      
      {/* --- MODAIS DE SUPORTE --- */}
      {editor.isOpen && (<div className="fixed inset-0 z-[80] bg-black flex flex-col items-center justify-center p-4" onTouchMove={e=>e.preventDefault()}><h3 className="text-white font-bold mb-4 flex gap-2"><Maximize2 size={18}/> Ajustar Foto</h3><div className="relative bg-black border-2 border-white/20 shadow-2xl overflow-hidden" style={{ width: '240px', height: '320px', cursor: 'grab' }} onMouseDown={handlePointerDown} onMouseMove={handlePointerMove} onMouseUp={handlePointerUp} onMouseLeave={handlePointerUp} onTouchStart={handlePointerDown} onTouchMove={handlePointerMove} onTouchEnd={handlePointerUp}><img ref={editorImgRef} src={editor.imgSrc} style={{transform: `translate(-50%, -50%) translate(${editor.pan.x}px, ${editor.pan.y}px) scale(${editor.zoom})`, transformOrigin: 'center', position: 'absolute', top:'50%', left:'50%'}} draggable={false}/><div className="absolute inset-0 border-white/30 border-2 pointer-events-none"></div></div><div className="w-64 mt-6 flex gap-2 items-center text-white text-xs"><ZoomIn size={14}/><input type="range" min="1" max="3" step="0.1" value={editor.zoom} onChange={e=>setEditor({...editor, zoom:parseFloat(e.target.value)})} className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-[#b26590]" /></div><div className="flex gap-4 mt-6 w-64"><button onClick={closeEditor} className="flex-1 py-3 bg-gray-800 text-white rounded-xl font-bold text-xs">CANCELAR</button><button onClick={saveEditedPhoto} className="flex-1 py-3 bg-white text-black rounded-xl font-bold text-xs">CONFIRMAR</button></div></div>)}
      {isCameraOpen && !editor.isOpen && (<div className="fixed inset-0 z-[70] bg-black flex flex-col items-center justify-center"><div className="relative w-full max-w-sm aspect-[3/4] bg-black rounded-xl overflow-hidden border border-white/20"><video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100"></video></div><div className="absolute bottom-10 flex gap-4"><button onClick={stopCamera} className="p-4 rounded-full bg-white/20 text-white"><X/></button><button onClick={capturePhoto} className="p-4 rounded-full bg-white text-[#b26590] shadow-lg"><Camera size={32}/></button></div></div>)}
      {modal.isOpen && (<div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"><div className="bg-white rounded-2xl p-6 w-full max-w-xs text-center shadow-xl"><div className={`mx-auto mb-3 w-12 h-12 rounded-full flex items-center justify-center ${modal.type==='error'?'bg-red-100 text-red-500':'bg-green-100 text-green-500'}`}>{modal.type==='error'?<AlertTriangle/>:<CheckCircle/>}</div><h3 className="text-lg font-bold mb-1">{modal.title}</h3><p className="text-gray-500 text-xs mb-4">{modal.message}</p><button onClick={handleModalClose} className="bg-[#1f2937] text-white w-full py-3 rounded-xl font-bold text-xs">ENTENDI</button></div></div>)}

      {/* --- FORMULÁRIO PRINCIPAL --- */}
      <div className="w-full max-w-xl bg-white p-6 md:p-8 rounded-[32px] shadow-xl border border-white/50 relative flex flex-col h-[85vh] md:h-auto md:max-h-[850px]">
         <div className="mb-4 shrink-0 flex justify-between items-center"><span className="text-[10px] font-black tracking-[0.2em] text-[#b26590] uppercase bg-[#b26590]/10 px-3 py-1 rounded-full">Passo {step}/{totalSteps}</span><div className="w-24 h-1.5 bg-gray-100 rounded-full"><div className="bg-gradient-to-r from-[#b26590] to-[#e67a41] h-full rounded-full transition-all duration-500" style={{width: `${(step/totalSteps)*100}%`}}></div></div></div>
         <h1 className="text-2xl font-extrabold text-[#111827] mb-2">{stepTitles[step]}</h1>

         <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-5 pb-2">
            
            {/* PASSO 1: CURSOS & PERIODOS INTELIGENTE */}
            {step===1 && (
                <div className="space-y-6 animate-fadeIn">
                    <div className="bg-[#b26590] p-6 rounded-3xl text-white shadow-xl relative overflow-hidden transition-all">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-10 translate-x-10 pointer-events-none"></div>
                        
                        <label className="text-xs font-bold text-white/80 uppercase block mb-1 tracking-wide">
                            {loadingVagas ? 'Carregando disponibilidade...' : '1ª Opção de Curso'}
                        </label>

                        {/* SELECT INTELIGENTE */}
                        <div className="relative group">
                          <select 
                            name="nomeCurso" 
                            value={formData.nomeCurso} 
                            onChange={handleChange}
                            className="w-full p-4 border-2 border-white/20 rounded-2xl text-sm font-bold outline-none appearance-none cursor-pointer bg-white/10 text-white focus:bg-white/20 transition-all"
                          >
                             <option value="" className="text-gray-400">Selecione o Curso...</option>
                             {cursosAtivosDropdown.map((c) => (
                                 <option key={c} value={c} className="text-gray-800">{c}</option>
                             ))}
                          </select>
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white"><ChevronDown size={18}/></div>
                        </div>

                        {/* MSG SE ESTIVER VAZIO */}
                        {!loadingVagas && cursosAtivosDropdown.length === 0 && (
                            <div className="mt-2 text-xs bg-red-500/20 p-2 rounded text-center border border-red-500/30">Todas as turmas estão lotadas no momento.</div>
                        )}
                        
                        {/* OPÇÃO 2 */}
                        <div className="mt-5 border-t border-white/20 pt-4 opacity-70">
                           <label className="text-[10px] font-black text-white/60 uppercase block mb-1 tracking-wide">2ª Opção (Reserva)</label>
                           {/* Na Opção 2 pode mostrar tudo ou filtrar também? Vamos filtrar tb */}
                           <SelectGroup 
                                name="cursoSecundario" 
                                value={formData.cursoSecundario} 
                                onChange={handleChange} 
                                options={cursosAtivosDropdown.filter(c => c !== formData.nomeCurso)} 
                                isDark 
                            />
                        </div>

                        {/* SELEÇÃO DE TURNO COM TRAVAMENTO */}
                        <div className="mt-5">
                            <label className="text-xs font-bold text-white/80 uppercase block mb-2 tracking-wide flex justify-between">
                                <span>Turno Disponível</span>
                                {formData.periodo && <span className="text-white bg-white/20 px-2 rounded text-[10px]">{formData.periodo}</span>}
                            </label>
                            
                            {!formData.nomeCurso ? (
                                <p className="text-[10px] text-white/50 text-center italic border border-white/10 p-2 rounded-xl">Selecione um curso acima primeiro</p>
                            ) : (
                                <div className="flex gap-3">
                                    <button 
                                        onClick={() => isManhaDisponivel() && setFormData({...formData, periodo: 'Manhã'})}
                                        className={`flex-1 py-3 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1
                                            ${formData.periodo === 'Manhã' ? 'bg-white text-[#b26590] shadow-md border-white' : ''}
                                            ${!isManhaDisponivel() ? 'opacity-40 bg-gray-500/20 border-transparent cursor-not-allowed text-gray-300' : 'border-white/30 text-white/90 hover:bg-white/10'}
                                        `}
                                    >
                                        <span>MANHÃ</span>
                                        {!isManhaDisponivel() && <span className="text-[8px] uppercase bg-red-500 px-1 rounded text-white font-black">Esgotado</span>}
                                    </button>
                                    
                                    <button 
                                        onClick={() => isTardeDisponivel() && setFormData({...formData, periodo: 'Tarde'})}
                                        className={`flex-1 py-3 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1
                                            ${formData.periodo === 'Tarde' ? 'bg-white text-[#b26590] shadow-md border-white' : ''}
                                            ${!isTardeDisponivel() ? 'opacity-40 bg-gray-500/20 border-transparent cursor-not-allowed text-gray-300' : 'border-white/30 text-white/90 hover:bg-white/10'}
                                        `}
                                    >
                                        <span>TARDE</span>
                                        {!isTardeDisponivel() && <span className="text-[8px] uppercase bg-red-500 px-1 rounded text-white font-black">Esgotado</span>}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                    {/* RESTO IGUAL AO ANTIGO (FOTO/NOME) */}
                    <div className="border-2 border-dashed border-gray-200 rounded-3xl p-6 text-center bg-gray-50/30">
                        {formData.fotoPerfil ? (<div className="flex flex-col items-center"><img src={formData.fotoPerfil} className="w-24 h-24 object-cover border-4 border-white shadow-md rounded-2xl mb-3 transform rotate-2"/><button onClick={removePhoto} className="text-red-500 text-xs font-bold flex items-center gap-1 hover:bg-red-50 px-3 py-1.5 rounded-full transition-colors"><Trash2 size={12}/> Remover Foto</button></div>) : (<div className="flex flex-col sm:flex-row gap-2"><button onClick={startCamera} className="flex-1 bg-[#e67a41] text-white py-3 rounded-xl text-xs font-bold shadow-md flex justify-center gap-2 hover:bg-[#d56b35] transition-colors"><Camera size={18}/> Tirar Foto</button><label className="flex-1 bg-white border border-gray-300 text-gray-600 py-3 rounded-xl text-xs font-bold cursor-pointer hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors"><Upload size={18}/> Galeria <input type="file" onChange={handlePhotoUpload} accept="image/*" className="hidden"/></label></div>)}<p className="text-[9px] text-gray-400 mt-2 font-medium">Foto de rosto obrigatória.</p>
                    </div>
                    <InputGroup label="Seu Nome Completo" name="nomeCompleto" value={formData.nomeCompleto} onChange={handleChange} maxLength={80} error={errors.nomeCompleto} autoFocus />
                </div>
            )}

            {step===2 && (<div className="space-y-5 animate-fadeIn"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="CPF (Números)" name="cpf" value={formData.cpf} onChange={handleChange} maxLength={14} error={errors.cpf} /><InputGroup label="RG / RNE" name="rg" value={formData.rg} onChange={handleChange} maxLength={14} error={errors.rg} /></div><div className="bg-orange-50/50 p-4 rounded-2xl border border-orange-100 flex gap-4 items-end"><div className="flex-1"><InputGroup type="date" label="Data de Nascimento" name="dataNascimento" value={formData.dataNascimento} onChange={handleChange} error={errors.dataNascimento} className="mb-0" /></div><div className="w-24 text-center shrink-0 mb-1"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Idade</label><div className="bg-white py-3.5 border rounded-xl text-center font-bold text-gray-600 text-sm shadow-sm">{formData.idade ? `${formData.idade} anos` : '-'}</div></div></div><InputGroup label="Naturalidade" name="naturalidade" value={formData.naturalidade} onChange={handleChange} maxLength={40} /><div className="grid grid-cols-2 gap-4"><SelectGroup label="Estado Nasc." name="estadoNascimento" value={formData.estadoNascimento} onChange={handleChange} options={listaUfs} /><InputGroup label="NIS (Opcional)" name="nis" value={formData.nis} onChange={handleChange} maxLength={11}/></div><div className="grid grid-cols-2 gap-4"><InputGroup label="Órgão Exp (SSP)" name="orgaoExpeditor" value={formData.orgaoExpeditor} onChange={handleChange} maxLength={10} /><SelectGroup label="UF RG" name="ufRg" value={formData.ufRg} onChange={handleChange} options={listaUfs} /></div></div>)}
            {step===3 && (<div className="space-y-5 animate-fadeIn"><div className="grid grid-cols-2 gap-4"><SelectGroup label="Gênero" name="sexo" value={formData.sexo} onChange={handleChange} options={["Masculino","Feminino","Outro"]} error={errors.sexo} /><SelectGroup label="Cor/Raça" name="racaCor" value={formData.racaCor} onChange={handleChange} options={["Branca","Preta","Parda","Amarela","Indígena"]} error={errors.racaCor} /></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><SelectGroup label="Estado Civil" name="estadoCivil" value={formData.estadoCivil} onChange={handleChange} options={["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)", "União Estável", "Outro"]} error={errors.estadoCivil} /><SelectGroup label="Nacionalidade" name="nacionalidade" value={formData.nacionalidade} onChange={handleChange} options={["Brasileira","Estrangeira"]} /></div><div className="border-t border-gray-100 pt-4"><p className="text-[10px] font-extrabold uppercase text-gray-400 mb-2">Filiação e Família</p><div className="grid grid-cols-2 gap-4"><SelectGroup label="Possui Filhos?" name="temFilhos" value={formData.temFilhos} onChange={handleChange} options={["Não","Sim"]} /><SelectGroup label="Quantos?" name="quantosFilhos" value={formData.quantosFilhos} onChange={handleChange} options={qtdOpcoes} disabled={formData.temFilhos !== 'Sim'} /></div></div><div className="bg-[#FFFBF0] p-5 rounded-2xl mt-2 border border-[#F5E6CA]"><p className="text-[10px] font-black text-amber-600 uppercase mb-3 flex items-center gap-1"><Maximize2 size={10}/> Medida para Uniforme</p><div className="grid grid-cols-[2fr_1fr] gap-4"><SelectGroup label="Tamanho Camiseta" name="tamanhoJaleco" value={formData.tamanhoJaleco} onChange={handleChange} options={tamanhosJalecoList} error={errors.tamanhoJaleco} />{formData.tamanhoJaleco==='Tamanho Especial'&& <InputGroup label="cm" name="tamanhoJalecoManual" value={formData.tamanhoJalecoManual} onChange={handleChange} maxLength={4} />}</div></div></div>)}
            {step===4 && (<div className="space-y-5 animate-fadeIn"><InputGroup type="tel" label="WhatsApp *" name="celular" value={formData.celular} onChange={handleChange} maxLength={15} error={errors.celular} placeholder="(11) 90000-0000" /><InputGroup type="email" label="E-mail *" name="email" value={formData.email} onChange={handleChange} maxLength={60} error={errors.email} /><div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-4"><p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Emergência</p><InputGroup label="Falar com" name="recadoCom" value={formData.recadoCom} onChange={handleChange} /><InputGroup label="Telefone Recado" name="celularRecado" value={formData.celularRecado} onChange={handleChange} /></div></div>)}
            {step===5 && (<div className="space-y-5 animate-fadeIn"><div className="flex gap-3 items-end"><InputGroup label="CEP *" name="cep" value={formData.cep} onChange={handleChange} maxLength={9} onBlur={checkCEP} error={errors.cep} />{loadingCep && <span className="text-xs text-[#b26590] font-bold animate-pulse mb-5">...</span>}</div><InputGroup label="Endereço (Rua/Av) *" name="logradouro" value={formData.logradouro} onChange={handleChange} error={errors.logradouro} /><div className="grid grid-cols-[1fr_2fr] gap-4"><InputGroup label="Nº *" name="numero" value={formData.numero} onChange={handleChange} error={errors.numero} /><InputGroup label="Bairro *" name="bairro" value={formData.bairro} onChange={handleChange} error={errors.bairro} /></div><div className="grid grid-cols-2 gap-4"><InputGroup label="Compl." name="complemento" value={formData.complemento} onChange={handleChange} /><SelectGroup label="UF" name="ufEndereco" value={formData.ufEndereco} onChange={handleChange} options={listaUfs} /></div><InputGroup label="Cidade *" name="cidade" value={formData.cidade} onChange={handleChange} error={errors.cidade} /></div>)}
            {step===6 && (<div className="space-y-5 animate-fadeIn"><InputGroup label="Nome Mãe *" name="nomeMae" value={formData.nomeMae} onChange={handleChange} error={errors.nomeMae} /><InputGroup label="Nome Pai" name="nomePai" value={formData.nomePai} onChange={handleChange} /><div className={`border p-5 rounded-2xl mt-4 ${formData.idade && formData.idade < 18 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-100'}`}>{formData.idade && formData.idade < 18 ? <p className="text-red-500 text-xs font-black uppercase mb-3 flex items-center gap-1"><AlertTriangle size={12}/> Menor de idade: Responsável Obrigatório</p> : <p className="text-gray-400 text-xs font-black uppercase mb-3">Responsável Legal (Caso não seja Pai/Mãe)</p>}<InputGroup label="Nome do Responsável" name="responsavelEducando" value={formData.responsavelEducando} onChange={handleChange} error={errors.responsavelEducando} /><div className="grid grid-cols-2 gap-4 mt-3"><InputGroup label="CPF Responsável" name="cpfResponsavel" value={formData.cpfResponsavel} onChange={handleChange} error={errors.cpfResponsavel} /><InputGroup label="Parentesco" name="grauParentesco" value={formData.grauParentesco} onChange={handleChange} placeholder="Avó, Tia..." /></div></div></div>)}
            {step===7 && (<div className="space-y-5 animate-fadeIn"><div className="grid grid-cols-2 gap-4"><SelectGroup label="Pessoas Casa" name="qtdPessoasCasa" value={formData.qtdPessoasCasa} onChange={handleChange} options={qtdOpcoes} /><SelectGroup label="Nº Cômodos" name="qtdComodos" value={formData.qtdComodos} onChange={handleChange} options={qtdOpcoes} /></div><div className="grid grid-cols-[2fr_1fr] gap-4"><SelectGroup label="Tipo de Moradia" name="tipoMoradia" value={formData.tipoMoradia} onChange={handleChange} options={["Própria","Aluguel","Cedida","Invadida","Abrigo"]} />{formData.tipoMoradia==='Aluguel' && <InputGroup label="Valor" name="valorAluguel" value={formData.valorAluguel} onChange={handleChange} />}</div><div className="border-y py-4 my-2 border-gray-100 space-y-4"><div className="grid grid-cols-2 gap-4"><SelectGroup label="Trabalha Hoje?" name="trabalhoFormal" value={formData.trabalhoFormal} onChange={handleChange} options={["Não", "Sim (CLT)", "Sim (Informal/Bico)", "Autônomo"]} /><InputGroup label="Ocupação" name="ocupacaoAtual" value={formData.ocupacaoAtual} onChange={handleChange} disabled={!formData.trabalhoFormal || formData.trabalhoFormal === 'Não'} /></div><InputGroup label="Renda Familiar Total *" name="rendaFamiliarTotal" value={formData.rendaFamiliarTotal} onChange={handleChange} error={errors.rendaFamiliarTotal} placeholder="R$ 0,00" /></div><div className="grid grid-cols-2 gap-4"><SelectGroup label="Recebe Benefício?" name="possuiBeneficio" value={formData.possuiBeneficio} onChange={handleChange} options={["Não","Sim (Bolsa Família)", "Sim (BPC/Loas)", "Outro"]} />{formData.possuiBeneficio?.includes('Sim') && <InputGroup label="Qual / Valor?" name="nomeBeneficio" value={formData.nomeBeneficio} onChange={handleChange} />}</div><div className="mt-2 bg-blue-50/50 p-4 rounded-xl border border-blue-100"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><SelectGroup label="Escolaridade" name="escolaridadeNivel" value={formData.escolaridadeNivel} onChange={handleChange} options={["Fundam. Incompleto", "Fundam. Completo", "Médio Incompleto", "Médio Completo", "Superior"]} /><SelectGroup label="Estuda Hoje?" name="tipoEscola" value={formData.tipoEscola} onChange={handleChange} options={["Não", "Sim (Pública)", "Sim (Particular)"]} /></div></div></div>)}
            {step===8 && (<div className="space-y-6 animate-fadeIn">{checkIsTecnico() && (<div className="bg-amber-50 border-l-4 border-amber-400 p-5 rounded-r-xl shadow-sm animate-pulse-once"><p className="text-xs font-black text-amber-800 uppercase mb-4 flex items-center gap-2"><AlertTriangle size={14}/> Medidas de EPI (Obrigatório para Técnicos)</p><div className="grid grid-cols-2 gap-4"><SelectGroup label="Nº Bota (Calçado)" name="tamanhoCalcado" value={formData.tamanhoCalcado} onChange={handleChange} options={tamanhosCalcado} error={errors.tamanhoCalcado} /><SelectGroup label="Tamanho Luva" name="tamanhoLuva" value={formData.tamanhoLuva} onChange={handleChange} options={tamanhosLuva} error={errors.tamanhoLuva} /></div><div className="mt-3"><SelectGroup label="Usa Óculos?" name="tipoOculos" value={formData.tipoOculos} onChange={handleChange} options={["Não uso","Sim (Grau)","Sim (Descanso/Escuro)"]} error={errors.tipoOculos} /></div></div>)}<div className="space-y-4 pt-2"><div className="grid grid-cols-2 gap-4"><SelectGroup label="Deficiência?" name="deficiencia" value={formData.deficiencia} onChange={handleChange} options={["Não","Sim"]} /><SelectGroup label="Alergia?" name="temAlergia" value={formData.temAlergia} onChange={handleChange} options={["Não","Sim"]} /></div>{formData.deficiencia==='Sim' && <InputGroup label="Qual deficiência?" name="qualDeficiencia" value={formData.qualDeficiencia} onChange={handleChange} autoFocus maxLength={50} />}{formData.temAlergia==='Sim' && <InputGroup label="Alergia a quê?" name="alergia" value={formData.alergia} onChange={handleChange} autoFocus maxLength={50} />}<div className="grid grid-cols-1 md:grid-cols-2 gap-4"><InputGroup label="Problema de Saúde?" name="problemaSaude" value={formData.problemaSaude} onChange={handleChange} maxLength={60} /><InputGroup label="Remédio Controlado?" name="tratamentoMedico" value={formData.tratamentoMedico} onChange={handleChange} maxLength={60} /></div><div className="grid grid-cols-2 gap-4"><SelectGroup label="Vacinas em dia?" name="vacinacaoEmDia" value={formData.vacinacaoEmDia} onChange={handleChange} options={["Sim","Não","Não sei"]} /><InputGroup label="UBS Referência" name="ubsReferencia" value={formData.ubsReferencia} onChange={handleChange} maxLength={40} /></div></div></div>)}
            {step===9 && (<div className="space-y-8 text-center pt-8 animate-fadeIn"><div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-2 text-green-500 border-4 border-green-100 shadow-sm"><CheckCircle size={48} /></div><div><h2 className="text-2xl font-extrabold text-gray-800">Finalizar Pré-Inscrição</h2><p className="text-gray-500 text-sm mt-1">Ao enviar, seus dados serão analisados.</p></div><div className="bg-white text-left p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 text-sm mt-4"><Checkbox label="Autorizo o uso da minha imagem e voz para fins institucionais." name="direitoImagem" checked={formData.direitoImagem} onChange={handleChange} /><Checkbox label="Autorizo a participação em passeios externos." name="permissaoPasseio" checked={formData.permissaoPasseio} onChange={handleChange} /></div><div className="text-left mt-4"><label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 mb-2 block">Observações Finais</label><textarea name="observacao" value={formData.observacao} onChange={handleChange} className="w-full p-4 border border-gray-200 rounded-2xl bg-gray-50 outline-none focus:border-[#b26590] text-sm resize-none transition-all" placeholder="Informação adicional relevante..." rows="3" maxLength={200}></textarea></div></div>)}
        </div>

        {/* RODAPÉ */}
        <div className="pt-6 border-t border-gray-100 flex justify-between items-center shrink-0">
          {step > 1 ? (<button onClick={() => setStep(step - 1)} className="flex items-center gap-2 text-gray-400 font-extrabold text-xs uppercase hover:text-gray-600 px-4 py-3 transition-colors"><ArrowLeft size={16} /> Voltar</button>) : (<button onClick={() => navigate('/')} className="text-red-400 font-extrabold text-xs uppercase hover:text-red-600 px-4 py-3 transition-colors">Cancelar</button>)}
          <button onClick={step < totalSteps ? handleNext : handleSubmit} disabled={isSaving || (step===1 && (!formData.periodo || !formData.nomeCurso))} className={`px-8 py-3.5 rounded-2xl font-bold text-white shadow-xl flex items-center gap-3 active:scale-95 transition-transform ${step < totalSteps ? 'bg-[#1f2937] hover:bg-black' : 'bg-[#e67a41] hover:bg-[#d65f24]'} ${step===1 && (!formData.periodo || !formData.nomeCurso) ? 'opacity-50 cursor-not-allowed':''}`}>{isSaving ? 'Enviando...' : (step < totalSteps ? 'Próximo' : 'FINALIZAR')} {!isSaving && (step < totalSteps ? <ArrowRight size={18} /> : <CheckCircle size={18} />)}</button>
        </div>
      </div>
    </div>
  );
}

// SUBCOMPONENTES
function InputGroup({ label, name, value, onChange, type="text", placeholder, autoFocus, maxLength, disabled, error, onBlur, className }) { return (<div className={`w-full ${className}`}><label className={`text-[10px] font-extrabold uppercase ml-1 block mb-1.5 transition-colors ${error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label><input type={type} name={name} value={value} onChange={onChange} onBlur={onBlur} placeholder={placeholder} autoFocus={autoFocus} maxLength={maxLength} disabled={disabled} className={`w-full p-4 bg-gray-50 border-2 rounded-2xl text-sm font-bold text-gray-800 outline-none transition-all placeholder:text-gray-300 disabled:opacity-50 disabled:bg-gray-100 ${error ? 'border-red-200 bg-red-50 focus:border-red-500' : 'border-transparent focus:bg-white focus:border-[#b26590]/30'}`} /></div>); }
function SelectGroup({ label, name, value, onChange, options = [], isDark=false, error, disabled }) { return (<div className={`w-full relative group ${disabled?'opacity-50':''}`}><label className={`text-[10px] font-extrabold uppercase ml-1 block mb-1.5 ${isDark ? 'text-white/70' : error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label><div className="relative"><select name={name} value={value} onChange={onChange} disabled={disabled} className={`w-full p-4 border-2 rounded-2xl text-sm font-bold outline-none appearance-none cursor-pointer transition-all ${isDark ? 'bg-white/10 border-white/20 text-white focus:bg-white/20' : error ? 'bg-red-50 border-red-200 text-red-900' : 'bg-gray-50 border-transparent text-gray-800 focus:bg-white focus:border-[#b26590]/30'}`}><option value="" className={isDark?"text-gray-400":""}>Selecione...</option>{options.map((o) => (<option key={o} value={o} className="text-gray-800 font-medium">{o}</option>))}</select><div className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-white' : 'text-gray-400'}`}><ChevronDown size={18}/></div></div></div>); }
function Checkbox({ label, name, checked, onChange }) { return (<label className="flex items-center gap-3 cursor-pointer group p-3 hover:bg-gray-50 rounded-xl transition-colors border border-transparent hover:border-gray-200"><div className={`w-5 h-5 shrink-0 rounded flex items-center justify-center transition-colors border-2 ${checked ? 'bg-[#b26590] border-[#b26590]' : 'border-gray-300 group-hover:border-gray-400'}`}>{checked && <CheckCircle size={14} className="text-white"/>}</div><input type="checkbox" name={name} checked={checked} onChange={onChange} className="hidden" /><span className="text-xs font-bold text-gray-600 group-hover:text-gray-900 select-none">{label}</span></label>); }