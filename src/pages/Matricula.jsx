import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ArrowRight, CheckCircle, AlertTriangle, 
  Camera, Trash2, ChevronDown, Upload, Maximize2, Move, ZoomIn 
} from 'lucide-react';

// --- CONEXÃO COM O FIREBASE ---
import { db } from '../services/firebaseConnection';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Matricula() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const totalSteps = 9; 
  const [isSaving, setIsSaving] = useState(false);

  // --- ESTADOS DA CÂMERA E EDITOR ---
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);

  // Estado do Editor de Foto (Crop/Resize)
  const [editor, setEditor] = useState({ 
    isOpen: false, 
    imgSrc: null, 
    zoom: 1, 
    pan: { x: 0, y: 0 },
    dragStart: null 
  });
  
  // Ref para imagem dentro do editor
  const editorImgRef = useRef(null); 

  // Controle do Modal (Aviso)
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  
  // Estado de Erros (Para pintar de vermelho)
  const [errors, setErrors] = useState({});

  const closeModal = () => setModal({ ...modal, isOpen: false });
  const showModal = (type, title, message) => setModal({ isOpen: true, type, title, message });

  // --- DADOS DA FICHA COMPLETA (SEM CORTES) ---
  const [formData, setFormData] = useState({
    // Curso e Turno
    nomeCurso: '', 
    periodo: '', 
    cursoSecundario: '',
    
    // Dados Pessoais
    fotoPerfil: '', 
    nomeCompleto: '', 
    cpf: '', 
    nis: '', 
    rg: '', 
    orgaoExpeditor: '', 
    ufRg: '',
    dataNascimento: '', 
    idade: '', 
    nacionalidade: 'Brasileira', 
    naturalidade: '', 
    estadoNascimento: '',
    sexo: '', 
    racaCor: '', 
    estadoCivil: '', 
    temFilhos: '', 
    quantosFilhos: '',
    
    // Medidas e Uniforme
    tamanhoCamiseta: '', 
    tamanhoJaleco: '', 
    tamanhoJalecoManual: '',
    
    // EPIs (Só se for técnico)
    tamanhoLuva: '', 
    tamanhoCalcado: '', 
    tipoOculos: '', 
    
    // Contato e Endereço
    email: '', 
    telefone: '', 
    celular: '', 
    celularRecado: '', 
    recadoCom: '',
    cep: '', 
    logradouro: '', 
    numero: '', 
    complemento: '', 
    bairro: '', 
    cidade: '', 
    ufEndereco: '', 
    pontoReferencia: '',
    
    // Família
    nomePai: '', 
    nomeMae: '', 
    responsavelEducando: '', 
    grauParentesco: '', 
    ocupacaoResponsavel: '', 
    cpfResponsavel: '',
    
    // Sócio-Econômico
    qtdPessoasCasa: '', 
    qtdComodos: '', 
    tipoMoradia: '', 
    valorAluguel: '', 
    temBanheiro: '', 
    saneamento: '', 
    rendaFamiliarTotal: '', 
    possuiBeneficio: '', 
    nomeBeneficio: '', 
    valorBeneficio: '', 
    
    // Histórico e Trabalho
    tipoEscola: '', 
    escolaridadeNivel: '', 
    nomeEscola: '', 
    trabalhoFormal: '', 
    ocupacaoAtual: '', 
    fezCursoCedesp: '', 
    cursoCedespQual: '', 
    cursoCedespAno: '',
    
    // Saúde e Termos
    deficiencia: '', 
    qualDeficiencia: '', 
    temAlergia: '', 
    alergia: '', 
    problemaSaude: '', 
    tratamentoMedico: '', 
    ubsReferencia: '', 
    vacinacaoEmDia: '',
    direitoImagem: false, 
    permissaoPasseio: false, 
    observacao: ''
  });

  // --- LISTAS DE DADOS ---
  const cursosDisponiveis = [
    "Auxiliar Administrativo", 
    "Criação de Páginas Web", 
    "Operador de Microcomputador",
    "Mecânica de Motor Ciclo Otto", 
    "Mecânica de Suspensão, Direção e Freios",
    "Eletricista Instalador com Automação Residencial", 
    "Comandos Elétricos e CLP"
  ];
  
  const listaUfs = ["SP", "RJ", "MG", "ES", "PR", "SC", "RS", "MS", "MT", "GO", "DF", "BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA", "TO", "PA", "AP", "RR", "AM", "AC", "RO"];
  const cidadesPrincipais = ["São Paulo", "Guarulhos", "Osasco", "Santo André", "São Bernardo do Campo", "Diadema", "Mauá", "Taboão da Serra", "Embu das Artes", "Itapecerica da Serra"];
  const tamanhosJalecoList = ["P", "M", "G", "GG", "G1", "G2", "G3", "Tamanho Especial"];
  const tamanhosRoupa = ["PP", "P", "M", "G", "GG", "G1", "G2"];
  const tamanhosLuva = ["P", "M", "G"];
  const tamanhosCalcado = Array.from({length: 14}, (_, i) => String(i + 33)); // 33 ao 46
  const qtdOpcoes = Array.from({length: 10}, (_, i) => String(i + 1)).concat(["Mais de 10"]);

  // --- LÓGICA DE CÂMERA ---
  const startCamera = async () => {
    setIsCameraOpen(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
    } catch (err) {
      alert("Erro ao acessar câmera. Verifique as permissões ou use upload de arquivo.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (stream) stream.getTracks().forEach(track => track.stop());
    setStream(null);
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if(!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const rawBase64 = canvas.toDataURL("image/jpeg"); 
    
    stopCamera();
    openEditor(rawBase64); // Envia para o modal de ajuste
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
         openEditor(reader.result); // Envia para o modal de ajuste
      };
      reader.readAsDataURL(file);
    }
  };

  // --- LÓGICA DO EDITOR (CROP/RESIZE) ---
  const openEditor = (imgSrc) => {
    setEditor({ isOpen: true, imgSrc, zoom: 1, pan: { x: 0, y: 0 }, dragStart: null });
  };

  const closeEditor = () => {
    setEditor({ ...editor, isOpen: false, imgSrc: null });
  };

  // Funções de Arrastar (Mouse e Touch)
  const handlePointerDown = (e) => {
    e.preventDefault(); 
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setEditor(prev => ({ ...prev, dragStart: { x: clientX - prev.pan.x, y: clientY - prev.pan.y } }));
  };

  const handlePointerMove = (e) => {
    if (!editor.dragStart) return;
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    setEditor(prev => ({ 
        ...prev, 
        pan: { 
            x: clientX - prev.dragStart.x, 
            y: clientY - prev.dragStart.y 
        } 
    }));
  };

  const handlePointerUp = () => {
    setEditor(prev => ({ ...prev, dragStart: null }));
  };

  const saveEditedPhoto = () => {
    const img = editorImgRef.current;
    if(!img) return;

    // Tamanho final fixo (3x4 de qualidade: 600x800px)
    const finalW = 600;
    const finalH = 800;

    const canvas = document.createElement('canvas');
    canvas.width = finalW;
    canvas.height = finalH;
    const ctx = canvas.getContext('2d');
    
    // Fundo Branco (para caso a foto não cubra tudo)
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0,0, finalW, finalH);

    // Cálculos de Proporção e Corte
    const viewBoxW = 240; // Largura do editor na tela
    const scaleFactor = finalW / viewBoxW; // Fator de escala da tela para o canvas

    const drawX = editor.pan.x * scaleFactor + (finalW / 2) - ((img.naturalWidth * editor.zoom * scaleFactor) / 2);
    const drawY = editor.pan.y * scaleFactor + (finalH / 2) - ((img.naturalHeight * editor.zoom * scaleFactor) / 2);
    const drawW = img.naturalWidth * editor.zoom * scaleFactor;
    const drawH = img.naturalHeight * editor.zoom * scaleFactor;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const resultBase64 = canvas.toDataURL("image/jpeg", 0.85); 
    setFormData(prev => ({ ...prev, fotoPerfil: resultBase64 }));
    closeEditor();
  };

  // --- VALIDAÇÃO DE IDADE ---
  const validateAge = (dataNasc) => {
    if (!dataNasc) return { valid: false, msg: "Data obrigatória" };
    const hoje = new Date();
    const nascimento = new Date(dataNasc);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const mes = hoje.getMonth() - nascimento.getMonth();
    if (mes < 0 || (mes === 0 && hoje.getDate() < nascimento.getDate())) idade--;

    if (idade < 15) return { valid: false, msg: `Você tem ${idade} anos. A idade mínima permitida é 15 anos.` };
    if (idade > 59) return { valid: false, msg: `Você tem ${idade} anos. A idade máxima permitida é 59 anos.` };
    return { valid: true, idade: idade };
  };

  // --- HANDLER GERAL ---
  const handleChange = (e) => {
    let { name, value, type, checked } = e.target;
    if (type === 'file') return;
    if (type === 'checkbox') return setFormData(prev => ({ ...prev, [name]: checked }));
    
    // Limpa erro visual ao digitar
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));

    // Máscaras automáticas
    if (name === 'cpf' || name === 'cpfResponsavel') value = value.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').slice(0, 14);
    if (['telefone', 'celular', 'celularRecado'].includes(name)) value = value.replace(/\D/g, '').replace(/^(\d{2})(\d)/g, '($1) $2').replace(/(\d)(\d{4})$/, '$1-$2').slice(0, 15);
    if (name === 'cep') value = value.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').slice(0, 9);
    if (['rendaFamiliarTotal', 'valorAluguel', 'valorBeneficio'].includes(name)) value = 'R$ ' + (value.replace(/\D/g, '') / 100).toFixed(2).replace('.', ',').replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.');

    if (name === 'dataNascimento') {
        const check = validateAge(value);
        setFormData(prev => ({ ...prev, [name]: value, idade: check.valid ? check.idade : 'Inválida' }));
        if(!check.valid) setErrors(prev => ({...prev, dataNascimento: true})); 
    } else {
        setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const checkIsTecnico = () => {
    const tecnicos = ["Mecânica de Motor Ciclo Otto", "Mecânica de Suspensão, Direção e Freios", "Eletricista Instalador com Automação Residencial", "Comandos Elétricos e CLP"];
    return tecnicos.includes(formData.nomeCurso) || tecnicos.includes(formData.cursoSecundario);
  };

  // --- VALIDAÇÃO POR ETAPA ---
  const validateStep = () => {
    const d = formData;
    let newErrors = {};
    let isValid = true;
    const req = (f) => { if(!d[f]) { newErrors[f] = true; isValid = false; } };

    if (step === 1) { 
        req('nomeCurso'); 
        req('periodo'); 
        req('nomeCompleto'); 
    }
    if (step === 2) { 
        req('cpf'); req('rg'); req('dataNascimento');
        if(d.dataNascimento) {
            const ageCheck = validateAge(d.dataNascimento);
            if(!ageCheck.valid) { 
                showModal('error', 'Idade Não Permitida', ageCheck.msg); 
                newErrors['dataNascimento'] = true; 
                isValid = false; 
            }
        }
    }
    if (step === 3) { 
        req('sexo'); req('racaCor'); req('tamanhoCamiseta'); req('tamanhoJaleco'); 
        if (d.tamanhoJaleco === "Tamanho Especial" && !d.tamanhoJalecoManual) { 
            newErrors['tamanhoJalecoManual'] = true; isValid = false; 
        }
    }
    if (step === 4) req('celular');
    if (step === 5) { req('cep'); req('logradouro'); req('numero'); req('bairro'); req('cidade'); }
    if (step === 6) {
        if (d.idade && d.idade < 18) {
            if (!d.responsavelEducando || !d.cpfResponsavel) {
                showModal('error', 'Menor de 18 Anos', 'Os dados do Responsável são obrigatórios.'); 
                isValid = false; 
            }
        }
    }
    if (step === 8) {
        if (checkIsTecnico()) { 
            req('tamanhoCalcado'); req('tamanhoLuva'); req('tipoOculos'); 
            if(!d.tamanhoCalcado || !d.tamanhoLuva) showModal('error','Medidas EPI', 'Medidas de EPI são obrigatórias para cursos técnicos.'); 
        }
    }

    setErrors(newErrors);
    if (!isValid && Object.keys(newErrors).length > 0 && !modal.isOpen) showModal('error', 'Preencha os Campos', 'Verifique os itens marcados em vermelho.');
    return isValid;
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setIsSaving(true);
    try {
        await addDoc(collection(db, "alunos"), { 
            ...formData, 
            cursoPrincipal: formData.nomeCurso, 
            periodoCurso: formData.periodo, 
            status: "PENDENTE", 
            dataCriacao: serverTimestamp() 
        });
        showModal('success', 'Pré-Matrícula Recebida!', 'Seus dados foram enviados para nossa secretaria.');
    } catch (e) { 
        console.log(e);
        showModal('error', 'Erro ao Salvar', 'Houve uma falha na conexão. Tente novamente.'); 
    } finally { setIsSaving(false); }
  };

  const handleModalClose = () => { closeModal(); if (modal.type === 'success') navigate('/'); };
  const stepTitles = ["", "Curso", "Pessoal", "Perfil", "Contatos", "Endereço", "Família", "Sócio-Econ.", "Saúde", "Confirmação"];

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex flex-col items-center py-8 px-4 font-sans text-gray-800">
      
      {/* --- MODAL DE ALERTA --- */}
      {modal.isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl">
             <div className={`mx-auto mb-4 w-12 h-12 rounded-full flex items-center justify-center ${modal.type === 'error'?'bg-red-100 text-red-500':'bg-green-100 text-green-500'}`}>{modal.type==='error'?<AlertTriangle/>:<CheckCircle/>}</div>
             <h3 className="text-lg font-bold mb-2">{modal.title}</h3>
             <p className="text-sm text-gray-500 mb-5">{modal.message}</p>
             <button onClick={handleModalClose} className="bg-gray-800 text-white w-full py-3 rounded-xl font-bold text-sm hover:bg-black">OK</button>
          </div>
        </div>
      )}

      {/* --- EDITOR DE FOTO (MODAL) --- */}
      {editor.isOpen && (
          <div className="fixed inset-0 z-[80] bg-black flex flex-col items-center justify-center p-4" 
               onTouchMove={(e) => e.preventDefault()} 
          >
              <h3 className="text-white font-bold mb-4 flex items-center gap-2"><Maximize2 size={18}/> Ajuste a Foto</h3>
              <p className="text-white/60 text-xs mb-4">Use os dedos ou mouse para arrastar e enquadrar.</p>
              
              <div className="relative overflow-hidden bg-gray-900 border-2 border-white/20 shadow-2xl" 
                   style={{ width: '240px', height: '320px', cursor: editor.dragStart ? 'grabbing' : 'grab', touchAction: 'none' }}
                   onMouseDown={handlePointerDown} onMouseMove={handlePointerMove} onMouseUp={handlePointerUp} onMouseLeave={handlePointerUp}
                   onTouchStart={handlePointerDown} onTouchMove={handlePointerMove} onTouchEnd={handlePointerUp}
              >
                  {/* Imagem movível */}
                  {editor.imgSrc && (
                      <img 
                          ref={editorImgRef}
                          src={editor.imgSrc} 
                          alt="Editando"
                          draggable={false}
                          style={{
                              transform: `translate(-50%, -50%) translate(${editor.pan.x}px, ${editor.pan.y}px) scale(${editor.zoom})`,
                              transformOrigin: 'center',
                              position: 'absolute',
                              top: '50%', left: '50%',
                              height: '100%', maxWidth: 'none', maxHeight: 'none' 
                          }}
                      />
                  )}
                  {/* Guias 3x4 */}
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-30 z-10">
                       <div className="border-r border-b border-white"></div><div className="border-r border-b border-white"></div><div className="border-b border-white"></div>
                       <div className="border-r border-b border-white"></div><div className="border-r border-b border-white"></div><div className="border-b border-white"></div>
                  </div>
              </div>
              
              <div className="w-full max-w-[240px] mt-6 mb-4">
                  <div className="flex justify-between text-white text-xs font-bold mb-2">
                      <span className="flex items-center gap-1"><ZoomIn size={14}/> Zoom</span>
                      <span>{Math.round(editor.zoom * 100)}%</span>
                  </div>
                  <input type="range" min="1" max="3" step="0.1" value={editor.zoom} onChange={(e) => setEditor({...editor, zoom: parseFloat(e.target.value)})} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-[#b26590]" />
              </div>

              <div className="flex gap-4 w-full max-w-[240px]">
                  <button onClick={closeEditor} className="flex-1 py-3 bg-gray-800 text-white rounded-xl font-bold text-xs uppercase">Cancelar</button>
                  <button onClick={saveEditedPhoto} className="flex-1 py-3 bg-white text-black rounded-xl font-bold text-xs uppercase shadow-lg">Confirmar</button>
              </div>
          </div>
      )}

      {/* --- CÂMERA FULLSCREEN --- */}
      {isCameraOpen && !editor.isOpen && (
         <div className="fixed inset-0 bg-black z-60 flex flex-col items-center justify-center p-4">
            <h3 className="text-white font-bold mb-6">Centralize seu Rosto</h3>
            <div className="relative w-full max-w-sm aspect-[3/4] bg-gray-900 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform -scale-x-100"></video>
            </div>
            <div className="flex gap-4 mt-8 w-full max-w-sm">
                <button onClick={stopCamera} className="flex-1 py-4 rounded-xl bg-gray-800 text-white font-bold uppercase tracking-wider text-xs">Cancelar</button>
                <button onClick={capturePhoto} className="flex-1 py-4 rounded-xl bg-white text-black font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2">Capturar <Camera size={16}/></button>
            </div>
         </div>
      )}

      {/* --- CARD PRINCIPAL --- */}
      <div className="w-full max-w-2xl bg-white p-6 md:p-10 rounded-[32px] shadow-lg border border-white/60 relative flex flex-col h-auto mb-10 animate-fadeIn">
        <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-black tracking-widest text-[#b26590] uppercase bg-[#b26590]/10 px-3 py-1.5 rounded-full">Etapa {step}/{totalSteps}</span>
                <div className="hidden sm:block w-40 h-1.5 bg-gray-100 rounded-full"><div className="bg-[#b26590] h-full rounded-full transition-all duration-500" style={{width: `${(step/totalSteps)*100}%`}}></div></div>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#111827]">{stepTitles[step]}</h1>
        </div>

        <div className="space-y-6">
          
          {/* === ETAPA 1: CURSO & FOTO === */}
          {step === 1 && (
            <div className="space-y-8 animate-fadeIn">
               {/* Cartão do Curso - Com input Branco (CORRIGIDO) */}
               <div className="bg-[#b26590] p-6 rounded-3xl text-white shadow-xl shadow-pink-900/10">
                  <label className="text-xs font-bold text-white/80 uppercase mb-2 block tracking-widest">Selecione o Curso Principal</label>
                  {/* FIX DO SELECT: Fundo Branco, Texto Escuro */}
                  <div className="relative">
                      <select 
                        name="nomeCurso" 
                        value={formData.nomeCurso} 
                        onChange={handleChange} 
                        className={`w-full p-4 rounded-xl text-sm font-bold outline-none appearance-none cursor-pointer border-0 bg-white text-gray-900 shadow-md ${errors.nomeCurso ? 'border-2 border-red-300' : ''}`}
                      >
                          <option value="">Clique para selecionar...</option>
                          {cursosDisponiveis.map(o=><option key={o} value={o} className="text-gray-900">{o}</option>)}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500"><ChevronDown size={18}/></div>
                  </div>

                  <div className="mt-6">
                     <label className="text-xs font-bold text-white/80 uppercase mb-2 block tracking-widest">Turno de Preferência</label>
                     <div className="flex gap-3">
                        {["Manhã", "Tarde"].map(t => (
                            <button key={t} onClick={()=>setFormData({...formData, periodo: t})} className={`flex-1 py-3 rounded-xl text-sm font-bold border-2 transition-all ${formData.periodo===t ? 'bg-white text-[#b26590] border-white shadow-md' : 'border-white/30 text-white/70 hover:bg-white/10'}`}>
                                {t}
                            </button>
                        ))}
                     </div>
                  </div>
               </div>

               {/* Área da Foto - Nova Funcionalidade */}
               <div className="border-2 border-dashed border-gray-200 rounded-3xl p-6 flex flex-col items-center bg-gray-50/50 hover:bg-gray-50 transition-colors">
                  <div className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4">Sua Foto de Perfil (3x4)</div>
                  {formData.fotoPerfil ? (
                      <div className="relative group animate-fadeIn">
                          <img src={formData.fotoPerfil} className="w-32 h-40 object-cover border-4 border-white shadow-md rounded-2xl mb-3" alt="Perfil" />
                          <button onClick={() => setFormData({...formData, fotoPerfil: ''})} className="absolute -bottom-2 -right-2 bg-red-500 text-white p-2 rounded-full shadow-lg hover:bg-red-600 transition-colors"><Trash2 size={16}/></button>
                      </div>
                  ) : (
                      <div className="flex flex-col w-full sm:flex-row gap-3">
                          <button onClick={startCamera} className="flex-1 py-3 bg-[#e67a41] text-white rounded-xl font-bold text-sm shadow-md hover:bg-[#cf6d39] flex items-center justify-center gap-2 transition-transform active:scale-95">
                              <Camera size={18}/> Tirar Agora
                          </button>
                          <label className="flex-1 py-3 bg-white border border-gray-200 text-gray-600 rounded-xl font-bold text-sm shadow-sm cursor-pointer flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors">
                              <Upload size={18}/> Enviar Arquivo
                              <input type="file" onChange={handlePhotoUpload} accept="image/*" className="hidden" />
                          </label>
                      </div>
                  )}
                  {!formData.fotoPerfil && <p className="text-[10px] text-gray-400 mt-2 font-medium">Use foto clara e sem acessórios.</p>}
               </div>
               
               <InputGroup label="Seu Nome Completo (Sem abreviar)" name="nomeCompleto" value={formData.nomeCompleto} onChange={handleChange} error={errors.nomeCompleto} autoFocus />
            </div>
          )}

          {/* === ETAPA 2: DADOS PESSOAIS === */}
          {step === 2 && (
            <div className="space-y-5 animate-fadeIn">
               <div className="grid grid-cols-2 gap-4">
                   <InputGroup label="CPF" name="cpf" value={formData.cpf} onChange={handleChange} maxLength={14} error={errors.cpf} />
                   <InputGroup label="RG" name="rg" value={formData.rg} onChange={handleChange} error={errors.rg} />
               </div>
               <div className="grid grid-cols-2 gap-4">
                   <InputGroup label="Orgão Exp." name="orgaoExpeditor" value={formData.orgaoExpeditor} onChange={handleChange} placeholder="Ex: SSP"/>
                   <SelectGroup label="UF RG" name="ufRg" value={formData.ufRg} onChange={handleChange} options={listaUfs} />
               </div>
               <div className="grid grid-cols-[1.5fr_1fr] gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                   <InputGroup type="date" label="Data Nascimento" name="dataNascimento" value={formData.dataNascimento} onChange={handleChange} error={errors.dataNascimento} />
                   <div>
                       <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 block">Idade</label>
                       <div className={`w-full py-4 text-center rounded-2xl font-bold text-sm border-2 ${errors.dataNascimento ? 'bg-red-50 text-red-500 border-red-100' : 'bg-white text-gray-600 border-gray-200'}`}>
                           {formData.idade || '-'}
                       </div>
                   </div>
               </div>
               <InputGroup label="Naturalidade (Cidade onde nasceu)" name="naturalidade" value={formData.naturalidade} onChange={handleChange} list="cidadesSP" />
               <datalist id="cidadesSP">{cidadesPrincipais.map(c=><option key={c} value={c}/>)}</datalist>
               <div className="grid grid-cols-2 gap-4">
                   <SelectGroup label="UF Nasc." name="estadoNascimento" value={formData.estadoNascimento} onChange={handleChange} options={listaUfs} />
                   <InputGroup label="NIS (Se possuir)" name="nis" value={formData.nis} onChange={handleChange} />
               </div>
            </div>
          )}

          {/* === ETAPA 3: PERFIL === */}
          {step === 3 && (
            <div className="space-y-5 animate-fadeIn">
                <div className="grid grid-cols-2 gap-4">
                    <SelectGroup label="Gênero" name="sexo" value={formData.sexo} onChange={handleChange} options={["Masculino", "Feminino"]} error={errors.sexo} />
                    <SelectGroup label="Raça/Cor" name="racaCor" value={formData.racaCor} onChange={handleChange} options={["Branca", "Preta", "Parda", "Amarela", "Indígena"]} error={errors.racaCor} />
                </div>
                <SelectGroup label="Nacionalidade" name="nacionalidade" value={formData.nacionalidade} onChange={handleChange} options={["Brasileira", "Outra"]} />
                <SelectGroup label="Estado Civil" name="estadoCivil" value={formData.estadoCivil} onChange={handleChange} options={["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)", "União Estável"]} />
                
                <div className="border-t border-gray-100 pt-4 mt-2">
                    <SelectGroup label="Tem Filhos?" name="temFilhos" value={formData.temFilhos} onChange={handleChange} options={["Não", "Sim"]} />
                    {formData.temFilhos === 'Sim' && <div className="mt-3"><SelectGroup label="Quantos?" name="quantosFilhos" value={formData.quantosFilhos} onChange={handleChange} options={qtdOpcoes} /></div>}
                </div>
                
                <div className="bg-[#fffbf0] p-5 rounded-2xl border border-[#fde68a] mt-2">
                    <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-3">Medidas do Uniforme</p>
                    <div className="grid grid-cols-2 gap-4">
                        <SelectGroup label="Tam. Camiseta" name="tamanhoCamiseta" value={formData.tamanhoCamiseta} onChange={handleChange} options={tamanhosRoupa} error={errors.tamanhoCamiseta} />
                        <SelectGroup label="Tam. Jaleco" name="tamanhoJaleco" value={formData.tamanhoJaleco} onChange={handleChange} options={tamanhosJalecoList} error={errors.tamanhoJaleco} />
                    </div>
                    {formData.tamanhoJaleco === 'Tamanho Especial' && (
                        <div className="mt-3">
                            <InputGroup label="Especifique o Tamanho" name="tamanhoJalecoManual" value={formData.tamanhoJalecoManual} onChange={handleChange} placeholder="Ex: 58..." error={errors.tamanhoJalecoManual}/>
                        </div>
                    )}
                </div>
            </div>
          )}

          {/* === ETAPA 4: CONTATO === */}
          {step === 4 && (
             <div className="space-y-5 animate-fadeIn">
                 <InputGroup type="tel" label="Celular Principal (WhatsApp)*" name="celular" value={formData.celular} onChange={handleChange} placeholder="(11) 9..." error={errors.celular} />
                 <InputGroup type="email" label="Seu Melhor E-mail" name="email" value={formData.email} onChange={handleChange} />
                 <div className="h-px bg-gray-100 my-2"></div>
                 <InputGroup label="Telefone de Recado" name="celularRecado" value={formData.celularRecado} onChange={handleChange} />
                 <InputGroup label="Falar com quem? (Recado)" name="recadoCom" value={formData.recadoCom} onChange={handleChange} />
             </div>
          )}

          {/* === ETAPA 5: ENDEREÇO === */}
          {step === 5 && (
            <div className="space-y-5 animate-fadeIn">
                <InputGroup label="CEP" name="cep" value={formData.cep} onChange={handleChange} maxLength={9} error={errors.cep} />
                <InputGroup label="Endereço (Rua/Av.)" name="logradouro" value={formData.logradouro} onChange={handleChange} error={errors.logradouro} />
                <div className="grid grid-cols-[1fr_2fr] gap-3">
                    <InputGroup label="Nº" name="numero" value={formData.numero} onChange={handleChange} error={errors.numero} />
                    <InputGroup label="Bairro" name="bairro" value={formData.bairro} onChange={handleChange} error={errors.bairro} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <InputGroup label="Complemento" name="complemento" value={formData.complemento} onChange={handleChange} placeholder="Apto..." />
                    <SelectGroup label="UF" name="ufEndereco" value={formData.ufEndereco} onChange={handleChange} options={listaUfs} />
                </div>
                <InputGroup label="Cidade" name="cidade" value={formData.cidade} onChange={handleChange} error={errors.cidade} />
            </div>
          )}

          {/* === ETAPA 6: FAMÍLIA === */}
          {step === 6 && (
            <div className="space-y-5 animate-fadeIn">
                <h3 className="font-bold text-gray-700 text-sm uppercase border-b pb-2">Filiação</h3>
                <InputGroup label="Nome da Mãe" name="nomeMae" value={formData.nomeMae} onChange={handleChange} error={errors.nomeMae} />
                <InputGroup label="Nome do Pai" name="nomePai" value={formData.nomePai} onChange={handleChange} placeholder="Opcional" />
                
                <div className="bg-gray-50 border border-gray-200 p-5 rounded-3xl mt-2">
                    <div className="flex items-center gap-2 mb-3">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                        <p className="text-xs font-bold text-gray-600 uppercase tracking-widest">Responsável (Se menor de 18)</p>
                    </div>
                    <InputGroup label="Nome do Responsável" name="responsavelEducando" value={formData.responsavelEducando} onChange={handleChange} />
                    <div className="grid grid-cols-2 gap-3 mt-3">
                        <InputGroup label="CPF Responsável" name="cpfResponsavel" value={formData.cpfResponsavel} onChange={handleChange} maxLength={14} />
                        <InputGroup label="Parentesco" name="grauParentesco" value={formData.grauParentesco} onChange={handleChange} placeholder="Mãe, Pai..." />
                    </div>
                </div>
            </div>
          )}

          {/* === ETAPA 7: SÓCIO-ECONÔMICO === */}
          {step === 7 && (
            <div className="space-y-5 animate-fadeIn">
                <div className="grid grid-cols-2 gap-4">
                    <SelectGroup label="Pessoas na casa" name="qtdPessoasCasa" value={formData.qtdPessoasCasa} onChange={handleChange} options={qtdOpcoes} />
                    <SelectGroup label="Cômodos" name="qtdComodos" value={formData.qtdComodos} onChange={handleChange} options={qtdOpcoes} />
                </div>
                <SelectGroup label="Tipo Moradia" name="tipoMoradia" value={formData.tipoMoradia} onChange={handleChange} options={["Própria", "Aluguel", "Cedida", "Outros"]} />
                {formData.tipoMoradia === 'Aluguel' && <InputGroup label="Valor do Aluguel" name="valorAluguel" value={formData.valorAluguel} onChange={handleChange} />}
                
                <div className="grid grid-cols-2 gap-4 border-t pt-4">
                    <SelectGroup label="Tem Banheiro?" name="temBanheiro" value={formData.temBanheiro} onChange={handleChange} options={["Sim", "Não"]} />
                    <SelectGroup label="Saneamento?" name="saneamento" value={formData.saneamento} onChange={handleChange} options={["Sim", "Não"]} />
                </div>
                <InputGroup label="Renda Familiar Total" name="rendaFamiliarTotal" value={formData.rendaFamiliarTotal} onChange={handleChange} />
                
                <div className="bg-[#f0f9ff] p-4 rounded-xl border border-blue-100 mt-2">
                    <SelectGroup label="Recebe Benefício?" name="possuiBeneficio" value={formData.possuiBeneficio} onChange={handleChange} options={["Sim", "Não"]} />
                    {formData.possuiBeneficio === 'Sim' && <div className="grid grid-cols-2 gap-3 mt-3">
                        <InputGroup label="Nome Benefício" name="nomeBeneficio" value={formData.nomeBeneficio} onChange={handleChange} />
                        <InputGroup label="Valor" name="valorBeneficio" value={formData.valorBeneficio} onChange={handleChange} />
                    </div>}
                </div>
                
                <div className="border-t pt-4 mt-2 space-y-3">
                    <h4 className="font-bold text-gray-700 text-xs uppercase">Escolaridade & Trabalho</h4>
                    <SelectGroup label="Estuda Atualmente?" name="tipoEscola" value={formData.tipoEscola} onChange={handleChange} options={["Sim (Pública)", "Sim (Particular)", "Não estuda mais"]} />
                    <SelectGroup label="Trabalha Atualmente?" name="trabalhoFormal" value={formData.trabalhoFormal} onChange={handleChange} options={["Sim (Carteira)", "Sim (Informal)", "Não"]} />
                </div>
            </div>
          )}

          {/* === ETAPA 8: SAÚDE === */}
          {step === 8 && (
             <div className="space-y-6 animate-fadeIn">
                 {/* Opção Reserva */}
                 <div className="bg-gray-50 border-2 border-dashed border-gray-200 p-4 rounded-xl">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">2ª Opção de Curso (Reserva)</label>
                    <SelectGroup name="cursoSecundario" value={formData.cursoSecundario} onChange={handleChange} options={cursosDisponiveis} error={errors.cursoSecundario} />
                 </div>

                 {/* Alerta EPI */}
                 {checkIsTecnico() && (
                    <div className="bg-amber-50 border-l-4 border-amber-400 p-5 rounded-r-xl shadow-sm">
                        <p className="text-xs font-bold text-amber-800 uppercase mb-4 ml-1 flex items-center gap-2"><AlertTriangle size={14}/> Medidas de EPI Obrigatórias</p>
                        <div className="grid grid-cols-2 gap-4">
                            <SelectGroup label="Nº Bota (Calçado)" name="tamanhoCalcado" value={formData.tamanhoCalcado} onChange={handleChange} options={tamanhosCalcado} error={errors.tamanhoCalcado} />
                            <SelectGroup label="Tam. Luva" name="tamanhoLuva" value={formData.tamanhoLuva} onChange={handleChange} options={tamanhosLuva} error={errors.tamanhoLuva} />
                        </div>
                        <div className="mt-3">
                            <SelectGroup label="Usa Óculos?" name="tipoOculos" value={formData.tipoOculos} onChange={handleChange} options={["Não uso", "Sim (Grau)", "Sim (Descanso)"]} error={errors.tipoOculos} />
                        </div>
                    </div>
                 )}

                 {/* Detalhes Saúde */}
                 <div className="space-y-4 pt-2">
                    <InputGroup label="Problema de Saúde (Opcional)" name="problemaSaude" value={formData.problemaSaude} onChange={handleChange} />
                    <div className="grid grid-cols-2 gap-4">
                        <SelectGroup label="Deficiência?" name="deficiencia" value={formData.deficiencia} onChange={handleChange} options={["Não", "Sim"]} />
                        <SelectGroup label="Alergia?" name="temAlergia" value={formData.temAlergia} onChange={handleChange} options={["Não", "Sim"]} />
                    </div>
                    {formData.deficiencia==='Sim'&&<InputGroup label="Qual Deficiência?" name="qualDeficiencia" value={formData.qualDeficiencia} onChange={handleChange} />}
                    {formData.temAlergia==='Sim'&&<InputGroup label="Qual Alergia?" name="alergia" value={formData.alergia} onChange={handleChange} />}
                    <InputGroup label="UBS de Referência (Postinho)" name="ubsReferencia" value={formData.ubsReferencia} onChange={handleChange} />
                 </div>
             </div>
          )}

          {/* === ETAPA 9: FINALIZAÇÃO === */}
          {step === 9 && (
            <div className="space-y-8 text-center pt-4 animate-fadeIn">
               <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-2 text-green-500 border-4 border-green-100 animate-pulse">
                   <CheckCircle size={48} />
               </div>
               <h2 className="text-2xl font-extrabold text-gray-800">Pronto para enviar!</h2>
               <p className="text-sm text-gray-500 max-w-xs mx-auto">Verifique se todos os dados estão corretos.</p>
               
               <div className="bg-white text-left p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 text-sm">
                   <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Termos e Condições</p>
                   <Checkbox label="Autorizo uso de imagem/voz para fins pedagógicos." name="direitoImagem" checked={formData.direitoImagem} onChange={handleChange} />
                   <Checkbox label="Autorizo participação em passeios externos." name="permissaoPasseio" checked={formData.permissaoPasseio} onChange={handleChange} />
               </div>
               
               <div className="text-left">
                   <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 mb-2 block">Observações Finais</label>
                   <textarea name="observacao" value={formData.observacao} onChange={handleChange} className="w-full p-4 border border-gray-200 rounded-2xl bg-gray-50 outline-none focus:border-[#b26590] focus:bg-white text-sm" placeholder="Algo a mais?" rows="3"></textarea>
               </div>
            </div>
          )}

          {/* BOTÕES DE NAVEGAÇÃO */}
          <div className="pt-6 border-t border-gray-100 flex justify-between items-center gap-3">
             {step > 1 ? (
                <button onClick={() => setStep(step - 1)} className="px-6 py-3.5 rounded-xl bg-gray-100 font-bold text-xs uppercase tracking-wide text-gray-500 hover:bg-gray-200 transition-colors">Voltar</button>
             ) : (
                <button onClick={() => navigate('/')} className="px-6 py-3.5 rounded-xl text-red-400 font-bold text-xs uppercase tracking-wide hover:bg-red-50">Cancelar</button>
             )}

             <button 
                onClick={step < totalSteps ? () => { if(validateStep()) setStep(step+1); } : handleSubmit} 
                disabled={isSaving}
                className={`
                   flex-1 py-3.5 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95
                   ${isSaving ? 'bg-gray-400' : (step === totalSteps ? 'bg-green-600 hover:bg-green-700 shadow-green-200' : 'bg-[#1f2937] hover:bg-black')}
                `}
             >
                {isSaving ? 'Enviando...' : (step === totalSteps ? 'ENVIAR MATRÍCULA' : 'PRÓXIMO')}
                {!isSaving && step < totalSteps && <ArrowRight size={16}/>}
             </button>
          </div>

        </div>
      </div>
      
      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest opacity-60 mb-6">CEDESP 2026 • Ficha de Matrícula</p>
    </div>
  );
}

