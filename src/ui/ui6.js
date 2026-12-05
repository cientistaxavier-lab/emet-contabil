/* ===== Emet · área de trabalho: abas, busca rápida (Ctrl K), barra de status, painel do Diário, atalhos ===== */
UI.wt=UI.wt||[];UI.wtOn=null;
const modNome=id=>(MODS.find(m=>m.id===id)||{n:id}).n;
const cliCurto=id=>{const c=G('clients',id);return c?c.nome.replace(/\s+(ltda|s\.?a\.?|me|epp|eireli)\.?$/i,'').slice(0,22):''};
function trackTab(){
 if(Me.role==='cliente'){UI.wtOn=null;return}
 const id=UI.mod+'@'+Store.co;let t=UI.wt.find(x=>x.id===id);
 if(UI.wtOn&&UI.wtOn!==id){const prev=UI.wt.find(x=>x.id===UI.wtOn);if(prev)prev.tab=clone(UI.tab)}
 if(!t){t={id,mod:UI.mod,co:Store.co,tab:clone(UI.tab)};UI.wt.push(t);if(UI.wt.length>8){const i=UI.wt.findIndex(x=>x.id!==id&&x.id!==UI.wtOn);UI.wt.splice(i<0?0:i,1)}}
 else if(UI.wtOn===id)t.tab=clone(UI.tab);
 UI.wtOn=id}
function chromeData(){const cfg=CFG()||{},cl=G('clients',Store.co);const reg={simples:'Simples Nacional',presumido:'Lucro Presumido',real:'Lucro Real'}[cfg.regime]||'—';
 const ls=Store.lastSave?Store.lastSave.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—';
 return{hidden:Me.role==='cliente'||!UI.wt.length,tabs:UI.wt.map(t=>({id:t.id,label:modNome(t.mod),sub:cliCurto(t.co),on:t.id===UI.wtOn})),
  status:{db:Store.mode==='db',empresa:(cl&&cl.nome)||cfg.nome||'—',regime:reg,comp:mesCurto(UI.ym),fechada:isClosed(UI.ym),perfil:ROLES[Me.role],salvo:ls}}}
/* a barra de abas e a barra de status são componentes React (src/components/WorkTabs.jsx e StatusBar.jsx): aqui só publicamos os dados */
function chromeUpdate(){trackTab();if(typeof tourAuto==='function')tourAuto();if(typeof diaAuto==='function')diaAuto();const d=chromeData();window.__emetChrome=d;window.dispatchEvent(new CustomEvent('emet:chrome',{detail:d}))}
A['wt-go']=el=>act(async()=>{const t=UI.wt.find(x=>x.id===el.dataset.id);if(!t)return;const prev=UI.wt.find(x=>x.id===UI.wtOn);if(prev)prev.tab=clone(UI.tab);
 if(t.co!==Store.co)await Store.switchCo(t.co);UI.nfId=null;UI.nf=null;UI.pcId=null;UI.pcRep=null;Object.assign(UI.tab,t.tab||{});UI.mod=t.mod;UI.wtOn=t.id;if(location.hash!=='#'+t.mod)location.hash=t.mod},false);
A['wt-x']=el=>{const i=UI.wt.findIndex(x=>x.id===el.dataset.id);if(i<0||UI.wt.length<2)return;const wasOn=UI.wt[i].id===UI.wtOn;UI.wt.splice(i,1);if(wasOn){UI.wtOn=null;const n=UI.wt[Math.min(i,UI.wt.length-1)];A['wt-go']({dataset:{id:n.id}})}else{UI._force=true;render();UI._force=false}};
/* salvamento */
{const _ap=Store.apply;Store.apply=async function(...a){const r=await _ap.apply(this,a);Store.lastSave=new Date();return r}}

