import { ArrowRight } from 'lucide-react';
import { Logo } from './logo';

interface HomeScreenProps {
  onSelectProfile: (profile: 'servidor' | 'educador' | 'educando') => void;
}

export function HomeScreen({ onSelectProfile }: HomeScreenProps) {
  const profiles = [
    { id: 'servidor' as const, label: 'Sou Servidor' },
    { id: 'educador' as const, label: 'Sou Educador' },
    { id: 'educando' as const, label: 'Sou Educando' },
  ];

  return (
    <div className="min-h-screen flex flex-col px-6 py-8">
      {/* Logo e Boas-vindas */}
      <div className="flex flex-col items-center mb-12">
        <Logo />
        <div className="mt-8 text-center">
          <h2 className="mb-2" style={{ color: '#b26590' }}>Bem-vindo de volta!</h2>
          <p style={{ color: '#e67a41' }}>Escolha seu perfil para acessar o sistema.</p>
        </div>
      </div>

      {/* Cards de Perfil */}
      <div className="flex flex-col gap-4 mb-6">
        {profiles.map((profile) => (
          <button
            key={profile.id}
            onClick={() => onSelectProfile(profile.id)}
            className="rounded-2xl p-6 shadow-md hover:shadow-lg transition-shadow flex items-center justify-between group"
            style={{ backgroundColor: '#F9F9F9' }}
          >
            <span style={{ color: '#b26590' }}>{profile.label}</span>
            <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" style={{ color: '#e67a41' }} />
          </button>
        ))}
      </div>

      {/* Seção de Inscrição */}
      <div className="mb-8">
        <p className="text-center mb-4" style={{ color: '#e67a41' }}>
          Ainda não tem acesso? Faça sua inscrição para começar a usar a plataforma.
        </p>
        <button
          onClick={() => window.open('https://example.com/inscricao', '_blank')}
          className="w-full border-2 rounded-2xl py-4 px-6 transition-colors"
          style={{ borderColor: '#f0a325', color: '#e67a41' }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fef5f0'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          Fazer inscrição
        </button>
      </div>

      {/* Rodapé */}
      <div className="mt-auto pt-8 flex flex-col items-center gap-2">
        <p style={{ color: '#b26590' }}>Suporte e atendimento</p>
        <div className="flex flex-col items-center gap-1">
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
    </div>
  );
}