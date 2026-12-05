import { useState } from 'react';
import Logo from './Logo.jsx';
import { SESS_KEY } from '../session.js';

const PERFIS = [
  ['estagiario', 'Estagiário'],
  ['analista', 'Analista'],
  ['diretor', 'Diretor (pleno)'],
  ['contador', 'Contador (escritório externo)'],
  ['cliente', 'Cliente (portal)'],
];

export default function Login({ ready, onEnter }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [role, setRole] = useState('diretor');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState('');

  const entrar = (user, cert = false) => {
    const nome = user.trim();
    if (!nome) return setErro('Informe o usuário.');
    const s = { u: nome, role, cert };
    try { sessionStorage.setItem(SESS_KEY, JSON.stringify(s)); } catch { /* navegação privada */ }
    onEnter(s);
  };

  return (
    <div id="login">
      <section className="lgl">
        <svg className="lgdeco" viewBox="0 0 520 360" aria-hidden="true">
          <defs>
            <linearGradient id="dg" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#C99A2E" /><stop offset="1" stopColor="#F0CB6A" />
            </linearGradient>
          </defs>
          <g fill="#fff" fillOpacity=".07">
            <rect x="230" y="250" width="46" height="110" rx="6" /><rect x="292" y="200" width="46" height="160" rx="6" />
            <rect x="354" y="140" width="46" height="220" rx="6" /><rect x="416" y="70" width="46" height="290" rx="6" />
          </g>
          <path d="M0 330 C140 300 300 230 520 40" fill="none" stroke="url(#dg)" strokeWidth="3" />
          <path d="M0 352 C160 330 330 270 520 110" fill="none" stroke="url(#dg)" strokeOpacity=".4" strokeWidth="1.6" />
        </svg>
        <Logo />
        <div>
          <h2>Tecnologia e expertise para uma contabilidade <em>mais eficiente.</em></h2>
          <p>Escrituração, fiscal, departamento pessoal e portal do cliente em um só lugar, com a rotina de um escritório de verdade.</p>
        </div>
        <div className="chips"><span>Contábil</span><span>Fiscal</span><span>Pessoal</span><span>Portal</span></div>
      </section>

      <section className="lgr">
        <form className="lgcard" autoComplete="off" noValidate onSubmit={(e) => { e.preventDefault(); entrar(u); }}>
          <div>
            <h1>Acesse o Sistema</h1>
            <p className="sub">Informe suas credenciais para continuar</p>
          </div>
          <div className="f">
            <label htmlFor="lg-u">Usuário</label>
            <input id="lg-u" autoFocus autoComplete="username" placeholder="Seu nome ou usuário" maxLength={40}
              value={u} onChange={(e) => { setU(e.target.value); setErro(''); }} />
          </div>
          <div className="f">
            <label htmlFor="lg-p">Senha</label>
            <div className="pw">
              <input id="lg-p" type={ver ? 'text' : 'password'} autoComplete="current-password" placeholder="Senha" maxLength={60}
                value={p} onChange={(e) => setP(e.target.value)} />
              <button type="button" aria-label="Mostrar ou ocultar a senha" onClick={() => setVer(!ver)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>
          <div className="f">
            <label htmlFor="lg-r">Entrar como</label>
            <select id="lg-r" value={role} onChange={(e) => setRole(e.target.value)}>
              {PERFIS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
          </div>
          {erro && <div className="lgerr" role="alert">{erro}</div>}
          <button type="submit" className="btn primary" disabled={!ready}>{ready ? 'Entrar' : 'Carregando…'}</button>
          <div className="lgor">ou</div>
          <button type="button" className="btn cert" disabled={!ready} onClick={() => entrar(u || 'Certificado digital (simulado)', true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" /><path d="M9 12l2 2 4-4" />
            </svg>
            Acesso com Certificado Digital
          </button>
          <div className="lgnote">Ambiente de estudo: não há senha real. Digite qualquer usuário e senha e escolha o perfil que quer treinar. Não digite dados reais de clientes.</div>
          <div className="lgfoot">Emet Desenvolvimento Contábil · Versão 1.0.0</div>
        </form>
      </section>
    </div>
  );
}
