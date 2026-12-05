import { memo } from 'react';
import WorkTabs from './WorkTabs.jsx';
import StatusBar from './StatusBar.jsx';

/*
 * Estrutura da página. Os nós #brand, #nav, #sidefoot, #top, #main, #modal e #toasts são
 * preenchidos pelas telas legadas (innerHTML), por isso o React os renderiza vazios e nunca
 * os atualiza (memo). #wtabs e #status já são componentes React.
 */
function Shell() {
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) m.focus(); }}>Pular para o conteúdo</a>
      <div id="app">
        <aside id="side">
          <div className="brand" id="brand" />
          <nav id="nav" aria-label="Módulos" />
          <div id="sidefoot" />
        </aside>
        <div id="wrap">
          <header id="top" />
          <WorkTabs />
          <main id="main" tabIndex={-1}>
            <div className="card"><h2>Carregando…</h2></div>
          </main>
          <StatusBar />
        </div>
      </div>
      <div id="modal" hidden />
      <div id="toasts" aria-live="polite" />
    </>
  );
}

export default memo(Shell);