// --- SUBCOMPONENTES AUXILIARES ---

function InputGroup({ label, name, value, onChange, type="text", placeholder, autoFocus, list, maxLength, disabled, error }) {
  return (
    <div className="w-full">
        <label className={`text-[10px] font-black uppercase tracking-widest ml-1 block mb-1.5 ${error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label>
        <input 
            type={type} name={name} value={value} onChange={onChange} 
            placeholder={placeholder} autoFocus={autoFocus} list={list} maxLength={maxLength} disabled={disabled} 
            className={`w-full p-4 rounded-2xl text-sm font-bold outline-none transition-all placeholder:text-gray-300 disabled:opacity-50 border-2 
            ${error ? 'border-red-200 bg-red-50 text-red-900 focus:border-red-500' : 'bg-gray-50 border-transparent text-gray-800 focus:bg-white focus:border-[#b26590]/20'}`}
        />
    </div>
  );
}

function SelectGroup({ label, name, value, onChange, options=[], error }) {
  return (
    <div className="w-full">
        <label className={`text-[10px] font-black uppercase tracking-widest ml-1 block mb-1.5 ${error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label>
        <div className="relative">
            <select 
                name={name} value={value} onChange={onChange} 
                className={`w-full p-4 rounded-2xl text-sm font-bold outline-none appearance-none cursor-pointer border-2 transition-all 
                ${error ? 'bg-red-50 border-red-200 text-red-900' : 'bg-gray-50 border-transparent text-gray-800 focus:bg-white focus:border-[#b26590]/20'}`}
            >
                <option value="">Selecione...</option>
                {options.map(o=><option key={o} value={o}>{o}</option>)}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400"><ChevronDown size={18}/></div>
        </div>
    </div>
  );
}

function Checkbox({ label, name, checked, onChange }) {
    return (
        <label className="flex items-center gap-3 cursor-pointer group p-3 hover:bg-gray-50 rounded-xl transition-colors border border-transparent hover:border-gray-200">
            <div className={`w-5 h-5 shrink-0 rounded flex items-center justify-center transition-colors border-2 ${checked ? 'bg-[#b26590] border-[#b26590]' : 'border-gray-300 group-hover:border-gray-400'}`}>
                {checked && <CheckCircle size={14} className="text-white"/>}
            </div>
            <input type="checkbox" name={name} checked={checked} onChange={onChange} className="hidden" />
            <span className="text-xs font-bold text-gray-600 group-hover:text-gray-900">{label}</span>
        </label>
    );
}