/* busca rápida */
function qsSearch(q){q=String(q||'').trim().toLowerCase();const out=[];const has=s=>String(s||'').toLowerCase().includes(q);
 const mods=MODS.filter(m=>Me.role!=='cliente'||m.id==='portal');
 if(!q){mods.slice(0,8).forEach(m=>out.push({g:'Ir para',t:m.n,s:m.g||'Início',a:'mod',v:m.id}));return out}
 mods.filter(m=>has(m.n)||has(m.g)).forEach(m=>out.push({g:'Módulos',t:m.n,s:m.g||'Início',a:'mod',v:m.id}));
 const extra=[['SPED e declarações','fiscal','sped','fi2'],['Obrigações acessórias','fiscal','obrig','fi2'],['Balancete','contabil','bal','ct'],['DRE','contabil','dre','ct'],['Razão','contabil','razao','ct'],['Conciliação bancária','financeiro','banco','fi'],['Exame CRC','academia','crc','ac']];
 extra.filter(x=>has(x[0])).forEach(x=>out.push({g:'Telas',t:x[0],s:modNome(x[1]),a:'tab',v:x[1]+'|'+x[2]+'|'+x[3]}));
 if(Me.role!=='cliente')clientesAll().filter(c=>has(c.nome)||has(c.cnpj)||has(digits(c.cnpj)&&q.replace(/\D/g,'')&&digits(c.cnpj).includes(q.replace(/\D/g,'')))).slice(0,6).forEach(c=>out.push({g:'Clientes',t:c.nome,s:c.cnpj||'',a:'cli',v:c.id}));
 GLOSSARIO.filter(g=>has(g[0])||has(g[1])).slice(0,4).forEach(g=>out.push({g:'Glossário',t:g[0],s:g[2],a:'gloss',v:g[0]}));
 ACC.filter(a=>has(a.c)||has(a.n)).slice(0,6).forEach(a=>out.push({g:'Contas',t:a.c+' · '+a.n,s:'Abrir razão',a:'conta',v:a.c}));
 list('nfs').filter(n=>has(n.h&&n.h.numero)||has(n.d&&n.d.nome)).slice(0,5).forEach(n=>out.push({g:'Notas',t:'NF '+(n.h.numero||'')+' · '+((n.d||{}).nome||''),s:n.status,a:'mod',v:'vendas'}));
 list('entries').filter(e=>has(e.hist)).slice(0,5).forEach(e=>out.push({g:'Lançamentos',t:e.hist,s:fmtData(e.data),a:'lanc',v:ymOf(e.data)}));
 return out.slice(0,24)}
function qsRender(q){const r=qsSearch(q);UI.qs=r;let g='',h='';r.forEach((x,i)=>{if(x.g!==g){g=x.g;h+=`<div class="qg">${esc(g)}</div>`}h+=`<button type="button" class="qr${i===0?' on':''}" data-a="qs-do" data-i="${i}"><b>${esc(x.t)}</b><span>${esc(x.s)}</span></button>`});$('#qs-res').innerHTML=h||'<p class="muted" style="padding:10px">Nada encontrado.</p>'}
A['qs-open']=()=>{if(!$('#modal').hidden&&UI.modal&&!UI.modal.opt.qs)return;openModal('Buscar',`<input id="qs-in" data-a="qs-in" placeholder="Cliente, nota, lançamento, conta ou tela…" autocomplete="off" aria-label="Buscar"><div id="qs-res" class="qs"></div><p class="muted small"><kbd>↑</kbd> <kbd>↓</kbd> navegam · <kbd>Enter</kbd> abre · <kbd>Esc</kbd> fecha</p>`,null,{onSubmit:false,qs:true,noFocus:true});qsRender('');const i=$('#qs-in');if(i)i.focus()};
A['qs-do']=el=>{const x=(UI.qs||[])[+el.dataset.i];if(!x)return;closeModal();
 if(x.a==='mod')go(x.v);
 else if(x.a==='tab'){const[m,t,g]=x.v.split('|');go(m,t,g)}
 else if(x.a==='cli')act(async()=>{await Store.switchCo(x.v);UI.nfId=null;UI.nf=null;UI.pcId=null;UI.pcRep=null},false);
 else if(x.a==='conta'){UI.razao.code=x.v;UI.razao.all=false;go('contabil','razao','ct')}
 else if(x.a==='gloss'){UI.gl={q:x.v};go('academia','gloss','ac')}
 else if(x.a==='lanc'){UI.ym=x.v;go('contabil','diario','ct')}};
