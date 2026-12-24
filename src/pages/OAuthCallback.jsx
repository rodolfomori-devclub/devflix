import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const OAuthCallback = () => {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  const { vault } = useAuth();
  const exchange = useRef(null);

  useEffect(() => {
    // O código é de uso único, inclusive quando o StrictMode repete o efeito.
    let active = true;
    exchange.current ??= vault.handleCallback();
    exchange.current.then(success => {
      if (!active) return;
      if (!success || !vault.getUser()) {
        setError('Seu acesso não foi confirmado. Inicie o login novamente.');
        return;
      }
      navigate('/admin/dev', { replace: true });
    }).catch(() => {
      if (active) setError('Erro ao processar autenticação. Tente novamente.');
    });
    return () => { active = false; };
  }, [navigate, vault]);

  if (error) {
    return (
      <div className="min-h-screen bg-netflix-black flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-netflix-dark p-8 rounded-lg shadow-xl text-center">
          <div className="text-netflix-red mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Erro de Autenticação</h1>
          <p className="text-gray-400 mb-6">{error}</p>
          <button
            onClick={() => navigate('/admin/dev')}
            className="px-6 py-3 bg-netflix-red text-white rounded-md hover:bg-red-700 transition-colors"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-netflix-black flex items-center justify-center px-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-netflix-red mx-auto mb-4"></div>
        <h1 className="text-2xl font-bold text-white mb-2">Autenticando...</h1>
        <p className="text-gray-400">Por favor, aguarde enquanto processamos seu login.</p>
      </div>
    </div>
  );
};

export default OAuthCallback;
