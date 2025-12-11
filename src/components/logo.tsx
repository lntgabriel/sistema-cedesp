import logo from '../assets/logo.png';

export function Logo() {
  return (
    <div className="flex justify-center">
      <img 
        src={logo} 
        alt="Rede comunitá" 
        className="h-16" 
        style={{ 
          mixBlendMode: 'multiply',
          filter: 'brightness(1.1) contrast(1.1)'
        }} 
      />
    </div>
  );
}