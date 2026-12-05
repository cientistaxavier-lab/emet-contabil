/* ===== Emet · núcleo 1: utilidades, plano de contas, banco de dados, perfis, motor de lançamentos ===== */
class Err extends Error{}
const E=m=>{throw new Err(m)};
const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fmt2=n=>(Math.round((Number(n)+Number.EPSILON)*100)/100).toFixed(2).replace('.',',');
const r4=n=>Math.round((n+Number.EPSILON)*10000)/10000;
const iso=d=>d.toLocaleDateString('sv-SE');
const ymOf=d=>String(d).slice(0,7);
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)};
const endOfMonth=ym=>{const[y,m]=ym.split('-').map(Number);return iso(new Date(y,m,0,12))};
const addMonths=(ym,n)=>{const[y,m]=ym.split('-').map(Number);const d=new Date(y,m-1+n,1,12);return d.getFullYear()+'-'+pad(d.getMonth()+1,2)};
const mesNome=ym=>{const[y,m]=ym.split('-');return['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][+m-1]+' de '+y};
const mesCurto=ym=>{const[y,m]=ym.split('-');return['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][+m-1]+'/'+y.slice(2)};
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const diaUtil=(s,dir=1)=>{const d=new Date(s+'T12:00:00');while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+dir);return iso(d)};
const curYm=ymOf(today);
const mkCnpj=b=>{const w1=[5,4,3,2,9,8,7,6,5,4,3,2],w2=[6,5,4,3,2,9,8,7,6,5,4,3,2];const dv=(s,w)=>{let t=0;for(let i=0;i<w.length;i++)t+=+s[i]*w[i];const r=t%11;return r<2?0:11-r};const d1=dv(b,w1),d2=dv(b+d1,w2),s=b+d1+''+d2;return s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5')};
const mkCpf=b=>{const c=s=>{let t=0;for(let i=0;i<s.length;i++)t+=+s[i]*(s.length+1-i);const r=(t*10)%11;return r===10?0:r};const d1=c(b),d2=c(b+d1);const s=b+d1+''+d2;return s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/,'$1.$2.$3-$4')};

/* ---------- plano de contas ---------- */
const ACC=[
 {c:'1.1.01',n:'Caixa e Bancos',g:'Ativo',nat:'D'},{c:'1.1.02',n:'Clientes',g:'Ativo',nat:'D'},{c:'1.1.03',n:'Estoques',g:'Ativo',nat:'D'},{c:'1.1.04',n:'ICMS a Recuperar',g:'Ativo',nat:'D'},
 {c:'1.2.01',n:'Imobilizado',g:'Ativo',nat:'D'},{c:'1.2.02',n:'(-) Depreciação Acumulada',g:'Ativo',nat:'C'},
 {c:'2.1.01',n:'Fornecedores',g:'Passivo',nat:'C'},{c:'2.1.02',n:'Salários a Pagar',g:'Passivo',nat:'C'},{c:'2.1.03',n:'ICMS a Recolher',g:'Passivo',nat:'C'},{c:'2.1.04',n:'DAS a Recolher',g:'Passivo',nat:'C'},
 {c:'2.1.05',n:'INSS a Recolher',g:'Passivo',nat:'C'},{c:'2.1.06',n:'IRRF a Recolher',g:'Passivo',nat:'C'},{c:'2.1.07',n:'FGTS a Recolher',g:'Passivo',nat:'C'},{c:'2.1.08',n:'ISS a Recolher',g:'Passivo',nat:'C'},
 {c:'2.1.09',n:'ICMS-ST a Recolher',g:'Passivo',nat:'C'},{c:'2.1.10',n:'PIS a Recolher',g:'Passivo',nat:'C'},{c:'2.1.11',n:'COFINS a Recolher',g:'Passivo',nat:'C'},{c:'2.1.12',n:'IRPJ a Recolher',g:'Passivo',nat:'C'},
 {c:'2.1.13',n:'CSLL a Recolher',g:'Passivo',nat:'C'},{c:'2.1.14',n:'Provisão de Férias e 13º',g:'Passivo',nat:'C'},
 {c:'3.1.01',n:'Capital Social',g:'Patrimônio Líquido',nat:'C'},{c:'3.2.01',n:'Lucros ou Prejuízos Acumulados',g:'Patrimônio Líquido',nat:'C'},
 {c:'4.1.01',n:'Receita de Vendas',g:'Resultado',nat:'C'},{c:'4.1.02',n:'Receita de Serviços',g:'Resultado',nat:'C'},
 {c:'4.2.01',n:'(-) ICMS sobre Vendas',g:'Resultado',nat:'D'},{c:'4.2.02',n:'(-) Simples Nacional sobre Vendas',g:'Resultado',nat:'D'},{c:'4.2.03',n:'(-) ISS sobre Serviços',g:'Resultado',nat:'D'},
 {c:'4.2.04',n:'(-) PIS sobre Receitas',g:'Resultado',nat:'D'},{c:'4.2.05',n:'(-) COFINS sobre Receitas',g:'Resultado',nat:'D'},
 {c:'4.3.01',n:'Receitas Financeiras',g:'Resultado',nat:'C'},{c:'4.3.02',n:'Descontos Obtidos',g:'Resultado',nat:'C'},
 {c:'5.1.01',n:'Custo das Mercadorias Vendidas',g:'Resultado',nat:'D'},
 {c:'5.2.01',n:'Despesa de Aluguel',g:'Resultado',nat:'D'},{c:'5.2.02',n:'Despesa com Salários',g:'Resultado',nat:'D'},{c:'5.2.03',n:'Despesa de Depreciação',g:'Resultado',nat:'D'},
 {c:'5.2.04',n:'Despesas Financeiras',g:'Resultado',nat:'D'},{c:'5.2.05',n:'Despesa com Encargos Sociais',g:'Resultado',nat:'D'},{c:'5.2.06',n:'Despesas Bancárias',g:'Resultado',nat:'D'},
 {c:'5.2.07',n:'Provisão de Férias e 13º (despesa)',g:'Resultado',nat:'D'},{c:'5.2.08',n:'Descontos Concedidos',g:'Resultado',nat:'D'},{c:'5.2.09',n:'Despesas Gerais (energia, internet, material)',g:'Resultado',nat:'D'},
 {c:'5.3.01',n:'IRPJ e CSLL',g:'Resultado',nat:'D'}
];

/* ---------- perfis e permissões ---------- */
const ROLES={estagiario:'Estagiário',analista:'Analista',diretor:'Diretor (pleno)',contador:'Contabilidade (externa)',cliente:'Cliente (portal)'};
const ROLE_DESC={
 estagiario:'Prepara: cadastra, digita rascunhos, confere documentos e monta a conciliação. Não transmite, não paga, não fecha.',
 analista:'Executa: transmite notas até a alçada, dá entrada em compras, baixa títulos, lança, apura, fecha a folha e concilia.',
 diretor:'Decide: aprova o que passa da alçada, fecha e reabre períodos, define perfis e lê os demonstrativos.',
 contador:'Externo: escritura, apura, entrega obrigações e devolve pendências. Não emite notas nem movimenta o banco.',
 cliente:'Dono da empresa atendida: vê o que o escritório pediu, envia documentos e acompanha as pendências. Só enxerga o Portal.'};
const PERM={
 cadastro:[['estagiario','analista','diretor'],'alterar cadastros','Cadastro errado contamina notas e relatórios, então só a equipe interna mexe.'],
 produtoPreco:[['analista','diretor'],'alterar preço de produto','Preço e margem são decisão do analista ou do diretor.'],
 nfRascunho:[['estagiario','analista','diretor'],'preparar notas','O contador externo não emite documentos da empresa.'],
 nfTransmitir:[['analista','diretor'],'transmitir notas fiscais','Quem prepara não transmite (segregação de funções). Envie para revisão do analista.'],
 nfCancelar:[['analista','diretor'],'cancelar notas fiscais','Cancelamento desfaz receita, imposto, estoque e título: exige alçada.'],
 compraCriar:[['estagiario','analista','diretor'],'criar pedidos de compra',''],
 compraEntrada:[['analista','diretor'],'dar entrada em notas de compra','Entrada mexe em estoque, crédito de ICMS e contas a pagar.'],
 baixa:[['analista','diretor'],'baixar títulos (receber ou pagar)','Quem movimenta o banco precisa de alçada, e o estagiário só prepara.'],
 lancManual:[['analista','diretor','contador'],'fazer lançamentos contábeis','Lançamento direto no razão exige conhecimento contábil.'],
 estornar:[['analista','diretor','contador'],'estornar lançamentos',''],
 apurar:[['analista','diretor','contador'],'apurar impostos',''],
 folha:[['analista','diretor','contador'],'processar a folha',''],
 deprec:[['analista','diretor','contador'],'lançar depreciação',''],
 ativo:[['analista','diretor'],'adquirir ativo imobilizado',''],
 conciliar:[['estagiario','analista','diretor'],'preparar a conciliação bancária',''],
 concluirConc:[['analista','diretor','contador'],'concluir a conciliação','Quem concilia não é quem concluiu o trabalho de preparar: o analista revisa.'],
 fechar:[['diretor'],'fechar períodos','Fechar o mês trava os lançamentos, então é decisão do diretor.'],
 reabrir:[['diretor'],'reabrir períodos','Reabrir mexe em números já divulgados, e só o diretor pode.'],
 obrig:[['analista','diretor','contador'],'entregar obrigações',''],
 equipe:[['diretor'],'alterar perfis da equipe',''],
 config:[['diretor'],'alterar a configuração da empresa',''],
 seed:[['diretor'],'carregar ou apagar dados',''],
 pend:[['estagiario','analista','diretor','contador'],'registrar pendências',''],
 carteira:[['analista','diretor'],'cadastrar e alterar clientes do escritório','A carteira define regime, responsável e honorário de cada cliente.'],
 tarefas:[['estagiario','analista','diretor','contador'],'mexer nas tarefas dos departamentos',''],
 solicitar:[['estagiario','analista','diretor','contador'],'pedir documentos ao cliente',''],
 portalEnviar:[['cliente','diretor','analista'],'enviar documentos pelo portal',''],
 honorarios:[['diretor'],'gerar e baixar honorários','Honorário é receita do escritório e decisão do diretor.'],
 horas:[['estagiario','analista','diretor','contador'],'apontar horas',''],
 dp:[['analista','diretor','contador'],'processar férias, 13º, rescisões e afastamentos',''],
 legal:[['analista','diretor','contador'],'conduzir processos de legalização',''],
 treino:[['estagiario','analista','diretor','contador'],'plantar cenários de treino','']
};
const Me={uid:'local',nome:'Você',base:'diretor',viewAs:null,owner:true,write:true,local:true,_sudo:false,get role(){return this.viewAs||this.base}};
function need(a){if(Me._sudo)return;const p=PERM[a];if(!p)return;if(!p[0].includes(Me.role))E(ROLES[Me.role]+' não pode '+p[1]+'. '+(p[2]||'Peça a quem tem a alçada.'))}
let can=a=>{const p=PERM[a];return !p||p[0].includes(Me.role)};
const aud=(acao,ref,det)=>{const id=nid('a');return['put','audit',id,{id,ts:Date.now(),data:today,uid:Me.uid,nome:Me.nome,role:Me.role,acao,ref:ref||'',det:det||''}]};

/* ---------- banco de dados: compartilhado (db) ou local ---------- */
const GCOLLS=['team','clients','obr','reqs','hon','horas','tasks','legal'];
const COLLS=['cfg','partners','products','nfs','purchases','titles','entries','bank','bankmoves','extract','concils','apur','payroll','emps','assets','depr','closes','pend','audit','afast','dpev','rules','aprov','msgs'];
const LKEY='emet.v1.data',GKEY='emet.v1.global',CKEY='emet.co';
const coKey=co=>co==='c0'?LKEY:'emet.co.'+co;
/* Fora do Claude (GitHub Pages, Codespaces) o download usa o próprio navegador. Os demais recursos (sample, assets, db) dependem do Claude e ficam indisponíveis. */
const browserDownloads={async save({filename,data}){const b=data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}};
async function cap(name){try{if(typeof window==='undefined'||!window.claude||!window.claude.use)return name==='downloads'&&typeof document!=='undefined'?browserDownloads:null;return await Promise.race([window.claude.use(name),new Promise(r=>setTimeout(()=>r(null),4500))])}catch(e){return null}}
const Store={mode:'local',D:{},ver:0,loading:false,slow:false,err:'',db:null,co:'c0',_l:[],_t:null,_un:[],
 on(f){this._l.push(f)},_n(){this.ver++;this._l.forEach(f=>{try{f()}catch(e){console.error(e)}})},
 path(c){return GCOLLS.includes(c)?c:(this.co==='c0'?c:'co/'+this.co+'/'+c)},
 _subs(list_,first_){return new Promise(res=>{let pend=list_.length;const done=()=>{if(--pend<=0)res()};
  list_.forEach(c=>{let first=true;const un=this.db.collection(this.path(c)).onSnapshot(s=>{const m={};s.docs.forEach(d=>{m[d.id]=d.data()});this.D[c]=m;if(first){first=false;done()}else this._n()},e=>{this.err=(e&&e.code)||'erro';if(first){first=false;done()}});if(!GCOLLS.includes(c))this._un.push(un)})})},
 async init(){
  COLLS.concat(GCOLLS).forEach(c=>{this.D[c]={}});
  const db=await cap('db');
  try{const sv=localStorage.getItem(CKEY);if(sv)this.co=sv}catch(e){}
  if(db){this.mode='db';this.db=db;this.loading=true;
   setTimeout(()=>{if(this.loading){this.loading=false;this.slow=true;this._n()}},10000);
   await this._subs(GCOLLS);
   if(this.co!=='c0'&&!this.D.clients[this.co])this.co='c0';
   await this._subs(COLLS);this.loading=false;this._n();
  }else{this.mode='local';try{const g=localStorage.getItem(GKEY);if(g){const o=JSON.parse(g);GCOLLS.forEach(c=>{this.D[c]=o[c]||{}})}}catch(e){}
   try{const l=localStorage.getItem(LKEY);if(l){const o=JSON.parse(l);if(!g_has(this.D.team)&&o.team)this.D.team=o.team}}catch(e){}
   if(this.co!=='c0'&&!this.D.clients[this.co])this.co='c0';this._loadLocal()}
 },
 _loadLocal(){COLLS.forEach(c=>{this.D[c]={}});try{const r=localStorage.getItem(coKey(this.co));if(r){const o=JSON.parse(r);COLLS.forEach(c=>{this.D[c]=o[c]||{}})}}catch(e){}},
 async switchCo(id){
  if(id===this.co)return;if(this.mode!=='db')this.flush();this.co=id;try{localStorage.setItem(CKEY,id)}catch(e){}
  this._un.forEach(f=>{try{f()}catch(e){}});this._un=[];COLLS.forEach(c=>{this.D[c]={}});
  if(this.mode==='db'){this.loading=true;this._n();await this._subs(COLLS);this.loading=false}else this._loadLocal();
  this._n();
 },
 async apply(ops){
  const last=new Map();
  for(const op of ops){const[t,c,id,o]=op;if(!this.D[c])this.D[c]={};if(t==='put')this.D[c][id]=clone(o);else delete this.D[c][id];last.set(c+'/'+id,op)}
  this._n();
  if(this.mode==='db'){let fail=null;const arr=[...last.values()];
   for(let i=0;i<arr.length;i+=6){await Promise.all(arr.slice(i,i+6).map(async([t,c,id,o])=>{try{const r=this.db.collection(this.path(c)).doc(id);if(t==='put')await r.set(clone(o));else await r.delete()}catch(e){fail=fail||e}}))}
   if(fail)E('Não consegui gravar no banco compartilhado ('+(fail.code||fail.message||'erro')+'). Seu acesso a este artefato pode ser só de leitura.');
  }else this._save();
 },
 _data(){const c={},g={};COLLS.forEach(k=>{c[k]=this.D[k]});GCOLLS.forEach(k=>{g[k]=this.D[k]});return[c,g]},
 _save(){clearTimeout(this._t);this._t=setTimeout(()=>this.flush(),150)},
 flush(){clearTimeout(this._t);try{const[c,g]=this._data();localStorage.setItem(coKey(this.co),JSON.stringify(c));localStorage.setItem(GKEY,JSON.stringify(g))}catch(e){}}
};
const g_has=o=>o&&Object.keys(o).length>0;
const list=c=>Object.values(Store.D[c]||{});
const G=(c,id)=>(Store.D[c]||{})[id];
const CFG=()=>G('cfg','empresa')||null;
const S={};Object.defineProperty(S,'nfs',{get:()=>list('nfs').filter(n=>n.status==='autorizada'||n.status==='aguardando')});

async function initMe(){
 const user=await cap('user');
 if(Store.mode!=='db'||!user){Object.assign(Me,{uid:'local',nome:'Você',base:'diretor',owner:true,write:true,local:true});return}
 let me={id:null,name:'',isOwner:false};try{me=await user.me()}catch(e){}
 let w=null;try{w=await user.can('data.write')}catch(e){}
 Object.assign(Me,{uid:me.id||'anon',nome:me.name||'Participante',owner:!!me.isOwner,write:w!==false,local:false});
 const t=G('team',Me.uid);
 if(t)Me.base=t.role;else{Me.base=Me.owner?'diretor':'estagiario';if(Me.write&&Me.uid!=='anon'){try{await Store.apply([['put','team',Me.uid,{id:Me.uid,role:Me.base,ts:Date.now()}]])}catch(e){}}}
 Me.user=user;
}

/* ---------- progresso pessoal (estudo) ---------- */
const Prog={d:{done:{},stats:{},missions:{},speedBest:0,gen:[]},_t:null,
 async load(){
  try{
   if(Store.mode==='db'&&Me.uid&&Me.uid!=='anon'){const s=await Store.db.collection('data/users/'+Me.uid).doc('progress').get();if(s.exists)Object.assign(this.d,clone(s.data()))}
   else{const r=localStorage.getItem('emet.prog');if(r)Object.assign(this.d,JSON.parse(r))}
  }catch(e){}
  ['done','stats','missions'].forEach(k=>{this.d[k]=this.d[k]||{}});
 },
 save(){clearTimeout(this._t);this._t=setTimeout(async()=>{try{if(Store.mode==='db'&&Me.uid&&Me.uid!=='anon')await Store.db.collection('data/users/'+Me.uid).doc('progress').set(clone(this.d));else localStorage.setItem('emet.prog',JSON.stringify(this.d))}catch(e){}},600)},
 mark(k){if(!this.d.missions[k]){this.d.missions[k]=Date.now();this.save()}},
 stat(t,ok){const s=this.d.stats[t]||(this.d.stats[t]={c:0,t:0});s.t++;if(ok)s.c++;const h=this.d.hist||(this.d.hist={}),k=new Date().toISOString().slice(0,10),x=h[k]||(h[k]={c:0,t:0});x.t++;if(ok)x.c++;this.save()},
 toggle(k,v){this.d.done[k]=v;this.save()}
};

/* ---------- razão: leitura ---------- */
const accBy2=c=>ACC.find(a=>a.c===c);
let _flat={ver:-1,v:[]};
function entriesSorted(){return list('entries').sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:(a.seq||0)-(b.seq||0))}
function flat(){if(_flat.ver===Store.ver)return _flat.v;const out=[];for(const e of entriesSorted())for(const l of e.linhas)out.push({c:l.c,l:l.l,v:l.v,data:e.data,id:e.id,b:l.b,o:e.origem&&e.origem.tipo});_flat={ver:Store.ver,v:out};return out}
function tot(code,o){o=o||{};let d=0,c=0;for(const x of flat()){if(o.prefix?!x.c.startsWith(code):x.c!==code)continue;if(o.from&&x.data<o.from)continue;if(o.to&&x.data>o.to)continue;if(x.l==='D')d+=x.v;else c+=x.v}return{d:r2(d),c:r2(c)}}
function bal(code,o){const t=tot(code,o);const a=accBy2(code);const nat=a?a.nat:(o&&o.nat)||'D';return r2(nat==='D'?t.d-t.c:t.c-t.d)}
const recC=(code,from,to,prefix)=>{const t=tot(code,{from,to,prefix});return r2(t.c-t.d)};
const isClosed=ym=>{const c=G('closes',ym);return !!(c&&c.status==='fechado')};
const firstMonth=()=>{const e=entriesSorted()[0];return e?ymOf(e.data):null};

/* ---------- motor de lançamentos ---------- */
function mkEntry(p){
 const hist=String(p.hist||'').trim();
 if(hist.length<5)E('Informe um histórico claro (mínimo 5 caracteres). Ele explica o fato para quem auditar depois.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(p.data||''))E('Data do lançamento inválida.');
 if(isClosed(ymOf(p.data)))E('O período '+mesNome(ymOf(p.data))+' está fechado. Lançamentos só entram em período aberto. O diretor pode reabrir, com justificativa.');
 const ls=(p.linhas||[]).map(l=>({c:l.c,l:l.l,v:r2(num(l.v)),...(l.b?{b:l.b}:{})})).filter(l=>l.v!==0);
 if(ls.length<2)E('O lançamento precisa de pelo menos duas linhas (um débito e um crédito).');
 ls.forEach(l=>{
  if(!accBy2(l.c))E('Conta contábil inexistente: "'+l.c+'". Escolha uma conta do plano.');
  if(l.l!=='D'&&l.l!=='C')E('Cada linha precisa ser débito (D) ou crédito (C).');
  if(l.v<0)E('Valores negativos não existem em partidas dobradas: inverta o lado (débito ou crédito).');
  if(l.c==='1.1.01'&&!(l.b&&G('bank',l.b)))E('Linha em "Caixa e Bancos" precisa indicar a conta bancária, para que o saldo do banco acompanhe o razão.');
 });
 const sd=r2(ls.filter(l=>l.l==='D').reduce((t,l)=>t+l.v,0)),sc=r2(ls.filter(l=>l.l==='C').reduce((t,l)=>t+l.v,0));
 if(sd!==sc)E('Partidas dobradas: débitos ('+brl(sd)+') diferentes de créditos ('+brl(sc)+'). Todo fato tem origem e destino de mesmo valor.');
 const id=nid('e');
 return{id,seq:Date.now()+Math.random(),data:p.data,hist,linhas:ls,origem:p.origem||{tipo:'manual'},autor:{uid:Me.uid,nome:Me.nome,role:Me.role},ts:Date.now()};
}
function entryOps(p){
 const e=mkEntry(p);const ops=[['put','entries',e.id,e]];
 e.linhas.forEach((l,i)=>{if(l.c==='1.1.01')ops.push(['put','bankmoves',e.id+'_'+i,{id:e.id+'_'+i,entryId:e.id,banco:l.b,data:e.data,valor:l.l==='D'?l.v:-l.v,hist:e.hist,conc:false}])});
 return{e,ops};
}
const dtEst=e=>isClosed(ymOf(e.data))?today:e.data;
function estornoOps(e,motivo){
 if(e.estornadoPor)E('Este lançamento já foi estornado.');
 const linhas=e.linhas.map(l=>({c:l.c,l:l.l==='D'?'C':'D',v:l.v,...(l.b?{b:l.b}:{})}));
 const r=entryOps({data:dtEst(e),hist:'Estorno: '+e.hist+(motivo?' ('+motivo+')':''),linhas,origem:{tipo:'estorno',ref:e.id}});
 const o=clone(e);o.estornadoPor=r.e.id;r.ops.push(['put','entries',o.id,o]);return r;
}
async function lancManual(o){
 need('lancManual');
 const r=entryOps({data:o.data,hist:o.hist,linhas:o.linhas,origem:{tipo:'manual'}});
 await Store.apply([...r.ops,aud('Lançamento manual',r.e.id,r.e.hist)]);return r.e;
}
async function estornarLanc(id,motivo){
 need('estornar');const e=G('entries',id);if(!e)E('Lançamento não encontrado.');
 if(e.origem&&e.origem.tipo==='estorno')E('Um estorno não se estorna: faça um novo lançamento correto.');
 if(String(motivo||'').trim().length<10)E('Informe o motivo do estorno (mínimo 10 caracteres). A auditoria vai ler.');
 const r=estornoOps(e,String(motivo).trim());await Store.apply([...r.ops,aud('Estorno de lançamento',id,motivo)]);Prog.mark('estorno');return r.e;
}
