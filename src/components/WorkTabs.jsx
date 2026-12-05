import useChrome, { acao } from './useChrome.js';

export default function WorkTabs() {
  const c = useChrome();
  const tabs = c ? c.tabs : [];
  return (
    <div id="wtabs" hidden={!c || c.hidden}>
      {tabs.map((t) => (
        <div key={t.id} className={'wtab' + (t.on ? ' on' : '')}>
          <button type="button" onClick={() => acao('wt-go', { id: t.id })}>
            {t.label}
            {t.sub && <span> · {t.sub}</span>}
          </button>
          {tabs.length > 1 && (
            <button type="button" className="wx" aria-label="Fechar aba" onClick={() => acao('wt-x', { id: t.id })}>×</button>
          )}
        </div>
      ))}
      <button type="button" className="wplus" title="Abrir (Ctrl K)" onClick={() => acao('qs-open')}>＋</button>
    </div>
  );
}
