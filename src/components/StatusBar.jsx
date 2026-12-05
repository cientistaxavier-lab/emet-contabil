import useChrome from './useChrome.js';

export default function StatusBar() {
  const c = useChrome();
  const s = c && c.status;
  return (
    <footer id="status">
      {s && (
        <>
          <span><i className="dot" /><b>{s.db ? 'Banco compartilhado' : 'Local'}</b></span>
          <span>Empresa: <b>{s.empresa}</b></span>
          <span>Regime: <b>{s.regime}</b></span>
          <span>Competência: <b>{s.comp} · {s.fechada ? 'fechada' : 'aberta'}</b></span>
          <span>Perfil: <b>{s.perfil}</b></span>
          <span className="sr2"><kbd>Ctrl K</kbd> buscar · <kbd>F2</kbd> lançamento · Emet 1.0.0 · salvo às {s.salvo}</span>
        </>
      )}
    </footer>
  );
}
