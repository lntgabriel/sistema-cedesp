import { useState } from 'react'
import { useForm } from 'react-hook-form' // Você já tem isso instalado
import { User, Shield, PenTool, Lock } from 'lucide-react'

// DEFININDO OS TIPOS DE PERMISSÃO
type NivelPermissao = 'EDUCANDO' | 'EDUCADOR' | 'DIRETOR';

function App() {
  // Estado para simular quem está logado (Começa como Educador)
  const [permissaoAtual, setPermissaoAtual] = useState<NivelPermissao>('EDUCADOR');
  
  // Hook do formulário (Gerencia os dados)
  const { register, handleSubmit } = useForm({
    defaultValues: {
      nomeCompleto: "João Silva da Costa",
      email: "joao.silva@email.com",
      statusMatricula: "Aguardando",
      vagasDisponiveis: 10,
      observacaoDiretoria: "Aluno com documentação pendente"
    }
  });

  const onSubmit = (data: any) => {
    console.log("Dados enviados:", data);
    alert("Dados salvos com sucesso! (Olhe o console F12)");
  };

  // Funções para verificar se pode editar
  const podeEditarDadosBasicos = permissaoAtual === 'EDUCADOR' || permissaoAtual === 'DIRETOR';
  const podeEditarAdministrativo = permissaoAtual === 'DIRETOR';

  return (
    <div className="min-h-screen p-8 flex flex-col items-center gap-6">
      
      {/* --- SIMULADOR DE LOGIN (SÓ PRA VC TESTAR) --- */}
      <div className="bg-white p-4 rounded-lg shadow-md border-l-4 border-blue-500 w-full max-w-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="text-blue-500" />
          <span className="font-bold">Modo de Visualização:</span>
        </div>
        <select 
          className="p-2 border rounded bg-gray-50"
          value={permissaoAtual} 
          onChange={(e) => setPermissaoAtual(e.target.value as NivelPermissao)}
        >
          <option value="EDUCANDO">Nível 1: Educando (Só Vê)</option>
          <option value="EDUCADOR">Nível 2: Educador (Edita Básico)</option>
          <option value="DIRETOR">Nível 3: Diretor (Deus)</option>
        </select>
      </div>

      {/* --- FICHA CADASTRAL --- */}
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Cabeçalho */}
        <div className="bg-[#b26590] p-6 text-white">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <User /> Ficha do Atendido
          </h1>
          <p className="opacity-90">Gestão de Matrícula 2026</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          
          {/* GRUPO 1: DADOS BÁSICOS (Educador + Diretor mexem) */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-700 border-b pb-2">Dados Pessoais</h3>
            
            <div className="grid gap-2">
              <label className="text-sm font-medium">Nome Completo</label>
              <div className="relative">
                <input 
                  {...register('nomeCompleto')}
                  disabled={!podeEditarDadosBasicos}
                  className="w-full p-3 border rounded-md focus:ring-2 focus:ring-[#b26590] disabled:bg-gray-100 disabled:text-gray-500"
                />
                {!podeEditarDadosBasicos && <Lock className="w-4 h-4 absolute right-3 top-3.5 text-gray-400" />}
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">E-mail</label>
              <input 
                {...register('email')}
                disabled={!podeEditarDadosBasicos}
                className="w-full p-3 border rounded-md focus:ring-2 focus:ring-[#b26590] disabled:bg-gray-100 disabled:text-gray-500"
              />
            </div>
          </div>

          {/* GRUPO 2: DADOS DA DIRETORIA (Só Diretor mexe) */}
          <div className={`space-y-4 p-4 rounded-lg ${podeEditarAdministrativo ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`}>
            <h3 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
              <PenTool className="w-5 h-5" /> Área Administrativa
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Status Matrícula</label>
                <select 
                  {...register('statusMatricula')}
                  disabled={!podeEditarAdministrativo}
                  className="w-full p-3 border rounded-md bg-white disabled:bg-gray-200"
                >
                  <option value="Aguardando">Aguardando</option>
                  <option value="Ativo">Ativo</option>
                  <option value="Concluido">Concluído</option>
                </select>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-medium">Vagas no Curso</label>
                <input 
                  type="number"
                  {...register('vagasDisponiveis')}
                  disabled={!podeEditarAdministrativo}
                  className="w-full p-3 border rounded-md bg-white disabled:bg-gray-200"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Observações Internas</label>
              <textarea 
                {...register('observacaoDiretoria')}
                disabled={!podeEditarAdministrativo}
                rows={3}
                className="w-full p-3 border rounded-md bg-white disabled:bg-gray-200"
              />
            </div>
          </div>

          {/* BOTÃO SALVAR (Some se for educando) */}
          {permissaoAtual !== 'EDUCANDO' && (
            <button 
              type="submit"
              className="w-full bg-[#b26590] text-white p-4 rounded-lg font-bold hover:bg-[#964f77] transition-colors"
            >
              Salvar Alterações
            </button>
          )}

          {permissaoAtual === 'EDUCANDO' && (
            <div className="text-center text-sm text-gray-500 p-2 bg-yellow-50 border border-yellow-200 rounded">
              ⚠️ Visualização de aluno. Entre em contato com a secretaria para alterações.
            </div>
          )}

        </form>
      </div>
    </div>
  )
}

export default App