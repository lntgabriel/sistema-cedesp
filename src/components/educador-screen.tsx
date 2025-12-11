import { useState } from 'react';
import { ArrowLeft, Mail, Lock } from 'lucide-react';
import { Logo } from './logo';

interface EducadorScreenProps {
  onBack: () => void;
}

export function EducadorScreen({ onBack }: EducadorScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Fazendo login como Educador...');
  };

  const handleGovBrLogin = () => {
    alert('Redirecionando para autenticação GOV.BR...');
  };

  return (
    <div className="min-h-screen flex flex-col px-6 py-8">
      {/* Botão Voltar */}
      <button
        onClick={onBack}
        className="self-start mb-6 flex items-center gap-2 transition-colors"
        style={{ color: '#e67a41' }}
        onMouseEnter={(e) => e.currentTarget.style.color = '#b26590'}
        onMouseLeave={(e) => e.currentTarget.style.color = '#e67a41'}
      >
        <ArrowLeft className="w-5 h-5" />
        <span>Voltar</span>
      </button>

      {/* Logo */}
      <div className="flex justify-center mb-12">
        <Logo />
      </div>

      {/* Conteúdo */}
      <div className="flex-1">
        <div className="text-center mb-8">
          <h2 className="mb-3" style={{ color: '#b26590' }}>Acesso do Educador</h2>
          <p style={{ color: '#e67a41' }}>Faça login para acessar materiais, diários e relatórios.</p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleLogin} className="flex flex-col gap-4 mb-6">
          <div className="rounded-2xl p-4 shadow-md flex items-center gap-3" style={{ backgroundColor: '#F9F9F9' }}>
            <Mail className="w-5 h-5" style={{ color: '#f0a325' }} />
            <input
              type="email"
              placeholder="Email institucional"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 outline-none bg-transparent"
              style={{ color: '#b26590' }}
              required
            />
          </div>

          <div className="rounded-2xl p-4 shadow-md flex items-center gap-3" style={{ backgroundColor: '#F9F9F9' }}>
            <Lock className="w-5 h-5" style={{ color: '#f0a325' }} />
            <input
              type="password"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="flex-1 outline-none bg-transparent"
              style={{ color: '#b26590' }}
              required
            />
          </div>

          <button
            type="submit"
            className="text-white rounded-2xl py-4 px-6 transition-colors shadow-md"
            style={{ backgroundColor: '#b26590' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#a0567e'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#b26590'}
          >
            Entrar
          </button>
        </form>

        {/* Link Esqueci Senha */}
        <div className="text-center mb-6">
          <button className="hover:underline" style={{ color: '#e67a41' }}>
            Esqueci minha senha
          </button>
        </div>
      </div>

      {/* Rodapé */}
      <div className="mt-auto pt-8 flex flex-col items-center gap-1">
        <a 
          href="tel:27517667" 
          className="hover:underline" 
          style={{ color: '#e67a41' }}
        >
          Contato: (11) 2751-7667
        </a>
        <a 
          href="https://wa.me/5511912002741" 
          className="hover:underline" 
          style={{ color: '#e67a41' }}
        >
          WhatsApp: (11) 91200-2741
        </a>
      </div>
    </div>
  );
}