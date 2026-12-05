/* ===== Emet · interface 1: base, painel, cadastros, compras ===== */
const $$$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const UI={mod:'painel',tab:{},ym:curYm,modal:null,nfId:null,nf:null,nfRep:null,nfGab:null,pcId:null,pcRecv:{},pcRep:null,pcGab:false,
 lab:{kind:'nfe',nf:null,rep:null,gab:null},razao:{code:'1.1.01',all:false},fil:{},qz:null,sp:null,cs:{i:0,lines:null,res:null,show:false},fo:{pr:0,in:{},res:null,emp:null,he:{}},blg:'mes',prof:{turns:[],busy:false,out:''},conc:{banco:'b1',sel:{}},busy:false,_dirty:false,_force:false,dl:null,smp:undefined,mf:{}};
const MODS=[
 {id:'painel',n:'Painel',g:''},{id:'escritorio',n:'Escritório',g:'Escritório'},{id:'portal',n:'Portal do cliente',g:'Escritório'},{id:'cadastros',n:'Cadastros e estoque',g:'Operação'},{id:'compras',n:'Compras',g:'Operação'},{id:'vendas',n:'Vendas e notas',g:'Operação'},
 {id:'financeiro',n:'Financeiro',g:'Financeiro'},{id:'contabil',n:'Contabilidade',g:'Contabilidade'},{id:'fiscal',n:'Fiscal',g:'Contabilidade'},
 {id:'folha',n:'Folha e pessoas',g:'Pessoas'},{id:'gestao',n:'Gestão e auditoria',g:'Gestão'},{id:'academia',n:'Academia',g:'Aprender'}];
const VIEWS={};
const getp=(o,p)=>p.split('.').reduce((a,k)=>a==null?a:a[k],o);
const setp=(o,p,v)=>{const ks=p.split('.');let a=o;ks.slice(0,-1).forEach(k=>{a=a[k]});a[ks[ks.length-1]]=v};
const money=n=>brl(n);
const CAN_WRITE=()=>Me.write!==false;