document.addEventListener('input',ev=>{if(ev.target&&ev.target.id==='qs-in')qsRender(ev.target.value)});
document.addEventListener('keydown',ev=>{
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){if($('#login')&&!$('#login').hidden)return;ev.preventDefault();A['qs-open']();return}
 if(UI.modal&&UI.modal.opt&&UI.modal.opt.qs){const rs=[...document.querySelectorAll('#qs-res .qr')];const cur=rs.findIndex(b=>b.classList.contains('on'));
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();const n=Math.max(0,Math.min(rs.length-1,cur+(ev.key==='ArrowDown'?1:-1)));rs.forEach((b,i)=>b.classList.toggle('on',i===n));rs[n]&&rs[n].scrollIntoView({block:'nearest'})}
  else if(ev.key==='Enter'){ev.preventDefault();const b=rs[cur<0?0:cur];if(b)A['qs-do'](b)}
  return}
 if(ev.key==='F2'&&!(UI.modal)&&can('lancManual')&&Me.role!=='cliente'){ev.preventDefault();UI.tab.ct='diario';UI.mod='contabil';UI._force=true;render();UI._force=false;A['lanc-new']()}});

/* Diário: indicadores e painel lateral */
function diarioKpis(es){const d=r2(es.reduce((s,e)=>s+e.linhas.filter(l=>l.l==='D').reduce((t,l)=>t+l.v,0),0)),c=r2(es.reduce((s,e)=>s+e.linhas.filter(l=>l.l==='C').reduce((t,l)=>t+l.v,0),0)),sem=es.filter(e=>!e.origem).length;
 return `<div class="kpis sm">${kpi(money(d),'Total de débitos')}${kpi(money(c),'Total de créditos')}${kpi(String(es.length),'Lançamentos no mês')}${kpi(String(sem),'Manuais (sem documento)',sem?'':'')}</div>`}
function diarioSide(){const ck=closeChecks(UI.ym),ok=ck.filter(c=>c.ok).length,pc=ck.length?Math.round(ok/ck.length*100):0;
 const ob=obrigacoes(UI.ym).filter(o=>o.status==='pendente').slice(0,4);
 const rt=(rentabilidade(UI.ym).find(x=>x.c.id===Store.co));
 return `<aside class="dside"><div class="card stack"><h2>Conferência do fechamento</h2><div class="bar"><i style="width:${pc}%"></i></div><p class="muted small">${ok} de ${ck.length} itens prontos</p>${ck.map(c=>`<div class="sck"><b class="${c.ok?'y':'x'}">${c.ok?'✓':'✕'}</b><span>${esc(c.t)}</span></div>`).join('')}${btn('go-fech','Abrir fechamento',{k:'sm'})}</div>
 <div class="card stack"><h2>Prazos de ${mesCurto(UI.ym)}</h2>${ob.map(o=>`<div class="sck"><span class="pill ${o.atraso?'err':'warn'}">${fmtData(o.venc).slice(0,5)}</span><span>${esc(o.nome)}</span></div>`).join('')||'<p class="muted small">Nenhuma obrigação pendente.</p>'}${btn('go-obrig','Ver obrigações',{k:'sm'})}</div>
 ${rt&&rt.rec?`<div class="card stack"><h2>Rentabilidade do cliente</h2><div class="row between small"><span>Honorário</span><b class="mono">${money(rt.rec)}</b></div><div class="row between small"><span>Custo (${String(rt.h).replace('.',',')} h)</span><b class="mono">${money(rt.custo)}</b></div><div class="bar"><i style="width:${Math.max(0,Math.min(100,rt.rec?Math.round(rt.margem/rt.rec*100):0))}%"></i></div><p class="muted small">Margem ${rt.rec?pct(rt.margem/rt.rec*100,1):'—'}</p></div>`:''}</aside>`}
A['go-fech']=()=>go('contabil','fech','ct');A['go-obrig']=()=>go('fiscal','obrig','fi2');
