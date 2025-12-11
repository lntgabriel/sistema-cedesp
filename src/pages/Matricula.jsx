import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle, AlertTriangle, Camera, Trash2, ChevronDown } from 'lucide-react';

// --- CONEXÃO COM O FIREBASE ---
import { db } from '../services/firebaseConnection';
import { collection, addDoc } from 'firebase/firestore';

export default function Matricula() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const totalSteps = 9; // Voltei para 9 passos para ficar bem organizado
  
  const [isSaving, setIsSaving] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  
  // Controle do Modal (Aviso)
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });
  
  // Estado de Erros (Para pintar de vermelho)
  const [errors, setErrors] = useState({});

  const closeModal = () => setModal({ ...modal, isOpen: false });
  const showModal = (type, title, message) => setModal({ isOpen: true, type, title, message });

  // --- DADOS DA FICHA COMPLETA ---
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
    situacaoFamiliar: '',
    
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

  // --- LISTAS PARA OS SELECTS ---
  const cursosDisponiveis = [
    "Auxiliar Administrativo", 
    "Criação de Páginas Web", 
    "Operador de Microcomputador",
    "Mecânica de Motor Ciclo Otto", 
    "Mecânica de Suspensão e Freios", 
    "Eletricista Instalador com Automação Residencial", 
    "Comando Elétricos e CLP"
  ];
  
  const listaUfs = ["SP", "RJ", "MG", "ES", "PR", "SC", "RS", "MS", "MT", "GO", "DF", "BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA", "TO", "PA", "AP", "RR", "AM", "AC", "RO"];
  const cidadesPrincipais = ["São Paulo", "Guarulhos", "Osasco", "Santo André", "São Bernardo do Campo", "Diadema", "Mauá", "Taboão da Serra", "Embu das Artes", "Itapecerica da Serra"];
  
  const tamanhosJalecoList = ["P", "M", "G", "GG", "G1", "G2", "G3", "Tamanho Especial"];
  const tamanhosRoupa = ["PP", "P", "M", "G", "GG", "G1", "G2"];
  const tamanhosLuva = ["P", "M", "G"];
  const tamanhosCalcado = Array.from({length: 14}, (_, i) => String(i + 33)); // 33 ao 46
  const qtdOpcoes = Array.from({length: 10}, (_, i) => String(i + 1)).concat(["Mais de 10"]);

  // --- FUNÇÕES DE COMPRESSÃO DE FOTO ---
  const compressImage = (file) => {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                // Redimensiona mantendo proporção (Max width 800px)
                const scaleFactor = 800 / img.width;
                const newHeight = img.height * scaleFactor;
                const newWidth = 800;

                canvas.width = newWidth;
                canvas.height = newHeight;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, newWidth, newHeight);

                // Comprime para JPEG 0.7
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            };
        };
    });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setIsCompressing(true);
      try {
          const compressedBase64 = await compressImage(file);
          setFormData(prev => ({ ...prev, fotoPerfil: compressedBase64 }));
      } catch (error) {
          alert("Erro ao processar foto.");
      } finally {
          setIsCompressing(false);
      }
    }
  };
  
  const removePhoto = () => setFormData(prev => ({ ...prev, fotoPerfil: '' }));

  // --- VALIDADOR DE IDADE ---
  const validateAge = (dataNasc) => {
    if (!dataNasc) return { valid: false, msg: "Data obrigatória" };
    
    const hoje = new Date();
    const nascimento = new Date(dataNasc);
    let idade = hoje.getFullYear() - nascimento.getFullYear();
    const mes = hoje.getMonth() - nascimento.getMonth();
    
    if (mes < 0 || (mes === 0 && hoje.getDate() < nascimento.getDate())) {
        idade--;
    }

    if (idade < 15) return { valid: false, msg: `Idade: ${idade} anos. Mínimo 15 anos.` };
    if (idade > 59) return { valid: false, msg: `Idade: ${idade} anos. Máximo 59 anos.` };

    return { valid: true, idade: idade };
  };

  // --- HANDLERS (MÁSCARAS) ---
  const handleChange = (e) => {
    let { name, value, type, checked } = e.target;
    if (type === 'file') return;
    if (type === 'checkbox') return setFormData(prev => ({ ...prev, [name]: checked }));

    // Limpa erro ao digitar
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));

    const mascaras = {
        cpf: (v) => v.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').slice(0, 14),
        telefone: (v) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/g, '($1) $2').replace(/(\d)(\d{4})$/, '$1-$2').slice(0, 15),
        cep: (v) => v.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').slice(0, 9),
        moeda: (v) => 'R$ ' + (v.replace(/\D/g, '') / 100).toFixed(2).replace('.', ',').replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.')
    };

    if (['cpf', 'cpfResponsavel'].includes(name)) value = mascaras.cpf(value);
    if (['telefone', 'celular', 'celularRecado'].includes(name)) value = mascaras.telefone(value);
    if (name === 'cep') value = mascaras.cep(value);
    if (['rendaFamiliarTotal', 'valorAluguel', 'valorBeneficio'].includes(name)) value = mascaras.moeda(value);

    // Valida idade na hora
    if (name === 'dataNascimento') {
        const check = validateAge(value);
        if (check.valid) {
            setFormData(prev => ({ ...prev, [name]: value, idade: check.idade }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value, idade: '' }));
        }
    } else {
        setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // VERIFICA SE CURSO É TÉCNICO (Para pedir EPI)
  const checkIsTecnico = () => {
    const tecnicos = [
        "Mecânica de Motor Ciclo Otto", 
        "Mecânica de Suspensão e Freios", 
        "Eletricista Instalador com Automação Residencial", 
        "Comando Elétricos e CLP"
    ];
    return tecnicos.includes(formData.nomeCurso) || tecnicos.includes(formData.cursoSecundario);
  };

  // --- VALIDAÇÃO ---
  const validateStep = () => {
    const d = formData;
    let newErrors = {};
    let isValid = true;
    
    // Helper simples para obrigar campo
    const req = (field) => { if(!d[field]) { newErrors[field] = true; isValid = false; } };

    // ETAPA 1
    if (step === 1) {
        req('nomeCurso');
        req('periodo');
        req('nomeCompleto');
    }

    // ETAPA 2 (DADOS PESSOAIS)
    if (step === 2) {
        req('cpf'); 
        req('rg'); 
        req('dataNascimento');
        
        if (d.dataNascimento) {
            const ageCheck = validateAge(d.dataNascimento);
            if (!ageCheck.valid) {
                showModal('error', 'Idade Inválida', ageCheck.msg);
                isValid = false;
            }
        }
    }

    // ETAPA 3 (PERFIL E ROUPAS)
    if (step === 3) {
        req('sexo');
        req('racaCor');
        req('tamanhoCamiseta');
        req('tamanhoJaleco');
        // Se escolheu Jaleco Especial, precisa digitar qual
        if (d.tamanhoJaleco === "Tamanho Especial" && !d.tamanhoJalecoManual) {
            newErrors['tamanhoJalecoManual'] = true;
            isValid = false;
        }
    }

    // ETAPA 4 (CONTATO)
    if (step === 4) {
        req('celular'); // Só celular é obrigado
    }

    // ETAPA 5 (ENDEREÇO)
    if (step === 5) {
        req('cep');
        req('logradouro');
        req('numero');
        req('bairro');
        req('cidade');
    }

    // ETAPA 8 (CURSOS E EPI)
    if (step === 8) {
       req('cursoSecundario');
       if (checkIsTecnico()) {
           req('tamanhoCalcado');
           req('tamanhoLuva');
           req('tipoOculos');
           
           if (!d.tamanhoCalcado || !d.tamanhoLuva || !d.tipoOculos) {
               showModal('error', 'Medidas Necessárias', 'Você escolheu um curso técnico. Medidas de Bota, Luva e Óculos são OBRIGATÓRIAS.');
           }
       }
    }

    setErrors(newErrors);
    
    if (!isValid && Object.keys(newErrors).length > 0 && !modal.isOpen) {
        showModal('error', 'Atenção', 'Preencha os campos obrigatórios marcados em vermelho.');
    }
    
    return isValid;
  };

  const handleNext = () => { if(validateStep()) setStep(step + 1); };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setIsSaving(true);
    
    // Objeto Final para salvar
    const dataToSend = { 
        ...formData, 
        status: "PENDENTE", 
        dataCriacao: new Date() 
    };

    try {
        await addDoc(collection(db, "alunos"), dataToSend);
        showModal('success', 'Inscrição Confirmada!', 'Seus dados foram enviados para a secretaria. Boa sorte!');
    } catch (error) {
        console.error("Firebase Error:", error);
        showModal('error', 'Erro no Servidor', 'Falha ao conectar. Verifique sua internet.');
    } finally {
        setIsSaving(false);
    }
  };

  const handleModalClose = () => {
    closeModal();
    if (modal.type === 'success') navigate('/');
  };

  const stepTitles = ["", "Curso de Interesse", "Dados Pessoais (Parte 1)", "Perfil & Uniforme", "Contatos", "Endereço Residencial", "Dados Familiares", "Dados Sócio-Econômicos", "Saúde & +Opções", "Confirmação Final"];

  return (
    <div className="min-h-screen bg-[#ECEEF0] flex flex-col items-center justify-center p-4 font-sans text-gray-800">
      
      {/* --- MODAL --- */}
      {modal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm text-center shadow-2xl scale-100 transition-all">
             <div className={`mx-auto mb-4 w-14 h-14 rounded-full flex items-center justify-center ${modal.type === 'error' ? 'bg-red-100 text-red-500' : 'bg-green-100 text-green-500'}`}>
                {modal.type === 'error' ? <AlertTriangle size={32} /> : <CheckCircle size={32} />}
             </div>
             <h3 className={`text-xl font-bold mb-2 ${modal.type === 'error' ? 'text-red-600' : 'text-green-600'}`}>{modal.title}</h3>
             <p className="text-gray-600 mb-6 text-sm">{modal.message}</p>
             <button onClick={handleModalClose} className="bg-gray-900 text-white w-full py-3.5 rounded-2xl font-bold hover:bg-black transition-colors shadow-lg">Entendi</button>
          </div>
        </div>
      )}

      {/* --- CARD PRINCIPAL --- */}
      <div className="w-full max-w-xl bg-white p-8 rounded-[32px] shadow-xl border border-white/50 relative flex flex-col h-[85vh] md:h-auto md:max-h-[800px]">
        
        <div className="mb-6 shrink-0">
            <div className="flex justify-between items-center mb-3">
                <span className="text-[11px] font-black tracking-[0.15em] text-[#b26590] uppercase bg-[#b26590]/10 px-3 py-1.5 rounded-lg">Etapa {step} de {totalSteps}</span>
                <div className="w-32 h-2 bg-gray-100 rounded-full">
                    <div className="bg-gradient-to-r from-[#b26590] to-[#e67a41] h-full rounded-full transition-all duration-500" style={{width: `${(step/totalSteps)*100}%`}}></div>
                </div>
            </div>
            <h1 className="text-3xl font-extrabold text-[#111827] leading-none tracking-tight">{stepTitles[step]}</h1>
        </div>

        {/* ÁREA DE SCROLL */}
        <div className="flex-1 overflow-y-auto pr-3 custom-scrollbar space-y-6 pb-4">
          
          {/* ----- SEÇÃO 1: CURSO & FOTO ----- */}
          {step === 1 && (
            <div className="space-y-6 animate-fadeIn">
               
               <div className="bg-gradient-to-br from-[#b26590] to-[#924b74] p-5 rounded-3xl text-white shadow-xl shadow-pink-900/10">
                  <p className="text-[10px] uppercase font-bold text-white/60 mb-2 tracking-wide">Selecione o Curso Principal</p>
                  
                  <SelectGroup 
                    label="Lista de Cursos" 
                    name="nomeCurso" 
                    value={formData.nomeCurso} 
                    onChange={handleChange} 
                    options={cursosDisponiveis} 
                    error={errors.nomeCurso} 
                    isDark={true}
                  />

                  <div className="mt-4">
                     <label className="text-xs font-bold text-white/70 uppercase mb-2 block tracking-widest">Turno</label>
                     <div className="flex gap-3">
                        {["Manhã", "Tarde"].map(t => (
                            <button key={t} onClick={()=>setFormData({...formData, periodo: t})} className={`flex-1 py-3 rounded-xl text-sm font-bold border-2 transition-all ${formData.periodo===t ? 'bg-white text-[#b26590] border-white shadow-md transform scale-105' : 'border-white/30 text-white/60 hover:bg-white/10'}`}>
                                {t}
                            </button>
                        ))}
                     </div>
                     {errors.periodo && !formData.periodo && <p className="text-white bg-red-500/80 px-2 py-1 rounded text-[10px] mt-2 inline-block font-bold">Obrigatório</p>}
                  </div>
               </div>

               {/* FOTO COMPRESSADA E PREVIEW */}
               <div className="border-2 border-dashed border-gray-200 rounded-3xl p-6 text-center hover:border-[#b26590]/50 transition-colors">
                  <div className="mb-2 text-sm text-gray-500 font-bold uppercase tracking-wide">Foto do Aluno</div>
                  
                  {formData.fotoPerfil ? (
                      <div className="flex flex-col items-center">
                          <img src={formData.fotoPerfil} className="w-28 h-28 object-cover border-4 border-white shadow-lg rounded-full mb-3 transform hover:scale-105 transition-transform" />
                          <button onClick={() => setFormData({...formData, fotoPerfil: ''})} className="text-red-500 text-xs font-extrabold flex items-center gap-1 hover:bg-red-50 px-3 py-1.5 rounded-lg"><Trash2 size={12}/> TROCAR FOTO</button>
                      </div>
                  ) : (
                      <label className="cursor-pointer flex flex-col items-center py-2">
                         <div className="bg-gray-100 p-4 rounded-full mb-3 text-gray-400"><Camera size={24} /></div>
                         <span className="font-bold text-gray-700 text-sm">Adicionar Foto de Rosto (Opcional)</span>
                         <span className="text-[10px] text-gray-400 mt-1 max-w-[200px]">Formatos .jpg .png (Max 2MB)</span>
                         <input type="file" onChange={handlePhotoUpload} accept="image/*" className="hidden" />
                         {isCompressing && <span className="text-[#b26590] text-xs font-bold mt-2 animate-pulse">Comprimindo imagem...</span>}
                      </label>
                  )}
               </div>

               <InputGroup label="Seu Nome Completo" name="nomeCompleto" value={formData.nomeCompleto} onChange={handleChange} error={errors.nomeCompleto} autoFocus />
            </div>
          )}

          {/* ----- SEÇÃO 2: DADOS PESSOAIS ----- */}
          {step === 2 && (
            <div className="space-y-5 animate-fadeIn">
               <div className="grid grid-cols-2 gap-4">
                  <InputGroup label="CPF (Obrigatório)" name="cpf" value={formData.cpf} onChange={handleChange} maxLength={14} error={errors.cpf} />
                  <InputGroup label="RG / RNE" name="rg" value={formData.rg} onChange={handleChange} error={errors.rg} />
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <InputGroup label="Orgão Exp. (SSP)" name="orgaoExpeditor" value={formData.orgaoExpeditor} onChange={handleChange} />
                  <SelectGroup label="UF RG" name="ufRg" value={formData.ufRg} onChange={handleChange} options={listaUfs} />
               </div>

               <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <InputGroup type="date" label="Data de Nascimento" name="dataNascimento" value={formData.dataNascimento} onChange={handleChange} error={errors.dataNascimento} />
                  <div className="flex flex-col">
                     <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-1">IDADE</label>
                     <div className="w-full p-3.5 bg-gray-200 border-2 border-transparent rounded-xl text-sm font-bold text-gray-600 text-center">{formData.idade || '-'}</div>
                  </div>
               </div>

               <InputGroup label="Naturalidade (Cidade onde nasceu)" name="naturalidade" value={formData.naturalidade} onChange={handleChange} list="cidadesSP" />
               <datalist id="cidadesSP">{cidadesPrincipais.map(c=><option key={c} value={c}/>)}</datalist>
               
               <SelectGroup label="UF Nascimento" name="estadoNascimento" value={formData.estadoNascimento} onChange={handleChange} options={listaUfs} />
               <InputGroup label="NIS (Se tiver)" name="nis" value={formData.nis} onChange={handleChange} maxLength={11} placeholder="Apenas números" />
            </div>
          )}

          {/* ----- SEÇÃO 3: PERFIL & UNIFORME ----- */}
          {step === 3 && (
            <div className="space-y-5 animate-fadeIn">
                <div className="grid grid-cols-2 gap-4">
                    <SelectGroup label="Gênero" name="sexo" value={formData.sexo} onChange={handleChange} options={["Masculino", "Feminino"]} error={errors.sexo} />
                    <SelectGroup label="Cor / Raça" name="racaCor" value={formData.racaCor} onChange={handleChange} options={["Branca", "Preta", "Parda", "Amarela", "Indígena"]} error={errors.racaCor} />
                </div>
                <SelectGroup label="Nacionalidade" name="nacionalidade" value={formData.nacionalidade} onChange={handleChange} options={["Brasileira", "Outra"]} error={errors.nacionalidade} />
                <SelectGroup label="Estado Civil" name="estadoCivil" value={formData.estadoCivil} onChange={handleChange} options={["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)", "União Estável"]} error={errors.estadoCivil} />
                
                <div className="border-t border-gray-100 pt-4 mt-2">
                     <SelectGroup label="Tem Filhos?" name="temFilhos" value={formData.temFilhos} onChange={handleChange} options={["Não", "Sim"]} />
                     {formData.temFilhos === 'Sim' && <div className="mt-3"><SelectGroup label="Quantos?" name="quantosFilhos" value={formData.quantosFilhos} onChange={handleChange} options={qtdOpcoes} /></div>}
                </div>
                
                <div className="bg-[#FFFBF0] p-5 rounded-2xl mt-4 border border-[#F5E6CA] relative">
                    <p className="text-[10px] font-black text-[#d97706] uppercase tracking-wider mb-3">Medidas do Aluno</p>
                    <div className="grid grid-cols-2 gap-4">
                        <SelectGroup label="Tam. Camiseta" name="tamanhoCamiseta" value={formData.tamanhoCamiseta} onChange={handleChange} options={tamanhosRoupa} error={errors.tamanhoCamiseta} />
                        <SelectGroup label="Tam. Jaleco" name="tamanhoJaleco" value={formData.tamanhoJaleco} onChange={handleChange} options={tamanhosJalecoList} error={errors.tamanhoJaleco} />
                    </div>
                    {/* INPUT PARA JALECO ESPECIAL */}
                    {formData.tamanhoJaleco === 'Tamanho Especial' && (
                        <div className="mt-4 animate-fadeIn">
                            <InputGroup label="Digite o Tamanho Exato" name="tamanhoJalecoManual" value={formData.tamanhoJalecoManual} onChange={handleChange} placeholder="Ex: 56, Sob medida..." error={errors.tamanhoJalecoManual} />
                        </div>
                    )}
                </div>
            </div>
          )}

          {/* ----- SEÇÃO 4: CONTATOS ----- */}
          {step === 4 && (
             <div className="space-y-5 animate-fadeIn">
                <InputGroup type="tel" label="Celular (WhatsApp)" name="celular" value={formData.celular} onChange={handleChange} maxLength={15} error={errors.celular} placeholder="(11) 9..." />
                <InputGroup type="email" label="Seu Melhor E-mail" name="email" value={formData.email} onChange={handleChange} placeholder="exemplo@gmail.com" />
                <div className="h-px bg-gray-100 w-full my-2"></div>
                <InputGroup label="Telefone Recado" name="celularRecado" value={formData.celularRecado} onChange={handleChange} maxLength={15} />
                <InputGroup label="Nome da Pessoa do Recado" name="recadoCom" value={formData.recadoCom} onChange={handleChange} />
             </div>
          )}

          {/* ----- SEÇÃO 5: ENDEREÇO ----- */}
          {step === 5 && (
            <div className="space-y-5 animate-fadeIn">
              <InputGroup label="CEP" name="cep" value={formData.cep} onChange={handleChange} maxLength={9} error={errors.cep} />
              <InputGroup label="Endereço" name="logradouro" value={formData.logradouro} onChange={handleChange} error={errors.logradouro} />
              <div className="grid grid-cols-3 gap-3">
                  <InputGroup label="Nº" name="numero" value={formData.numero} onChange={handleChange} error={errors.numero} />
                  <div className="col-span-2"><InputGroup label="Bairro" name="bairro" value={formData.bairro} onChange={handleChange} error={errors.bairro} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                   <InputGroup label="Complemento" name="complemento" value={formData.complemento} onChange={handleChange} placeholder="Apto, Bloco..." />
                   <SelectGroup label="UF" name="ufEndereco" value={formData.ufEndereco} onChange={handleChange} options={listaUfs} />
              </div>
              <InputGroup label="Cidade" name="cidade" value={formData.cidade} onChange={handleChange} error={errors.cidade} />
              <InputGroup label="Ponto de Referência" name="pontoReferencia" value={formData.pontoReferencia} onChange={handleChange} />
            </div>
          )}

          {/* ----- SEÇÃO 6: FAMÍLIA ----- */}
          {step === 6 && (
            <div className="space-y-5 animate-fadeIn">
               <h3 className="font-bold text-gray-800 border-b border-gray-100 pb-2">Filiação</h3>
               <InputGroup label="Nome da Mãe" name="nomeMae" value={formData.nomeMae} onChange={handleChange} error={errors.nomeMae} />
               <InputGroup label="Nome do Pai" name="nomePai" value={formData.nomePai} onChange={handleChange} placeholder="Opcional" />

               <div className="bg-gray-50 border-2 border-gray-100 p-5 rounded-3xl mt-4">
                  <div className="flex items-center gap-2 mb-3">
                     <span className="w-2 h-2 rounded-full bg-orange-400"></span>
                     <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Responsável Legal</p>
                  </div>
                  <InputGroup label="Nome Completo Responsável" name="responsavelEducando" value={formData.responsavelEducando} onChange={handleChange} />
                  <div className="grid grid-cols-2 gap-4 mt-4">
                     <InputGroup label="CPF Responsável" name="cpfResponsavel" value={formData.cpfResponsavel} onChange={handleChange} maxLength={14} />
                     <InputGroup label="Grau Parentesco" name="grauParentesco" value={formData.grauParentesco} onChange={handleChange} placeholder="Mãe/Pai" />
                  </div>
                  <div className="mt-4">
                     <InputGroup label="Profissão do Responsável" name="ocupacaoResponsavel" value={formData.ocupacaoResponsavel} onChange={handleChange} />
                  </div>
               </div>
            </div>
          )}

          {/* ----- SEÇÃO 7: SÓCIO-ECONÔMICO ----- */}
          {step === 7 && (
            <div className="space-y-5 animate-fadeIn">
                <div className="grid grid-cols-2 gap-4">
                    <SelectGroup label="Pessoas na casa" name="qtdPessoasCasa" value={formData.qtdPessoasCasa} onChange={handleChange} options={qtdOpcoes} />
                    <SelectGroup label="Cômodos" name="qtdComodos" value={formData.qtdComodos} onChange={handleChange} options={qtdOpcoes} />
                </div>
                <SelectGroup label="Tipo de Moradia" name="tipoMoradia" value={formData.tipoMoradia} onChange={handleChange} options={["Própria", "Aluguel", "Cedida", "Ocupação/Irregular"]} />
                {formData.tipoMoradia === 'Aluguel' && <InputGroup label="Valor do Aluguel" name="valorAluguel" value={formData.valorAluguel} onChange={handleChange} />}
                
                <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                    <SelectGroup label="Tem Banheiro?" name="temBanheiro" value={formData.temBanheiro} onChange={handleChange} options={["Sim", "Não"]} />
                    <SelectGroup label="Saneamento?" name="saneamento" value={formData.saneamento} onChange={handleChange} options={["Sim", "Não"]} />
                </div>
                
                <InputGroup label="Renda Familiar Total" name="rendaFamiliarTotal" value={formData.rendaFamiliarTotal} onChange={handleChange} placeholder="R$ Somando todos..." error={errors.rendaFamiliarTotal} />
                
                <div className="bg-[#eef2ff] p-4 rounded-2xl border border-indigo-100 mt-2">
                    <SelectGroup label="Recebe Benefício?" name="possuiBeneficio" value={formData.possuiBeneficio} onChange={handleChange} options={["Sim", "Não"]} />
                    {formData.possuiBeneficio === 'Sim' && <div className="grid grid-cols-2 gap-3 mt-3"><InputGroup label="Nome (Bolsa F. etc)" name="nomeBeneficio" value={formData.nomeBeneficio} onChange={handleChange} /><InputGroup label="Valor" name="valorBeneficio" value={formData.valorBeneficio} onChange={handleChange} /></div>}
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-100">
                    <h4 className="font-bold text-sm text-gray-700 mb-3">Histórico Escolar</h4>
                    <SelectGroup label="Estuda Atualmente?" name="tipoEscola" value={formData.tipoEscola} onChange={handleChange} options={["Sim (Pública)", "Sim (Particular)", "Não estudo mais"]} />
                    {formData.tipoEscola && formData.tipoEscola !== "Não estudo mais" && <div className="grid grid-cols-2 gap-3 mt-3"><InputGroup label="Série/Ano" name="escolaridadeNivel" value={formData.escolaridadeNivel} onChange={handleChange} /><InputGroup label="Nome da Escola" name="nomeEscola" value={formData.nomeEscola} onChange={handleChange} /></div>}
                </div>
                
                <div className="mt-4">
                    <h4 className="font-bold text-sm text-gray-700 mb-3">Trabalho</h4>
                    <SelectGroup label="Trabalha Atualmente?" name="trabalhoFormal" value={formData.trabalhoFormal} onChange={handleChange} options={["Sim (Carteira Assinada)", "Sim (Bico/Informal)", "Não"]} />
                    {formData.trabalhoFormal && formData.trabalhoFormal.startsWith('Sim') && <div className="mt-3"><InputGroup label="Qual sua profissão?" name="ocupacaoAtual" value={formData.ocupacaoAtual} onChange={handleChange} /></div>}
                </div>
                
                <div className="mt-4">
                    <SelectGroup label="Já fez curso no CEDESP?" name="fezCursoCedesp" value={formData.fezCursoCedesp} onChange={handleChange} options={["Sim", "Não"]} />
                    {formData.fezCursoCedesp === "Sim" && (<div className="grid grid-cols-2 gap-4 mt-3"><InputGroup label="Qual Curso?" name="cursoCedespQual" value={formData.cursoCedespQual} onChange={handleChange} /><InputGroup label="Qual Ano?" name="cursoCedespAno" value={formData.cursoCedespAno} onChange={handleChange} /></div>)}
                </div>
            </div>
          )}

          {/* ----- SEÇÃO 8: SAÚDE, CURSO 2 E EPI ----- */}
          {step === 8 && (
             <div className="space-y-6 animate-fadeIn">
                 {/* 2ª Opção */}
                 <div className="bg-white border-2 border-gray-100 p-5 rounded-2xl relative shadow-sm">
                    <div className="absolute top-0 right-0 bg-gray-100 px-3 py-1 rounded-bl-2xl text-[9px] font-bold text-gray-500 uppercase">Reserva</div>
                    <label className="text-sm font-bold text-gray-600 mb-1 block">2ª Opção de Curso</label>
                    <SelectGroup name="cursoSecundario" value={formData.cursoSecundario} onChange={handleChange} options={cursosDisponiveis} error={errors.cursoSecundario} />
                 </div>

                 {/* Saúde */}
                 <div className="space-y-4">
                    <h3 className="font-bold text-gray-800">Saúde</h3>
                    <InputGroup label="Problema de Saúde?" name="problemaSaude" value={formData.problemaSaude} onChange={handleChange} placeholder="Opcional (Ex: Diabetes)" />
                    <div className="grid grid-cols-2 gap-4">
                        <SelectGroup label="Tem Deficiência?" name="deficiencia" value={formData.deficiencia} onChange={handleChange} options={["Não", "Sim"]} />
                        <SelectGroup label="Tem Alergia?" name="temAlergia" value={formData.temAlergia} onChange={handleChange} options={["Não", "Sim"]} />
                    </div>
                    {formData.temAlergia === "Sim" && <InputGroup label="Alergia a quê?" name="alergia" value={formData.alergia} onChange={handleChange} />}
                    {formData.deficiencia === "Sim" && <InputGroup label="Qual Deficiência?" name="qualDeficiencia" value={formData.qualDeficiencia} onChange={handleChange} />}
                    <SelectGroup label="Vacinas em Dia?" name="vacinacaoEmDia" value={formData.vacinacaoEmDia} onChange={handleChange} options={["Sim", "Não", "Não sei"]} />
                    <InputGroup label="UBS de Referência (Posto)" name="ubsReferencia" value={formData.ubsReferencia} onChange={handleChange} />
                 </div>

                 {/* EPI OBRIGATÓRIO (Condicional Técnico) */}
                 {checkIsTecnico() && (
                    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-5 rounded-r-xl shadow-inner mt-4">
                        <p className="text-xs font-bold text-yellow-800 uppercase mb-3 flex items-center gap-2"><AlertTriangle size={16}/> Medidas de EPI Obrigatórias</p>
                        <p className="text-[11px] text-yellow-700/80 mb-4 leading-relaxed">Você escolheu um curso técnico. Precisamos das suas medidas para solicitar os equipamentos de segurança.</p>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <SelectGroup label="Nº Bota (Calçado)" name="tamanhoCalcado" value={formData.tamanhoCalcado} onChange={handleChange} options={tamanhosCalcado} error={errors.tamanhoCalcado} />
                            <SelectGroup label="Tam. Luva" name="tamanhoLuva" value={formData.tamanhoLuva} onChange={handleChange} options={tamanhosLuva} error={errors.tamanhoLuva} />
                        </div>
                        <div className="mt-3">
                            <SelectGroup label="Você usa Óculos?" name="tipoOculos" value={formData.tipoOculos} onChange={handleChange} options={["Não uso", "Sim (Grau)", "Sim (Descanso)"]} error={errors.tipoOculos} />
                        </div>
                    </div>
                 )}
             </div>
          )}

          {/* ----- SEÇÃO 9: FINALIZAÇÃO ----- */}
          {step === 9 && (
            <div className="space-y-6 text-center pt-8 animate-fadeIn">
               <CheckCircle className="mx-auto text-[#e67a41] mb-2" size={60} />
               <h2 className="text-2xl font-extrabold text-gray-800">Pronto para enviar?</h2>
               <p className="text-sm text-gray-500 max-w-xs mx-auto">Seus dados serão salvos no banco de dados e enviados para a secretaria do CEDESP.</p>
               
               <div className="bg-white text-left p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 text-sm mt-4">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Termos de Autorização</p>
                  <Checkbox label="Autorizo o uso da minha imagem e voz para fins pedagógicos e de divulgação." name="direitoImagem" checked={formData.direitoImagem} onChange={handleChange} />
                  <Checkbox label="Autorizo a participação em passeios externos e visitas técnicas com a turma." name="permissaoPasseio" checked={formData.permissaoPasseio} onChange={handleChange} />
               </div>
               
               <div className="text-left mt-4">
                   <label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1 mb-1 block">Observações Adicionais</label>
                   <textarea name="observacao" value={formData.observacao} onChange={handleChange} className="w-full p-4 border-2 border-gray-100 rounded-2xl bg-white outline-none focus:border-[#b26590]/50 transition-all text-sm text-gray-700" placeholder="Algo mais que precisamos saber?" rows="3"></textarea>
               </div>
            </div>
          )}
        </div>

        {/* RODAPÉ FLUTUANTE */}
        <div className="pt-6 border-t border-gray-100 flex justify-between items-center shrink-0">
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} className="flex items-center gap-2 text-gray-400 font-extrabold text-xs uppercase tracking-wide hover:text-gray-600 transition-colors bg-white px-4 py-3 rounded-xl hover:bg-gray-50">
                <ArrowLeft size={16} /> Voltar
            </button>
          ) : (
            <button onClick={() => navigate('/')} className="text-red-400 font-extrabold text-xs uppercase tracking-wide hover:text-red-600 px-4 py-3">Cancelar</button>
          )}
          
          <button 
            onClick={step < totalSteps ? handleNext : handleSubmit} 
            disabled={isSaving}
            className={`
                px-8 py-3 rounded-2xl font-bold text-white shadow-xl flex items-center gap-3 transition-transform active:scale-95
                ${step < totalSteps ? 'bg-[#1f2937] hover:bg-black shadow-gray-200' : 'bg-[#e67a41] hover:bg-[#d65f24] shadow-orange-200'}
            `}
          >
            {isSaving ? 'Salvando...' : (step < totalSteps ? 'Próximo' : 'FINALIZAR')}
            {step < totalSteps ? <ArrowRight size={18} /> : <CheckCircle size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- COMPONENTES ---

function InputGroup({ label, name, value, onChange, type = "text", placeholder = "", autoFocus=false, list, maxLength, disabled, error }) {
  return (
    <div className="flex flex-col space-y-1.5 w-full relative">
      <label className={`text-[10px] font-extrabold uppercase tracking-widest ml-1 transition-colors ${error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label>
      <input 
        type={type} name={name} value={value} onChange={onChange} 
        placeholder={placeholder} autoFocus={autoFocus} list={list} maxLength={maxLength} disabled={disabled}
        className={`w-full p-4 bg-gray-50 border-2 rounded-2xl text-sm font-bold text-gray-800 outline-none transition-all placeholder:text-gray-300 disabled:opacity-50 
        ${error ? 'border-red-200 bg-red-50 focus:border-red-500' : 'border-transparent focus:bg-white focus:border-[#b26590]/30 focus:shadow-[0_0_0_4px_rgba(178,101,144,0.1)]'}`} 
      />
    </div>
  );
}

function SelectGroup({ label, name, value, onChange, options = [], isDark=false, error }) {
  return (
    <div className="flex flex-col space-y-1.5 w-full">
      <label className={`text-[10px] font-extrabold uppercase tracking-widest ml-1 ${isDark ? 'text-white/70' : error ? 'text-red-500' : 'text-gray-400'}`}>{label}</label>
      <div className="relative">
        <select 
            name={name} value={value} onChange={onChange} 
            className={`w-full p-4 border-2 rounded-2xl text-sm font-bold outline-none transition-all appearance-none cursor-pointer
            ${isDark ? 'bg-white/10 border-white/20 text-white focus:bg-white/20' : 
              error ? 'bg-red-50 border-red-200 text-gray-800' : 
              'bg-gray-50 border-transparent text-gray-800 focus:bg-white focus:border-[#b26590]/30 focus:shadow-[0_0_0_4px_rgba(178,101,144,0.1)]'}
            `}
        >
          <option value="" className="text-gray-400">Selecionar...</option>
          {options.map((o) => (
            <option key={o} value={o} className="text-gray-800 font-medium">{o}</option>
          ))}
        </select>
        <div className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-white' : 'text-gray-400'}`}><ChevronDown size={18}/></div>
      </div>
    </div>
  );
}

function Checkbox({ label, name, checked, onChange }) {
    return (
        <label className="flex items-center gap-3 cursor-pointer group p-2 hover:bg-gray-50 rounded-xl transition-colors">
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${checked ? 'bg-[#b26590] border-[#b26590]' : 'border-gray-300 group-hover:border-[#b26590]'}`}>
                {checked && <CheckCircle size={14} className="text-white"/>}
            </div>
            <input type="checkbox" name={name} checked={checked} onChange={onChange} className="hidden" />
            <span className="text-xs font-bold text-gray-600 group-hover:text-gray-900">{label}</span>
        </label>
    );
}