/* ---------- helpers de HTML ---------- */
const pill=(t,k)=>`<span class="pill ${k||''}">${esc(t)}</span>`;
const stK={aberto:'',pago:'ok',vencido:'err',cancelado:'',autorizada:'ok',aguardando:'warn',rejeitada:'err',rascunho:'',cancelada:'err',pedido:'',nota:'warn',entrada:'ok',fechado:'ok',reaberto:'warn',entregue:'ok',pendente:'warn'};
const stPill=s=>pill(s,stK[s]);
const btn=(a,label,o)=>{o=o||{};if(o.perm&&!can(o.perm))return '';const d=Object.entries(o.d||{}).map(([k,v])=>` data-${k}="${esc(v)}"`).join('');return `<button type="button" class="btn ${o.k||''}" data-a="${a}"${d}${o.dis?' disabled':''}${o.title?` title="${esc(o.title)}"`:''}>${label}</button>`};
const fld=(label,name,val,o)=>{o=o||{};const id='m-'+name.replace(/\W/g,'');return `<div class="f ${o.cls||''}"><label for="${id}">${label}</label><input id="${id}" name="${name}" class="${o.m?'mono':''}" value="${esc(val==null?'':val)}"${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.im?` inputmode="${o.im}"`:''}${o.type?` type="${o.type}"`:''}${o.dis?' disabled':''}>${o.hint?`<span class="hint">${o.hint}</span>`:''}</div>`};
const sel=(label,name,opts,val,o)=>{o=o||{};const id='m-'+name.replace(/\W/g,'');return `<div class="f ${o.cls||''}"><label for="${id}">${label}</label><select id="${id}" name="${name}"${o.dis?' disabled':''}>${opts.map(x=>{const v=Array.isArray(x)?x[0]:x,t=Array.isArray(x)?x[1]:x;return `<option value="${esc(v)}"${String(v)===String(val)?' selected':''}>${esc(t)}</option>`}).join('')}</select></div>`};
const UFOPT=[['','UF']].concat(Object.keys(UFS).map(u=>[u,u]));
function table(cols,rows,o){o=o||{};if(!rows.length)return `<p class="empty">${o.empty||'Nada por aqui ainda.'}</p>`;
 return `<div class="scroll"><table><thead><tr>${cols.map(c=>`<th class="${c.n?'n':''}">${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${cols.map(c=>`<td class="${c.n?'n':''}">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody>${o.foot?`<tfoot>${o.foot}</tfoot>`:''}</table></div>`}
const tabs=(g,items,cur)=>`<div class="tabs" role="tablist">${items.map(x=>`<button type="button" role="tab" aria-selected="${x[0]===cur}" class="${x[0]===cur?'on':''}" data-a="tab" data-g="${g}" data-v="${x[0]}">${esc(x[1])}</button>`).join('')}</div>`;
const curTab=(g,def,items)=>{const v=UI.tab[g]||def;return items.some(x=>x[0]===v)?v:items[0][0]};
const head=(t,sub,right)=>`<div class="head"><div><h1>${esc(t)}</h1>${sub?`<p class="muted">${sub}</p>`:''}</div><div class="row">${right||''}</div></div>`;
const kpi=(v,l,k,sub)=>`<div class="kpi ${k||''}"><span>${esc(l)}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
const note=t=>`<p class="note">${t}</p>`;
const noCo=()=>`<div class="card stack"><h2>Nenhuma empresa cadastrada</h2><p class="muted">Carregue os dados de exemplo em Gestão e auditoria, na aba Dados.</p></div>`;
const monthsList=()=>{const f=firstMonth();let a=f&&f<addMonths(curYm,-2)?f:addMonths(curYm,-2);const o=[];for(let m=a;m<=curYm;m=addMonths(m,1))o.push(m);return o};
const go=(mod,tab,g)=>{UI.mod=mod;if(tab&&g)UI.tab[g]=tab;if(location.hash!=='#'+mod)location.hash=mod;UI._force=true;render();UI._force=false;window.scrollTo(0,0)};

/* ---------- toasts, modais ---------- */
let _tt=null;
function toast(msg,k){const el=$('#toasts');const d=document.createElement('div');d.className='toast '+(k||'');d.textContent=msg;el.appendChild(d);setTimeout(()=>d.remove(),k==='err'?9000:4200)}
function showErr(m){const e=$('#modal-err');if(UI.modal&&e){e.textContent=m;e.hidden=false}else toast(m,'err')}
function openModal(title,body,onSubmit,opt){opt=opt||{};UI.modal={title,onSubmit,opt};
 $('#modal').innerHTML=`<div class="mback" data-a="modal-x"></div><div class="mbox ${opt.wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mhead"><h2>${esc(title)}</h2><button type="button" class="btn sm ghost" data-a="modal-x">Fechar</button></div><div class="mbody">${body}<div id="modal-err" class="res err" role="alert" hidden></div></div><div class="mfoot"><button type="button" class="btn" data-a="modal-x">${opt.onSubmit===false?'Fechar':'Cancelar'}</button>${onSubmit?`<button type="button" class="btn primary" data-a="modal-ok">${esc(opt.ok||'Salvar')}</button>`:''}</div></div>`;
 $('#modal').hidden=false;const f=$('#modal input,#modal select');if(f&&!opt.noFocus)f.focus()}
function closeModal(){UI.modal=null;$('#modal').hidden=true;$('#modal').innerHTML=''}
const mv=()=>{const o={};$$$('#modal [name]').forEach(el=>{const n=el.name;if(n.endsWith('[]')){const k=n.slice(0,-2);(o[k]=o[k]||[]).push(el.value)}else if(el.type==='checkbox')o[n]=el.checked;else o[n]=el.value});return o};
async function act(fn,ok){
 if(UI.busy)return;UI.busy=true;let res;
 try{const r=await fn();res=r===undefined?true:r;if(ok!==false)toast(typeof ok==='string'?ok:(r&&r.msg)||'Feito.','ok')}
 catch(e){res=undefined;if(e instanceof Queued)res=true;else if(e instanceof Err)showErr(e.message);else{console.error(e);showErr('Erro inesperado: '+(e&&e.message||e))}}
 finally{UI.busy=false;UI._force=true;render();UI._force=false}
 return res;
}
const confirmar=(titulo,texto,fn,okLabel)=>openModal(titulo,`<p>${texto}</p>`,async()=>{await fn()},{ok:okLabel||'Confirmar',noFocus:true});

/* ---------- casca: navegação e topo ---------- */
let _last={};
function setHtml(el,html,k){if(_last[k]===html)return;_last[k]=html;el.innerHTML=html}
function renderShell(){
 const groups=[];const modsV=Me.role==='cliente'?MODS.filter(m=>m.id==='portal'):MODS;modsV.forEach(m=>{let g=groups.find(x=>x.g===m.g);if(!g){g={g:m.g,items:[]};groups.push(g)}g.items.push(m)});
 const badge=m=>{let n=0;if(m==='vendas')n=list('nfs').filter(x=>x.status==='aguardando').length;if(m==='compras')n=list('purchases').filter(x=>x.status==='nota').length;if(m==='financeiro')n=list('titles').filter(t=>t.status==='aberto'&&t.venc<today).length;return n?`<span class="bdg">${n}</span>`:''};
 setHtml($('#nav'),groups.map(g=>`${g.g?`<div class="ngrp">${g.g}</div>`:''}${g.items.map(m=>`<a href="#${m.id}" class="${m.id===UI.mod?'on':''}"${m.id===UI.mod?' aria-current="page"':''}>${esc(m.n)}${badge(m.id)}</a>`).join('')}`).join(''),'nav');
 const ms=monthsList();
 const canSwitch=Me.local||Me.owner;const cls=clientesAll();const csel=cls.length&&(Me.role!=='cliente'||canSwitch)?`<div class="who"><span class="muted small">Cliente</span><select data-a="co" aria-label="Cliente aberto">${cls.map(c=>`<option value="${c.id}"${c.id===Store.co?' selected':''}>${esc(c.nome.slice(0,32))}</option>`).join('')}</select></div>`:'';
 setHtml($('#top'),`<div class="topl"><button type="button" class="qsbtn" data-a="qs-open" aria-label="Buscar"><span>Buscar…</span><kbd>Ctrl K</kbd></button><button type="button" class="hbtn txt" data-a="msg-open" aria-label="Mensagens">Mensagens${msgsNaoLidas(Me.role)?`<span class="badge">${msgsNaoLidas(Me.role)}</span>`:''}</button><button type="button" class="hbtn txt" data-a="duv-open" aria-label="Tirar dúvidas">Dúvidas</button><button type="button" class="hbtn" data-a="help-open" aria-label="Ajuda desta tela" title="Ajuda desta tela">?</button><button type="button" class="hbtn" data-a="a11y-open" aria-label="Acessibilidade" title="Acessibilidade">Aa</button><div class="hello"><span class="av">${esc(iniciais(Me.nome))}</span><div><b>Olá, ${esc(String(Me.nome).split(' ')[0])}</b><span>${new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})}</span></div></div><div class="ymsel"><button type="button" class="btn sm ghost" data-a="ym-prev" aria-label="Mês anterior">‹</button><label class="sr" for="ymsel">Competência</label><select id="ymsel" data-a="ym">${ms.map(m=>`<option value="${m}"${m===UI.ym?' selected':''}>${mesNome(m)}${isClosed(m)?' (fechado)':''}</option>`).join('')}</select><button type="button" class="btn sm ghost" data-a="ym-next" aria-label="Próximo mês">›</button></div></div>
  <div class="topr">${csel}<div class="who"><span class="muted small">${canSwitch?'Ver como':'Perfil'}</span>${canSwitch?`<select id="roleSel" data-a="role" aria-label="Perfil de uso">${Object.keys(ROLES).map(r=>`<option value="${r}"${r===Me.role?' selected':''}>${ROLES[r]}</option>`).join('')}</select>`:`<b>${esc(ROLES[Me.role])}</b>`}</div>
  <span class="pill ${Store.mode==='db'?'ok':'warn'}" title="${Store.mode==='db'?'Os dados ficam no banco do artefato e são compartilhados com quem abrir.':'Os dados ficam só neste navegador.'}">${Store.mode==='db'?'Banco compartilhado':'Só neste navegador'}</span></div>`,'top');
 const sd=$('#sidefoot');setHtml(sd,`<div class="ucard"><span class="av">${esc(iniciais(Me.nome))}</span><div><b>${esc(Me.nome)}</b><span>${esc(ROLES[Me.role])}${Me.viewAs&&Me.viewAs!==Me.base?' (simulado)':''}</span></div></div><button type="button" class="btn sm out" data-a="logout">Sair</button>`,'sf');
 chromeUpdate();const br=$('#brand');if(br&&!br.firstChild)br.innerHTML=logoHtml();
}
function render(){
 const ae=document.activeElement;
 if(!UI._force&&ae&&ae.closest&&ae.closest('#main')&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)){UI._dirty=true;return}
 UI._dirty=false;
 if(Me.role==='cliente'&&UI.mod!=='portal')UI.mod='portal';
 try{renderShell();
  if(Store.loading){$('#main').innerHTML='<div class="card stack"><h2>Carregando o banco de dados…</h2><p class="muted">Lendo os dados compartilhados do artefato.</p></div>';return}
  const h=VIEWS[UI.mod]();$('#main').innerHTML=h;if(VIEWS[UI.mod+'_after'])VIEWS[UI.mod+'_after']();
 }catch(e){console.error(e);$('#main').innerHTML=`<div class="card"><h2>Erro ao desenhar a tela</h2><p class="muted">${esc(e.message)}</p></div>`}
}
let _rt=null;const sched=()=>{clearTimeout(_rt);_rt=setTimeout(render,40)};

/* ---------- painel ---------- */
function fluxo(){
 const abertos=list('titles').filter(t=>t.status==='aberto');const base=new Date(today+'T12:00:00');const dow=(base.getDay()+6)%7;const mon=addDays(today,-dow);
 const weeks=[];for(let i=0;i<8;i++){const a=addDays(mon,i*7),b=addDays(a,6);weeks.push({a,b,r:0,p:0})}
 abertos.forEach(t=>{let w=weeks.find(x=>t.venc>=x.a&&t.venc<=x.b);if(!w&&t.venc<weeks[0].a)w=weeks[0];if(w){if(t.tipo==='receber')w.r+=t.valor;else w.p+=t.valor}});
 let s=bal('1.1.01');weeks.forEach(w=>{w.r=r2(w.r);w.p=r2(w.p);s=r2(s+w.r-w.p);w.s=s});return weeks;
}
function fluxoHtml(){
 const w=fluxo(),mx=Math.max(1,...w.flatMap(x=>[x.r,x.p]));const f=d=>d.slice(8)+'/'+d.slice(5,7);
 return `<div class="fx" role="img" aria-label="Fluxo de caixa projetado por semana">${w.map((x,i)=>`<div class="fxr"><span class="fxl">${i===0?'até ':''}${f(x.b)}</span><div class="fxb"><i class="in" style="width:${x.r/mx*100}%"></i><i class="out" style="width:${x.p/mx*100}%"></i></div><span class="fxv ${x.s<0?'neg':''}">${money(x.s)}</span></div>`).join('')}</div><div class="legend"><span><i class="sw in"></i>A receber</span><span><i class="sw out"></i>A pagar</span><span class="muted">Saldo projetado à direita. Vencidos entram na primeira semana.</span></div>`;
}
function fila(){
 const r=Me.role,F=[],cfg=CFG();const add=(t,d,mod,tab,g,k)=>F.push({t,d,mod,tab,g,k});
 const nq=list('nfs').filter(n=>n.status==='aguardando');
 const meus=nq.filter(n=>r==='diretor'||(r==='analista'&&num(n.tipo==='nfse'?n.s.valor:n.t.total)<=cfg.alcadaNF));
 if(meus.length&&(r==='analista'||r==='diretor'))add(meus.length+' nota(s) esperando '+(r==='diretor'?'sua aprovação':'sua revisão'),meus.map(n=>'nº '+n.h.numero+' ('+brl(n.tipo==='nfse'?num(n.s.valor):num(n.t.total))+')').join(', '),'vendas','notas','vn','warn');
 const dev=list('nfs').filter(n=>(n.status==='rascunho'&&n.devolvida)||n.status==='rejeitada');
 if(dev.length&&(r==='estagiario'||r==='analista'))add(dev.length+' nota(s) para corrigir','Devolvidas ou rejeitadas na transmissão.','vendas','notas','vn','err');
 const cn=list('purchases').filter(p=>p.status==='nota');if(cn.length&&r!=='contador')add(cn.length+' nota(s) de fornecedor para conferir','Confira as 3 vias antes de dar entrada.','compras','','','warn');
 const ped=list('purchases').filter(p=>p.status==='pedido');if(ped.length&&r!=='contador')add(ped.length+' pedido(s) de compra aguardando a nota','Registre a chegada da nota para iniciar a conferência.','compras','','','');
 const venc=list('titles').filter(t=>t.status==='aberto'&&t.venc<=today);
 if(venc.length&&(r==='analista'||r==='diretor'))add(venc.length+' título(s) vencido(s) ou vencendo hoje',brl(venc.reduce((s,t)=>s+t.valor,0)),'financeiro','','','err');
 const M0=addMonths(curYm,-1),fm=firstMonth();
 if(fm&&fm<=M0&&!isClosed(M0)){const ck=closeChecks(M0),ok=ck.filter(c=>c.ok).length;add('Fechamento de '+mesNome(M0)+': '+ok+' de '+ck.length+' itens prontos',ck.filter(c=>!c.ok).map(c=>c.t).join('; ')||'Pronto para o diretor fechar.','contabil','fech','ct',ok===ck.length?'ok':'warn')}
 if(r==='contador'||r==='analista'){const ob=[];for(let m=fm||curYm;m<curYm;m=addMonths(m,1))ob.push(...obrigacoes(m).filter(o=>o.status==='pendente'&&(r==='contador'?o.resp==='Contabilidade':o.resp==='Analista')));if(ob.length)add(ob.length+' obrigação(ões) a entregar','Veja prazos e atrasos no módulo Fiscal.','fiscal','obrig','fi',ob.some(o=>o.atraso>0)?'err':'warn')}
 {const ap=pendentesAprov();if(ap.length&&can('aprovar'))add(ap.length+' pedido(s) do estagiário aguardando sua aprovação',ap.slice(0,3).map(a=>a.desc).join('; '),'gestao','aprov','ge','warn');
  const rp=list('aprov').filter(a=>a.status==='reprovada');if(rp.length&&r==='estagiario')add(rp.length+' pedido(s) reprovado(s) para você refazer',rp.slice(0,3).map(a=>a.desc+' — '+(a.motivo||'')).join('; '),'gestao','aprov','ge','err');}
 const pd=list('pend').filter(p=>!p.ok&&p.q===r);if(pd.length)add(pd.length+' pendência(s) para o seu perfil',pd.map(p=>p.t).join('; '),'gestao','pend','ge','warn');
 const al=auditoria().filter(a=>a.sev==='alta');if(al.length&&(r==='diretor'||r==='analista'))add(al.length+' alerta(s) de gravidade alta na auditoria',al.map(a=>a.t).join('; '),'gestao','aud','ge','err');
 filaOffice(F,add);
 return F;
}
VIEWS.painel=function(){
 const cfg=CFG();
 if(!cfg)return head('Bem-vindo à Emet','Um ERP contábil para estudar a rotina de ponta a ponta.')+`<div class="card stack"><h2>Comece carregando uma empresa de exemplo</h2><p>A Emet nasce vazio. Os dados de exemplo criam a Aurora Tecnologia Comercial, com clientes, fornecedores, estoque, notas, folha e um mês anterior cheio de pendências para você fechar.</p>${can('seed')?`<div class="row">${btn('seed','Lucro Presumido',{k:'primary',d:{r:'presumido'}})}${btn('seed','Simples Nacional',{k:'',d:{r:'simples'}})}</div><p class="note">Escolha o regime com cuidado: ele define como notas, impostos e folha são calculados. Para trocar depois, apague tudo e recomece.</p>`:`<p class="note">${Me.write===false?'Seu acesso é só de leitura.':'Peça ao diretor para carregar os dados.'} ${Me.local?'':'Quem é o proprietário do artefato entra como diretor.'}</p>`}</div>`;
 const f=endOfMonth(UI.ym),from=UI.ym+'-01',D=dre(from,f);
 const ar=r2(list('titles').filter(t=>t.tipo==='receber'&&t.status==='aberto').reduce((s,t)=>s+t.valor,0)),ap=r2(list('titles').filter(t=>t.tipo==='pagar'&&t.status==='aberto').reduce((s,t)=>s+t.valor,0));
 const arv=r2(list('titles').filter(t=>t.tipo==='receber'&&t.status==='aberto'&&t.venc<today).reduce((s,t)=>s+t.valor,0));
 const F=fila(),tasks=ROTINAS[Me.role]||[];const dk=k=>today+':'+k;
 const feitas=tasks.filter(t=>Prog.d.done[dk(t.id)]).length;
 const MAP={notas:'vendas',contabil:'contabil',tributos:'fiscal',equipe:'gestao',folha:'folha'};
 return head('Painel de '+ROLES[Me.role],ROLE_DESC[Me.role])+
 `<div class="kpis">${kpi(money(bal('1.1.01')),'Caixa e bancos')}${kpi(money(ar),'A receber','',arv?`<span class="neg">${money(arv)} vencido</span>`:'em dia')}${kpi(money(ap),'A pagar')}${kpi(money(bal('1.1.03')),'Estoque a custo')}${kpi(money(D.rb),'Receita bruta de '+mesCurto(UI.ym))}${kpi(money(D.res),'Resultado de '+mesCurto(UI.ym),D.res<0?'bad':'good',D.rl>0?pct(D.margem,1)+' da receita líquida':'')}</div>
 <div class="cols"><div class="card stack"><h2>Sua fila</h2>${F.length?F.map(x=>`<button type="button" class="qi ${x.k}" data-a="goto" data-m="${x.mod}" data-t="${x.tab||''}" data-g="${x.g||''}"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></button>`).join(''):'<p class="empty">Nada pendente para o seu perfil. Troque o perfil no topo para ver o trabalho dos outros.</p>'}</div>
 <div class="card stack"><div class="head"><h2>Rotina de hoje</h2>${pill(feitas+' de '+tasks.length,'acc')}</div>${tasks.map(t=>`<div class="rt"><label class="rtl"><input type="checkbox" data-a="rt" data-k="${dk(t.id)}" ${Prog.d.done[dk(t.id)]?'checked':''}><span><b>${esc(t.t)}</b> ${pill(t.f)}</span></label><details><summary>Como e por quê</summary><p class="muted">${esc(t.p)}</p><ol>${t.s.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p class="small"><b>Erro comum:</b> ${esc(t.x)}</p>${t.l&&MAP[t.l[0]]?`<button type="button" class="btn sm" data-a="goto" data-m="${MAP[t.l[0]]}">Abrir ${esc(MODS.find(m=>m.id===MAP[t.l[0]]).n)}</button>`:''}</details></div>`).join('')}</div></div>
 <div class="card stack"><h2>Fluxo de caixa projetado</h2>${fluxoHtml()}</div>`;
};

/* ---------- cadastros e estoque ---------- */
function kardex(p){
 const mv=[];
 list('purchases').filter(c=>c.status==='entrada').forEach(c=>c.entrada.itens.filter(i=>i.prodId===p.id).forEach(i=>mv.push({d:c.entrada.data,t:'Entrada · '+c.num,q:i.q,v:i.liq})));
 list('nfs').filter(n=>n.status==='autorizada'&&n.cmv).forEach(n=>n.cmv.itens.filter(i=>i.prodId===p.id).forEach(i=>mv.push({d:n.h.data,t:'Saída · NF '+n.h.numero,q:-i.q,v:-i.custo})));
 mv.sort((a,b)=>a.d<b.d?-1:1);let s=0,vl=0;return mv.map(m=>{s=r2(s+m.q);vl=r2(vl+m.v);return{...m,s,vl}});
}
VIEWS.cadastros=function(){
 const cfg=CFG();if(!cfg)return head('Cadastros e estoque')+noCo();
 const items=[['parc','Clientes e fornecedores'],['prod','Produtos e estoque'],['emp','Empresa']];const t=curTab('ca','parc',items);let b='';
 if(t==='parc'){const fil=UI.fil.parc||'';const rows=list('partners').filter(p=>!fil||p.papel===fil||p.papel==='ambos').sort((a,b)=>a.nome.localeCompare(b.nome));
  b=`<div class="card stack"><div class="head"><div class="row"><label class="sr" for="fp">Filtro</label><select id="fp" data-a="fil" data-k="parc"><option value="">Todos</option><option value="cliente"${fil==='cliente'?' selected':''}>Clientes</option><option value="fornecedor"${fil==='fornecedor'?' selected':''}>Fornecedores</option></select></div>${btn('parc-new','Novo cadastro',{k:'primary',perm:'cadastro'})}</div>${table([{h:'Nome',f:p=>`<b>${esc(p.nome)}</b><br><span class="muted small">${esc(p.mun||'')} · ${p.uf}</span>`},{h:'Papel',f:p=>pill(p.papel)},{h:'Documento',f:p=>`<span class="mono small">${esc(p.doc)}</span>`},{h:'ICMS',f:p=>p.ind==='1'?'Contribuinte':p.ind==='2'?'Isento':'Não contribuinte'},{h:'',f:p=>btn('parc-edit','Editar',{k:'sm',perm:'cadastro',d:{id:p.id}})}],rows)}</div>`;}
 if(t==='prod'){const rows=list('products').sort((a,b)=>a.cod.localeCompare(b.cod));
  b=`<div class="card stack"><div class="head"><p class="muted">O custo médio é recalculado a cada entrada de compra. O estoque baixa na venda autorizada.</p>${btn('prod-new','Novo produto',{k:'primary',perm:'cadastro'})}</div>${table([{h:'Produto',f:p=>`<b>${esc(p.desc)}</b><br><span class="muted small mono">${esc(p.cod)} · NCM ${esc(p.ncm)}</span>`},{h:'Saldo',n:1,f:p=>`<span class="${p.min>0&&p.qty<p.min?'neg':''}">${p.qty}</span>`},{h:'Mínimo',n:1,f:p=>p.min},{h:'Custo médio',n:1,f:p=>money(p.custo)},{h:'Preço',n:1,f:p=>money(p.preco)},{h:'Margem',n:1,f:p=>p.custo>0?pct((p.preco-p.custo)/p.preco*100,1):'-'},{h:'Em estoque',n:1,f:p=>money(r2(p.qty*p.custo))},{h:'',f:p=>`<div class="row">${btn('kardex','Kardex',{k:'sm',d:{id:p.id}})}${btn('prod-edit','Editar',{k:'sm',perm:'cadastro',d:{id:p.id}})}</div>`}],rows,{foot:`<tr><th colspan="6">Total do estoque</th><th class="n">${money(r2(rows.reduce((s,p)=>s+p.qty*p.custo,0)))}</th><th></th></tr>`})}${note('O total acima deve ser igual ao saldo da conta Estoques no razão: '+money(bal('1.1.03'))+'.')}</div>`;}
 if(t==='emp')b=`<div class="card stack"><div class="head"><h2>${esc(cfg.nome)}</h2>${btn('cfg-edit','Alterar parâmetros',{k:'',perm:'config'})}</div><div class="grid">${[['CNPJ',cfg.cnpj],['UF',cfg.uf],['Município',cfg.mun],['Inscrição estadual',cfg.ie],['Inscrição municipal',cfg.im],['Regime',cfg.regime==='simples'?'Simples Nacional':'Lucro Presumido'],['RBT12 inicial',money(cfg.rbt12ini)],['RAT / Terceiros',cfg.rat+'% / '+cfg.ter+'%'],['Alçada do analista (notas)',money(cfg.alcadaNF)],['Alçada do analista (pagamentos)',money(cfg.alcadaPag)]].map(x=>`<div class="kv"><span>${x[0]}</span><b>${esc(x[1])}</b></div>`).join('')}</div></div>`;
 return head('Cadastros e estoque','Quem compra, quem vende, o que se vende e quanto há em estoque.')+tabs('ca',items,t)+b;
};
function parcForm(p){p=p||{papel:'cliente',docTipo:'cnpj',ind:'1',uf:CFG().uf};
 return `<div class="grid">${fld('Nome ou razão social','nome',p.nome,{cls:'span2'})}${sel('Papel','papel',[['cliente','Cliente'],['fornecedor','Fornecedor'],['ambos','Cliente e fornecedor']],p.papel)}${sel('Tipo de documento','docTipo',[['cnpj','CNPJ'],['cpf','CPF']],p.docTipo)}${fld('Documento','doc',p.doc,{m:1,hint:'Os dígitos verificadores são conferidos.'})}${sel('UF','uf',UFOPT,p.uf)}${fld('Município','mun',p.mun)}${sel('Contribuinte do ICMS','ind',[['1','1 · Contribuinte'],['2','2 · Isento'],['9','9 · Não contribuinte']],p.ind)}${fld('Inscrição estadual','ie',p.ie,{m:1})}</div>`}
function prodForm(p){p=p||{un:'un',min:0};
 return `<div class="grid">${fld('Descrição','desc',p.desc,{cls:'span2'})}${fld('Código interno','cod',p.cod,{m:1})}${fld('NCM (8 dígitos)','ncm',p.ncm,{m:1,im:'numeric'})}${fld('Unidade','un',p.un)}${fld('Preço de venda (R$)','preco',p.preco!=null?fmt2(p.preco):'',{m:1,im:'decimal'})}${fld('Estoque mínimo','min',p.min,{m:1,im:'numeric'})}</div>${p.id?note('Saldo e custo médio não se editam aqui: eles vêm das compras e vendas.'):''}`}

/* ---------- compras ---------- */
function pedItemRow(i){i=i||{};return `<div class="irow"><div class="f"><label>Produto</label><select name="prod[]"><option value="">Escolha</option>${list('products').map(p=>`<option value="${p.id}"${p.id===i.prodId?' selected':''}>${esc(p.desc)}</option>`).join('')}</select></div><div class="f"><label>Quantidade</label><input name="q[]" class="mono" inputmode="decimal" value="${esc(i.q||'')}"></div><div class="f"><label>${i.cost?'Custo unit. (R$)':'Preço unit. (R$)'}</label><input name="v[]" class="mono" inputmode="decimal" value="${esc(i.v||'')}"></div><button type="button" class="btn sm ghost" data-a="row-del">Remover</button></div>`}
VIEWS.compras=function(){
 const cfg=CFG();if(!cfg)return head('Compras')+noCo();
 if(UI.pcId&&G('purchases',UI.pcId))return compraConf(G('purchases',UI.pcId));
 const rows=list('purchases').sort((a,b)=>a.data<b.data?1:-1);
 return head('Compras','Pedido, nota do fornecedor, conferência de 3 vias e entrada no estoque.',btn('pc-new','Novo pedido',{k:'primary',perm:'compraCriar'})+btn('pc-xml','Importar XML de nota',{perm:'compraCriar'}))+
 `<div class="card stack">${table([{h:'Pedido',f:c=>`<b>${esc(c.num)}</b><br><span class="muted small">${fmtData(c.data)}</span>`},{h:'Fornecedor',f:c=>esc(G('partners',c.fornecedorId).nome)},{h:'Itens',f:c=>c.itens.map(i=>{const p=G('products',i.prodId);return esc((p?p.desc:'?')+' × '+i.q)}).join('<br>')},{h:'Total',n:1,f:c=>money(r2(c.itens.reduce((s,i)=>s+i.q*i.v,0)))},{h:'Situação',f:c=>stPill(c.status)+(c.nota&&c.nota.numero?`<br><span class="muted small">NF ${esc(c.nota.numero)}</span>`:'')},
 {h:'',f:c=>`<div class="row">${c.status==='pedido'?btn('pc-nota','Registrar chegada da nota',{k:'sm',perm:'compraEntrada',d:{id:c.id,e:0}})+btn('pc-nota','… com divergência (treino)',{k:'sm',perm:'compraEntrada',d:{id:c.id,e:1}}):''}${c.status==='nota'?btn('pc-open','Conferir 3 vias',{k:'sm primary',d:{id:c.id}}):''}${c.status==='entrada'?btn('pc-open','Ver',{k:'sm',d:{id:c.id}})+btn('pc-est','Estornar entrada',{k:'sm',perm:'compraEntrada',d:{id:c.id}}):''}</div>`}],rows,{empty:'Nenhum pedido. Crie o primeiro.'})}${note('Fluxo: pedido, chegada da nota, conferência de 3 vias (pedido × nota × recebimento físico), entrada. A entrada lança Estoques, ICMS a recuperar e Fornecedores, atualiza o custo médio e cria o título a pagar. Use "com divergência" para treinar: o sistema planta um erro na nota e você precisa achar.')}</div>`;
};
function compraConf(pc){
 const f=G('partners',pc.fornecedorId),n=pc.nota,rec=pc.status==='entrada';
 const body=`<div class="card stack"><div class="head"><div><h2>${esc(pc.num)} · ${esc(f.nome)}</h2><p class="muted">${stPill(pc.status)} Pedido de ${fmtData(pc.data)}, prazo de ${pc.cond} dias.</p></div>${btn('pc-back','Voltar',{k:''})}</div>
 ${n?`<div class="grid"><div class="kv"><span>NF do fornecedor</span><b class="mono">${esc(n.numero)}</b></div><div class="kv"><span>Chave de acesso</span><b class="mono small brk">${grupos4(esc(n.chave))}</b></div><div class="kv"><span>CNPJ do emitente</span><b class="mono">${esc(n.cnpj)}</b></div><div class="kv"><span>ICMS destacado (${n.al}%)</span><b>${money(n.icms)}</b></div></div>`:''}
 ${table([{h:'Produto',f:i=>esc((G('products',i.prodId)||{desc:'?'}).desc)},{h:'Pedido',n:1,f:i=>i.q+' × '+money(i.v)},{h:'Nota',n:1,f:i=>{const x=n&&n.itens.find(y=>y.prodId===i.prodId);return x?x.q+' × '+money(x.v):'<span class="neg">não veio</span>'}},{h:'Recebido na doca',n:1,f:i=>rec?(pc.entrada.itens.find(y=>y.prodId===i.prodId)||{}).q:`<input class="mono sm-in" id="rc-${i.prodId}" data-bind-rc="${i.prodId}" inputmode="decimal" value="${esc(UI.pcRecv[i.prodId]==null?'':UI.pcRecv[i.prodId])}" aria-label="Quantidade recebida">`}],pc.itens)}
 ${!rec?`<div class="row">${btn('pc-fill','Preencher recebido = pedido',{k:'sm'})}${btn('pc-check','Conferir 3 vias',{k:'primary'})}${btn('pc-in','Dar entrada',{perm:'compraEntrada'})}${btn('pc-recusa','Recusar nota',{perm:'compraEntrada'})}</div>`:`<p class="muted">Entrada em ${fmtData(pc.entrada.data)}. Crédito de ICMS: ${money(pc.entrada.credito)}.</p>`}
 ${UI.pcRep?`<div>${repHtml(UI.pcRep)}</div>`:''}
 ${n&&n.treino&&!rec?`<details><summary>Gabarito do treino</summary><p class="muted">O erro plantado nesta nota foi: <b>${({qtd:'quantidade maior que a do pedido',preco:'preço 8% acima do pedido',cnpj:'CNPJ do emitente com dígito errado',chave:'dígito verificador da chave de acesso errado',icms:'ICMS destacado 10% acima do correto',dup:'número de nota já lançada (duplicidade)'})[n.treino]}</b>.</p></details>`:''}</div>`;
 return head('Compras')+body;
}

/* ---------- eventos desta parte ---------- */
const A={};
A.seed=el=>confirmar('Carregar dados de exemplo','Vou criar a empresa Aurora Tecnologia Comercial no regime '+(el.dataset.r==='simples'?'Simples Nacional':'Lucro Presumido')+', com cadastros, estoque, notas e um mês anterior com pendências. Pode levar alguns segundos.',async()=>{toast('Carregando…');await semear(el.dataset.r);await ensureCarteira()},'Carregar');
A.goto=el=>{go(el.dataset.m,el.dataset.t,el.dataset.g)};
A.rt=el=>{Prog.toggle(el.dataset.k,el.checked);render()};
A.fil=el=>{UI.fil[el.dataset.k]=el.value;UI._force=true;render();UI._force=false};
A['parc-new']=()=>openModal('Novo cadastro',parcForm(),v=>salvarParceiro(v),{msg:'Cadastro salvo.'});
A['parc-edit']=el=>{const p=G('partners',el.dataset.id);openModal('Editar cadastro',parcForm(p),v=>salvarParceiro({...v,id:p.id}),{msg:'Cadastro atualizado.'})};
A['prod-new']=()=>openModal('Novo produto',prodForm(),v=>salvarProduto(v),{msg:'Produto salvo.'});
A['prod-edit']=el=>{const p=G('products',el.dataset.id);openModal('Editar produto',prodForm(p),v=>salvarProduto({...v,id:p.id}),{msg:'Produto atualizado.'})};
A.kardex=el=>{const p=G('products',el.dataset.id),k=kardex(p);openModal('Kardex · '+p.desc,table([{h:'Data',f:m=>fmtData(m.d)},{h:'Movimento',f:m=>esc(m.t)},{h:'Qtd',n:1,f:m=>m.q},{h:'Saldo',n:1,f:m=>m.s},{h:'Valor',n:1,f:m=>money(m.v)},{h:'Valor acumulado',n:1,f:m=>money(m.vl)}],k,{empty:'Sem movimentos.'})+note('Considera apenas movimentos vigentes (entradas e vendas autorizadas). Saldo atual: '+p.qty+' un.'),null,{wide:1,onSubmit:false})};
A['cfg-edit']=()=>{const c=CFG();openModal('Parâmetros da empresa',`<div class="grid">${fld('Alçada do analista, notas (R$)','alcadaNF',fmt2(c.alcadaNF),{m:1})}${fld('Alçada do analista, pagamentos (R$)','alcadaPag',fmt2(c.alcadaPag),{m:1})}${fld('RBT12 inicial (R$)','rbt12ini',fmt2(c.rbt12ini),{m:1,hint:'Receita dos 12 meses antes do início do sistema (Simples).'})}${fld('RAT (%)','rat',String(c.rat).replace('.',','),{m:1})}${fld('Terceiros (%)','ter',String(c.ter).replace('.',','),{m:1})}</div>`,async v=>{need('config');const n=clone(c);n.alcadaNF=num(v.alcadaNF);n.alcadaPag=num(v.alcadaPag);n.rbt12ini=num(v.rbt12ini);n.rat=num(v.rat);n.ter=num(v.ter);if(!(n.alcadaNF>0&&n.alcadaPag>0))E('As alçadas precisam ser maiores que zero.');await Store.apply([['put','cfg','empresa',n],aud('Alterou parâmetros da empresa','empresa','')])},{msg:'Parâmetros salvos.'})};
A['pc-new']=()=>{const fs=list('partners').filter(p=>p.papel!=='cliente');openModal('Novo pedido de compra',`<div class="grid">${sel('Fornecedor','fornecedorId',[['','Escolha']].concat(fs.map(f=>[f.id,f.nome+' ('+f.uf+')'])),'')}${fld('Data','data',today,{type:'date'})}${fld('Prazo de pagamento (dias)','cond','30',{m:1,im:'numeric'})}</div><div id="rows" class="stack">${pedItemRow({cost:1})}</div><button type="button" class="btn sm" data-a="row-add" data-k="ped">Adicionar item</button>`,v=>criarPedido({fornecedorId:v.fornecedorId,data:v.data,cond:v.cond,itens:(v.prod||[]).map((p,i)=>({prodId:p,q:v.q[i],v:v.v[i]})).filter(i=>i.prodId||i.q||i.v)}),{msg:'Pedido criado.',wide:1})};
A['row-add']=el=>{const k=el.dataset.k;$('#rows').insertAdjacentHTML('beforeend',k==='ped'?pedItemRow({cost:1}):vendaItemRow())};
A['row-del']=el=>{const r=el.closest('.irow');if($$$('#rows .irow').length>1)r.remove()};
A['pc-nota']=el=>act(async()=>{const pc=await simularNota(el.dataset.id,el.dataset.e==='1');UI.pcId=pc.id;UI.pcRecv={};UI.pcRep=null;return{msg:'Nota do fornecedor recebida (simulação). Confira as 3 vias.'}});
A['pc-open']=el=>{UI.pcId=el.dataset.id;UI.pcRecv={};UI.pcRep=null;render()};
A['pc-back']=()=>{UI.pcId=null;UI.pcRep=null;render()};
A['pc-fill']=()=>{const pc=G('purchases',UI.pcId);pc.itens.forEach(i=>{UI.pcRecv[i.prodId]=String(i.q)});UI._force=true;render();UI._force=false};
A['pc-check']=()=>{const pc=G('purchases',UI.pcId);UI.pcRep=conferirCompra(pc,UI.pcRecv);render()};
A['pc-in']=()=>act(async()=>{await darEntrada(UI.pcId,UI.pcRecv);UI.pcRep=null;return{msg:'Entrada concluída: estoque, crédito de ICMS, fornecedor e custo médio atualizados.'}});
A['pc-recusa']=()=>act(async()=>{const t=await recusarNota(UI.pcId);UI.pcId=null;UI.pcRep=null;return{msg:t?'Nota recusada. Era isso que estava errado: '+({qtd:'quantidade acima do pedido',preco:'preço acima do pedido',cnpj:'CNPJ inválido',chave:'chave de acesso inválida',icms:'ICMS destacado errado',dup:'nota duplicada'})[t]+'.':'Nota recusada. O pedido voltou a ficar em aberto.'}});
A['pc-est']=el=>confirmar('Estornar a entrada','Isso desfaz estoque, crédito de ICMS e o título a pagar, e devolve o pedido para "aberto".',()=>estornarEntrada(el.dataset.id),'Estornar');
