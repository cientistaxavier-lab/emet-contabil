import { useEffect, useState } from 'react';
import Shell from './components/Shell.jsx';
import Login from './components/Login.jsx';
import { readSession } from './session.js';

let legacyStarted = false;

export default function App() {
  const [ready, setReady] = useState(Boolean(window.__emet));
  const [sess, setSess] = useState(readSession);

  useEffect(() => {
    const onReady = () => setReady(true);
    const onLogout = () => setSess(null);
    window.addEventListener('emet:ready', onReady);
    window.addEventListener('emet:logout', onLogout);
    // O motor e as telas legadas só iniciam depois que o Shell existe no DOM.
    if (!legacyStarted) {
      legacyStarted = true;
      import('virtual:emet-legacy');
    }
    return () => {
      window.removeEventListener('emet:ready', onReady);
      window.removeEventListener('emet:logout', onLogout);
    };
  }, []);

  const entrar = (s) => {
    window.__emet.entrar(s);
    setSess(s);
  };

  return (
    <>
      <Shell />
      {!sess && <Login ready={ready} onEnter={entrar} />}
    </>
  );
}
