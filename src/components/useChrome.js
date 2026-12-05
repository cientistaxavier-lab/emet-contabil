import { useEffect, useState } from 'react';

// Dados da barra de abas e da barra de status, publicados pelo motor (evento emet:chrome).
export default function useChrome() {
  const [chrome, setChrome] = useState(() => window.__emetChrome || null);
  useEffect(() => {
    const on = (e) => setChrome(e.detail);
    window.addEventListener('emet:chrome', on);
    return () => window.removeEventListener('emet:chrome', on);
  }, []);
  return chrome;
}

export const acao = (nome, dataset = {}) => window.__emet && window.__emet.A[nome]({ dataset });
