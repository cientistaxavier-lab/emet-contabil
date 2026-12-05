/* ===== Emet · identidade visual (logo) e sessão. O login em si é um componente React (src/components/Login.jsx) ===== */
const BRAND='Emet',BRAND_SUB='Desenvolvimento Contábil';
function logoMark(){return `<svg width="38" height="38" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lgG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#C99A2E"/><stop offset="1" stop-color="#F0CB6A"/></linearGradient></defs><rect x="5" y="27" width="9" height="16" rx="2.2" fill="#fff" fill-opacity=".92"/><rect x="18" y="19" width="9" height="24" rx="2.2" fill="#fff"/><rect x="31" y="9" width="9" height="34" rx="2.2" fill="url(#lgG)"/><path d="M3 33 C13 17 29 9 45 4" fill="none" stroke="url(#lgG)" stroke-width="2.6" stroke-linecap="round"/><circle cx="45" cy="4" r="2.2" fill="#F0CB6A"/></svg>`}
const logoHtml=()=>`<span class="logo" role="img" aria-label="${BRAND} ${BRAND_SUB}">${logoMark()}<span class="lw"><b>${BRAND}</b><small>${BRAND_SUB}</small></span></span>`;
const iniciais=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
const SESS_KEY='emet.sess';
const sessGet=()=>{try{return JSON.parse(sessionStorage.getItem(SESS_KEY)||'null')}catch(e){return null}};
const sessSet=v=>{try{if(v)sessionStorage.setItem(SESS_KEY,JSON.stringify(v));else sessionStorage.removeItem(SESS_KEY)}catch(e){}};
function aplicarSessao(s){if(Me.local&&s.u)Me.nome=s.u;if((Me.local||Me.owner)&&ROLES[s.role])Me.viewAs=s.role}
/* API usada pelo React (Login e botão Sair) */
function emetEntrar(s){sessSet(s);aplicarSessao(s);if(Me.role==='cliente')UI.mod='portal';UI._force=true;render();UI._force=false}
function emetSair(){sessSet(null);Me.viewAs=null;if(Me.local)Me.nome='Você';window.dispatchEvent(new Event('emet:logout'))}
A['logout']=()=>emetSair();
