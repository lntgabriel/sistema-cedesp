import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle, AlertCircle, Camera, Trash2, X } from 'lucide-react';
import { db } from '../services/firebaseConnection';
import { collection, addDoc } from 'firebase/firestore';

export default function Matricula() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const totalSteps = 9;
  const [isSaving, setIsSaving] = useState(false);
  const [modal, setModal] = useState({ isOpen: false, type: '', title: '', message: '' });

  const closeModal = () => setModal({ ...modal, isOpen: false });
  const showModal = (type, title, message) => setModal({ isOpen: true, type, title, message });

  const [formData, setFormData] = useState({
    // UNIFICAÇÃO DOS NOMES PARA O DASHBOARD NÃO BUGAR
    cursoPrincipal: '', 
    periodoCurso: '',
    cursoSecundario: '', 
    
    // Dados Pessoais
    fotoPerfil: '', nomeCompleto: '', cpf: '', nis: '', rg: '', orgaoExpeditor: '', ufRg: '',
    dataNascimento: '', idade: '', nacionalidade: 'Brasileira', naturalidade: '', estadoNascimento: '',
    sexo: '', racaCor: '', estadoCivil: '', temFilhos: '', quantosFilhos: '',

    // Contato e Endereço
    email: '', telefone: '', celular: '', celularRecado: '', recadoCom: '',
    cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', ufEndereco: '', pontoReferencia: '',

    // Filiação e Sócio
    nomePai: '', nomeMae: '', responsavelEducando: '', grauParentesco: '', ocupacaoResponsavel: '', cpfResponsavel: '',
    qtdPessoasCasa: '', qtdComodos: '', tipoMoradia: '', valorAluguel: '', temBanheiro: '', saneamento: '', 
    rendaFamiliarTotal: '', possuiBeneficio: '', nomeBeneficio: '', valorBeneficio: '', situacaoFamiliar: '',

    // Medidas e Histórico
    tamanhoCamiseta: '', tamanhoJaleco: '', tamanhoJalecoManual: '', tamanhoLuva: '', tamanhoCalcado: '', tipoOculos: '', 
    tipoEscola: '', escolaridadeNivel: '', nomeEscola: '', trabalhoFormal: '', ocupacaoAtual: '', fezCursoCedesp: '', cursoCedespQual: '',

    // Saúde e Termos
    deficiencia: '', qualDeficiencia: '', temAlergia: '', alergia: '', problemaSaude: '', tratamentoMedico: '', ubsReferencia: '', vacinacaoEmDia: '',
    direitoImagem: false, permissaoPasseio: false, observacao: ''
  });

  const cursosDisponiveis = [
    "Auxiliar Administrativo", "Criação de Páginas Web", "Elétrica", 
    "Mecânica de Ciclo Otto", "Mecânica Suspensão e Freios", "Operador de Microcomputador"
  ];
  
  // REMOVIDO "NOITE" DAQUI
  const turnos = ["Manhã", "Tarde"]; 

  const listaUfs = ["SP", "RJ", "MG", "ES", "PR", "SC", "RS", "MS", "MT", "GO", "DF", "BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA", "TO", "PA", "AP", "RR", "AM", "AC", "RO"];
  const tamanhosJalecoList = ["P", "M", "G", "GG", "G1", "G2", "G3", "Tamanho Especial"];
  const tamanhosRoupa = ["PP", "P", "M", "G", "GG", "G1", "G2"];
  const tamanhosLuva = ["P", "M", "G"];
  const tamanhosCalcado = Array.from({length: 14}, (_, i) => String(i + 33));
  const qtdOpcoes = Array.from({length: 10}, (_, i) => String(i + 1)).concat(["Mais de 10"]);

  // Validador de Email Real (Regex)
  const isValidEmail = (email) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const mascaras = {
    cpf: (v) => v.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').slice(0, 14),
    telefone: (v) => v.replace(/\D/g, '').replace(/^(\d{2})(\d)/g, '($1) $2').replace(/(\d)(\d{4})$/, '$1-$2').slice(0, 15),
    cep: (v) => v.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').slice(0, 9),
    moeda: (v) => { let val = v.replace(/\D/g, ''); val = (val / 100).toFixed(2) + ''; return 'R$ ' + val.replace(".", ",").replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1.'); }
  };

  const handleChange = (e) => {
    let { name, value, type, checked } = e.target;
    if (type === 'file') return;
    if (type === 'checkbox') return setFormData(prev => ({ ...prev, [name]: checked }));

    if (['cpf', 'cpfResponsavel'].includes(name)) value = mascaras.cpf(value);
    if (['telefone', 'celular', 'celularRecado'].includes(name)) value = mascaras.telefone(value);
    if (name === 'cep') value = mascaras.cep(value);
    if (['rendaFamiliarTotal', 'valorAluguel', 'valorBeneficio'].includes(name)) value = mascaras.moeda(value);

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 1024 * 1024) return alert("Foto muito grande. Máximo 1MB.");
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, fotoPerfil: reader.result }));
      reader.readAsDataURL(file);
    }
  };
  const removePhoto = () => setFormData(prev => ({ ...prev, fotoPerfil: '' }));

  const checkIsTecnico = () => {
    const tecnicos = ["Elétrica", "Mecânica de Ciclo Otto", "Mecânica Suspensão e Freios"];
    return tecnicos.includes(formData.cursoPrincipal) || tecnicos.includes(formData.cursoSecundario);
  };

  const validateStep = () => {
    const d = formData;
    let isValid = true;
    let errorMsg = "Preencha os campos obrigatórios";

    const error = (msg) => { isValid = false; errorMsg = msg; };

    if (step === 1 && !d.nomeCompleto) error("Preencha seu Nome Completo");
    if (step === 2 && d.cpf.length < 14) error("CPF Incompleto");
    
    // Passo 4: Validação de E-mail rigorosa
    if (step === 4) {
        if(!d.email || !isValidEmail(d.email)) error("Digite um e-mail válido (ex: nome@gmail.com)");
        if(!d.celular || d.celular.length < 14) error("Digite um celular válido com DDD");
    }

    // Passo 8: Obrigar curso
    if (step === 8) {
       if (!d.cursoPrincipal) error("Escolha um curso!");
       if (checkIsTecnico() && (!d.tamanhoCalcado || !d.tamanhoLuva || !d.tipoOculos)) error("Preencha o tamanho dos EPIs");
    }
    
    if (!isValid) showModal('error', 'Atenção', errorMsg);
    return isValid;
  };

  const handleNext = () => { if(validateStep()) setStep(step + 1); };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setIsSaving(true);
    try {
        await addDoc(collection(db, "alunos"), {
            ...formData,
            status: "PENDENTE",
            dataCriacao: new Date()
        });
        showModal('success', 'Sucesso!', 'Inscrição salva com sucesso!');
    } catch (error) {
        console.error("Erro Firebase:", error);
        showModal('error', 'Erro', 'Falha na conexão. Tente novamente.');
    } finally {
        setIsSaving(false);
    }
  };

  const handleModalClose = () => {
    closeModal();
    if (modal.type === 'success') navigate('/');
  };

  const stepTitles = ["", "Identificação", "Dados Pessoais (1/2)", "Dados Pessoais (2/2)", "Endereço & Contato", "Filiação", "Sócio-Econômico", "Escolaridade", "Curso & Saúde", "Confirmação"];

  return (
    <div className="min-h-screen bg-[#F9F9F9] flex flex-col items-center justify-center p-4 font-sans">
      
      {/* MODAL */}
      {modal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm text-center shadow-2xl animate-fadeIn">
             <div className={`mx-auto mb-3 w-12 h-12 rounded-full flex items-center justify-center ${modal.type === 'error' ? 'bg-red-100 text-red-500' : 'bg-green-100 text-green-500'}`}>
                {modal.type === 'error' ? <AlertCircle /> : <CheckCircle />}
             </div>
             <h3 className="text-xl font-bold mb-2 text-gray-800">{modal.title}</h3>
             <p className="text-gray-600 mb-6">{modal.message}</p>
             <button onClick={handleModalClose} className="bg-gray-800 text-white w-full py-3 rounded-lg font-bold hover:bg-black transition-colors">Entendi</button>
          </div>
        </div>
      )}

      {/* FORM CARD */}
      <div className="w-full max-w-lg bg-white p-6 rounded-2xl shadow-xl flex flex-col min-h-[600px] relative border border-gray-100">
        <div className="flex justify-between mb-4 items-center">
            <span className="text-xs font-bold text-gray-400 tracking-wider">FICHA {step}/{totalSteps}</span>
            <div className="w-1/3 bg-gray-100 h-2 rounded-full"><div className="bg-[#b26590] h-2 rounded-full transition-all duration-500" style={{width: `${(step/totalSteps)*100}%`}}></div></div>
        </div>
        <h1 className="text-xl font-extrabold text-gray-800 mb-6 border-l-4 border-[#e67a41] pl-3 leading-tight">{stepTitles[step]}</h1>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-5">
          
          {step === 1 && (
            <div className="space-y-4 animate-fadeIn">
               <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-4 text-center">
                  <div className="mb-2 text-sm text-gray-500 font-medium">📷 Foto 3x4 (Se tiver)</div>
                  {formData.fotoPerfil ? (
                      <div className="flex flex-col items-center">
                          <img src={formData.fotoPerfil} className="w-24 h-32 object-cover border shadow-sm mb-2 rounded" />
                          <button onClick={removePhoto} className="text-red-500 text-xs font-bold flex items-center gap-1 hover:bg-red-50 p-1 rounded"><Trash2 size={12}/> Remover</button>
                      </div>
                  ) : (
                      <label className="cursor-pointer bg-white border border-gray-200 px-4 py-2 rounded-lg text-gray-600 text-sm hover:border-[#b26590] hover:text-[#b26590] transition-colors"><Camera size={16} className="inline mr-2"/> Carregar Foto <input type="file" onChange={handlePhotoUpload} accept="image/*" className="hidden" /></label>
                  )}
               </div>
               <InputGroup label="Nome Completo (Sem Abreviar)" name="nomeCompleto" value={formData.nomeCompleto} onChange={handleChange} autoFocus />
               <InputGroup type="date" label="Data de Nascimento" name="dataNascimento" value={formData.dataNascimento} onChange={handleChange} />
               <div className="grid grid-cols-2 gap-4"><InputGroup label="CPF" name="cpf" value={formData.cpf} onChange={handleChange} maxLength={14} /><InputGroup label="RG" name="rg" value={formData.rg} onChange={handleChange} maxLength={12} /></div>
            </div>
          )}

          {/* ... OS PASSOS DO MEIO SÃO IDÊNTICOS (RETIREI PARA CABER NO CHAT, MAS MANTENHA IGUAL A ANTES) ... */}
          {/* Mantenha o Passo 2 ao Passo 7 aqui iguais ao anterior, pois estavam corretos */}
          
          {/* VOU COLOCAR O PASSO 2 AQUI PARA GARANTIR, OS OUTROS SÃO COPIAR E COLAR */}
          {step === 2 && (
            <div className="space-y-4 animate-fadeIn">
               <div className="grid grid-cols-2 gap-3"><InputGroup label="NIS (CadÚnico)" name="nis" value={formData.nis} onChange={handleChange} maxLength={11} /><InputGroup label="Idade" name="idade" value={formData.idade} onChange={handleChange} /></div>
               <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2"><InputGroup label="Cidade Nasc." name="naturalidade" value={formData.naturalidade} onChange={handleChange} /></div>
                  <SelectGroup label="UF" name="estadoNascimento" value={formData.estadoNascimento} onChange={handleChange} options={listaUfs} />
               </div>
               <div className="bg-gray-50 p-2 rounded border"><p className="text-[10px] text-gray-400 font-bold mb-1">DADOS RG</p><div className="grid grid-cols-3 gap-2"><div className="col-span-1"><InputGroup label="Org. Exp" name="orgaoExpeditor" value={formData.orgaoExpeditor} onChange={handleChange} placeholder="SSP" /></div><div className="col-span-1"><SelectGroup label="UF Doc" name="ufRg" value={formData.ufRg} onChange={handleChange} options={listaUfs} /></div></div></div>
            </div>
          )}
          {step === 3 && ( <div className="space-y-4 animate-fadeIn"><div className="grid grid-cols-2 gap-3"><SelectGroup label="Sexo" name="sexo" value={formData.sexo} onChange={handleChange} options={["Masculino", "Feminino"]} /><SelectGroup label="Raça/Cor" name="racaCor" value={formData.racaCor} onChange={handleChange} options={["Branca", "Preta", "Parda", "Amarela", "Indígena"]} /></div><SelectGroup label="Estado Civil" name="estadoCivil" value={formData.estadoCivil} onChange={handleChange} options={["Solteiro", "Casado", "Outro"]} /><div className="border-t pt-2 mt-2"><SelectGroup label="Tem Filhos?" name="temFilhos" value={formData.temFilhos} onChange={handleChange} options={["Não", "Sim"]} />{formData.temFilhos === 'Sim' && <SelectGroup label="Quantos?" name="quantosFilhos" value={formData.quantosFilhos} onChange={handleChange} options={qtdOpcoes} />}</div><div className="bg-blue-50 p-3 rounded mt-3"><p className="text-xs font-bold text-blue-700 mb-2">UNIFORME</p><div className="grid grid-cols-2 gap-3"><SelectGroup label="Camiseta" name="tamanhoCamiseta" value={formData.tamanhoCamiseta} onChange={handleChange} options={tamanhosRoupa} /><SelectGroup label="Jaleco" name="tamanhoJaleco" value={formData.tamanhoJaleco} onChange={handleChange} options={tamanhosJalecoList} /></div>{formData.tamanhoJaleco === 'Tamanho Especial' && <InputGroup label="Qual tamanho exato?" name="tamanhoJalecoManual" value={formData.tamanhoJalecoManual} onChange={handleChange} />}</div></div>)}
          {step === 4 && ( <div className="space-y-4 animate-fadeIn"><InputGroup type="tel" label="Celular (WhatsApp)" name="celular" value={formData.celular} onChange={handleChange} maxLength={15} /><InputGroup type="email" label="E-mail" name="email" value={formData.email} onChange={handleChange} /><InputGroup label="Recado Com" name="recadoCom" value={formData.recadoCom} onChange={handleChange} /></div>)}
          {step === 5 && ( <div className="space-y-4 animate-fadeIn"><InputGroup label="CEP" name="cep" value={formData.cep} onChange={handleChange} maxLength={9} /><InputGroup label="Rua" name="logradouro" value={formData.logradouro} onChange={handleChange} /><div className="grid grid-cols-3 gap-2"><InputGroup label="Nº" name="numero" value={formData.numero} onChange={handleChange} /><div className="col-span-2"><InputGroup label="Bairro" name="bairro" value={formData.bairro} onChange={handleChange} /></div></div><InputGroup label="Cidade" name="cidade" value={formData.cidade} onChange={handleChange} /></div>)}
          {step === 6 && ( <div className="space-y-4 animate-fadeIn"><InputGroup label="Nome da Mãe" name="nomeMae" value={formData.nomeMae} onChange={handleChange} /><InputGroup label="Nome do Pai" name="nomePai" value={formData.nomePai} onChange={handleChange} placeholder="Opcional" /><div className="bg-gray-50 border p-3 rounded mt-2"><p className="text-xs font-bold text-gray-500 mb-2">RESPONSÁVEL (Se menor)</p><InputGroup label="Nome" name="responsavelEducando" value={formData.responsavelEducando} onChange={handleChange} /><div className="grid grid-cols-2 gap-2 mt-2"><InputGroup label="Vínculo" name="grauParentesco" value={formData.grauParentesco} onChange={handleChange} /><InputGroup label="CPF Resp." name="cpfResponsavel" value={formData.cpfResponsavel} onChange={handleChange} maxLength={14} /></div></div><div className="grid grid-cols-2 gap-2 mt-2"><SelectGroup label="Pessoas na casa" name="qtdPessoasCasa" value={formData.qtdPessoasCasa} onChange={handleChange} options={qtdOpcoes} /><SelectGroup label="Tipo Moradia" name="tipoMoradia" value={formData.tipoMoradia} onChange={handleChange} options={["Própria", "Aluguel", "Cedida"]} /></div><InputGroup label="Renda Familiar Total" name="rendaFamiliarTotal" value={formData.rendaFamiliarTotal} onChange={handleChange} /></div>)}
          {step === 7 && ( <div className="space-y-4 animate-fadeIn"><SelectGroup label="Estuda?" name="tipoEscola" value={formData.tipoEscola} onChange={handleChange} options={["Sim (Pública)", "Sim (Particular)", "Não estudo mais"]} />{formData.tipoEscola && formData.tipoEscola !== "Não estudo mais" && (<><InputGroup label="Série/Ano" name="escolaridadeNivel" value={formData.escolaridadeNivel} onChange={handleChange} /><InputGroup label="Nome Escola" name="nomeEscola" value={formData.nomeEscola} onChange={handleChange} /></>)}<SelectGroup label="Trabalha?" name="trabalhoFormal" value={formData.trabalhoFormal} onChange={handleChange} options={["Sim (Carteira)", "Sim (Informal)", "Não"]} /></div>)}

          {/* 8. CURSO & SAÚDE (ATUALIZADO SEM NOITE) */}
          {step === 8 && (
            <div className="space-y-5 animate-fadeIn">
               <div className="bg-[#b26590] p-4 rounded-xl text-white shadow-lg">
                  <p className="text-white/80 text-xs font-bold uppercase mb-2">Seu interesse (PASSO DECISIVO)</p>
                  
                  {/* SELECT PRINCIPAL -> Salva em cursoPrincipal */}
                  <SelectGroup label="1ª Opção de Curso" name="cursoPrincipal" value={formData.cursoPrincipal} onChange={handleChange} options={cursosDisponiveis} isDark={true} />
                  
                  <div className="mt-4"><SelectGroup label="2ª Opção (Reserva)" name="cursoSecundario" value={formData.cursoSecundario} onChange={handleChange} options={cursosDisponiveis} isDark={true} /></div>
                  <div className="mt-4"><SelectGroup label="Preferência de Horário" name="periodoCurso" value={formData.periodoCurso} onChange={handleChange} options={turnos} isDark={true} /></div>
                  
                  {/* SE O CURSO FOR TÉCNICO -> MOSTRA EPI */}
                  {checkIsTecnico() && (
                     <div className="mt-4 pt-4 border-t border-white/30 animate-fadeIn">
                        <p className="text-xs font-bold text-yellow-300 uppercase mb-2">Medidas de EPI (Técnico)</p>
                        <div className="grid grid-cols-2 gap-3">
                            <SelectGroup label="Nº Bota" name="tamanhoCalcado" value={formData.tamanhoCalcado} onChange={handleChange} options={tamanhosCalcado} isDark={true} />
                            <SelectGroup label="Luvas" name="tamanhoLuva" value={formData.tamanhoLuva} onChange={handleChange} options={tamanhosLuva} isDark={true} />
                        </div>
                        <div className="mt-3"><SelectGroup label="Óculos?" name="tipoOculos" value={formData.tipoOculos} onChange={handleChange} options={["Não usa", "Sim (Grau)", "Sim (Descanso)"]} isDark={true} /></div>
                     </div>
                  )}
               </div>

               <InputGroup label="UBS de Referência" name="ubsReferencia" value={formData.ubsReferencia} onChange={handleChange} placeholder="Opcional" />
               <SelectGroup label="Vacina em dia?" name="vacinacaoEmDia" value={formData.vacinacaoEmDia} onChange={handleChange} options={["Sim", "Não"]} />
            </div>
          )}

          {/* 9. FIM */}
          {step === 9 && (
            <div className="space-y-6 text-center pt-4 animate-fadeIn">
               <CheckCircle className="mx-auto text-[#e67a41] mb-2" size={50} />
               <h2 className="text-xl font-bold">Confirmação</h2>
               <div className="bg-gray-50 text-left p-4 rounded-xl border space-y-4 text-sm">
                  <Checkbox label="Autorizo uso de imagem (institucional)" name="direitoImagem" checked={formData.direitoImagem} onChange={handleChange} />
                  <Checkbox label="Autorizo passeios externos pedagógicos" name="permissaoPasseio" checked={formData.permissaoPasseio} onChange={handleChange} />
               </div>
               <textarea name="observacao" value={formData.observacao} onChange={handleChange} className="w-full p-3 border rounded-xl" placeholder="Observações..." rows="3"></textarea>
            </div>
          )}
        </div>

        {/* RODAPÉ */}
        <div className="mt-6 pt-4 border-t flex justify-between items-center">
          {step > 1 ? (<button onClick={() => setStep(step - 1)} className="flex items-center text-gray-500 font-medium hover:text-gray-800 transition-colors"><ArrowLeft size={18} className="mr-1"/> Voltar</button>) : (<button onClick={() => navigate('/')} className="text-red-400 font-medium text-sm">Cancelar</button>)}
          {step < totalSteps ? 
             <button onClick={handleNext} className="bg-[#b26590] text-white px-6 py-2 rounded-lg font-bold shadow-md hover:bg-[#914d73]">Próximo</button> 
             : 
             <button onClick={handleSubmit} disabled={isSaving} className="bg-[#e67a41] text-white px-8 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg hover:bg-[#cf622b]">{isSaving ? 'ENVIANDO...' : 'FINALIZAR'} <CheckCircle size={18}/></button>
          }
        </div>
      </div>
    </div>
  );
}

function InputGroup({ label, name, value, onChange, type = "text", placeholder = "", autoFocus=false, list, maxLength }) {
  return (<div className="flex flex-col space-y-1"><label className="text-xs font-bold text-gray-600 uppercase">{label}</label><input type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} autoFocus={autoFocus} list={list} maxLength={maxLength} className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-[#b26590] outline-none text-gray-800 shadow-sm" /></div>);
}
function SelectGroup({ label, name, value, onChange, options = [], isDark=false }) {
  return (<div className="flex flex-col space-y-1"><label className={`text-xs font-bold uppercase ${isDark?'text-white':'text-gray-600'}`}>{label}</label><select name={name} value={value} onChange={onChange} className={`w-full p-3 border rounded-xl outline-none shadow-sm appearance-none ${isDark?'text-gray-800':''}`}><option value="">Selecionar...</option>{options.map(o=><option key={o} value={o}>{o}</option>)}</select></div>);
}
function Checkbox({ label, name, checked, onChange }) {
  return (<label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600 hover:text-gray-900 transition-colors"><input type="checkbox" name={name} checked={checked} onChange={onChange} className="w-4 h-4 accent-[#b26590]" /> {label}</label>);
}