/* ===== Emet · núcleo 10: fluxo de aprovação (quem prepara não confirma) =====
   O estagiário passa a poder fazer o que o analista faz, mas a ação não é executada: vai para a fila de aprovação.
   Analista, diretor e contador aprovam (a ação é executada) ou reprovam com motivo (o estagiário refaz). */
class Queued extends Error{}
PERM.aprovar=[['analista','diretor','contador'],'aprovar ou reprovar o que o estagiário enviou','O estagiário prepara e envia; quem tem alçada confere e aprova.'];
const APROV_REG={};
const APROV_PERMS=new Set();
const _mark=v=>v===undefined?{__u:1}:v;
const _unmark=v=>(v&&typeof v==='object'&&v.__u===1&&Object.keys(v).length===1)?undefined:v;
const _g=(c,id,f,d)=>{const x=G(c,id);return x?f(x):(d||String(id))};
async function enviarAprovacao(nome,args,desc){
 const a=JSON.parse(JSON.stringify(args.map(_mark))),k=nome+'|'+JSON.stringify(a);
 if(list('aprov').some(x=>x.status==='pendente'&&x.k===k))E('Esse pedido já está aguardando aprovação.');
 const id=nid('v'),doc={id,nome,args:a,desc,k,por:{uid:Me.uid,nome:Me.nome},status:'pendente',ym:curYm,ts:Date.now()};
 await Store.apply([['put','aprov',id,doc],novaMsg({para:APROV_REVISORES,tipo:'aprovacao',titulo:'Novo pedido para aprovar',texto:Me.nome+' enviou: '+desc,link:['gestao','aprov','ge'],ref:id}),aud('Enviou para aprovação',id,desc)]);
 const msg='Enviado para aprovação: '+desc+'. O analista vai conferir.';if(typeof toast==='function')toast(msg,'ok');throw new Queued(msg)}
function _aprova(nome,fn,perm,desc,cond){
 APROV_REG[nome]={fn,perm,desc};APROV_PERMS.add(perm);
 return async function(...a){if(Me.role==='estagiario'&&!Me._exec&&(!cond||cond(...a)))return enviarAprovacao(nome,a,desc(...a));return fn.apply(this,a)}}
const _mc=ym=>typeof mesCurto==='function'?mesCurto(ym):ym;
apurar=_aprova('apurar',apurar,'apurar',ym=>'Apurar os impostos de '+_mc(ym));
desfazerApuracao=_aprova('desfazerApuracao',desfazerApuracao,'apurar',ym=>'Desfazer a apuração de '+_mc(ym));
entregarObrig=_aprova('entregarObrig',entregarObrig,'obrig',(ym,cod,proto)=>'Registrar a entrega da obrigação '+cod+' de '+_mc(ym)+' (recibo '+proto+')');
lancarFolha=_aprova('lancarFolha',lancarFolha,'folha',ym=>'Lançar a folha de pagamento de '+_mc(ym));
desfazerFolha=_aprova('desfazerFolha',desfazerFolha,'folha',ym=>'Desfazer a folha de '+_mc(ym));
lancarDepr=_aprova('lancarDepr',lancarDepr,'deprec',ym=>'Lançar a depreciação de '+_mc(ym));
desfazerDepr=_aprova('desfazerDepr',desfazerDepr,'deprec',ym=>'Desfazer a depreciação de '+_mc(ym));
salvarCliente=_aprova('salvarCliente',salvarCliente,'carteira',o=>(o&&o.id?'Alterar':'Cadastrar')+' o cliente '+(o&&o.nome));
criarProcesso=_aprova('criarProcesso',criarProcesso,'legal',o=>'Abrir processo de legalização: '+((LEGAL_TPL[o&&o.tipo]||{}).n||'')+(o&&o.nome?' · '+o.nome:''));
toggleEtapa=_aprova('toggleEtapa',toggleEtapa,'legal',(id,i)=>'Marcar/desmarcar uma etapa do processo de legalização "'+_g('legal',id,p=>(LEGAL_TPL[p.tipo]||{}).n+' · '+p.nome)+'"');
lancarDP=_aprova('lancarDP',lancarDP,'dp',(tipo,empId)=>'Lançar '+tipo+' de '+_g('emps',empId,e=>e.nome));
desfazerDP=_aprova('desfazerDP',desfazerDP,'dp',id=>'Desfazer um evento de pessoal');
registrarAfast=_aprova('registrarAfast',registrarAfast,'dp',o=>'Registrar afastamento de '+_g('emps',o&&o.empId,e=>e.nome));
excluirAfast=_aprova('excluirAfast',excluirAfast,'dp',id=>'Excluir um afastamento');
enviarESocial=_aprova('enviarESocial',enviarESocial,'dp',(k,proto)=>'Enviar o evento do eSocial '+k+' (recibo '+proto+')');
cancelarNF=_aprova('cancelarNF',cancelarNF,'nfCancelar',(id,motivo)=>'Cancelar a nota '+_g('nfs',id,n=>(n.num||n.id)+' · '+((n.d&&n.d.nome)||''))+' (motivo: '+motivo+')');
darEntrada=_aprova('darEntrada',darEntrada,'compraEntrada',id=>'Dar entrada na compra '+_g('purchases',id,p=>p.num));
recusarNota=_aprova('recusarNota',recusarNota,'compraEntrada',id=>'Recusar a nota da compra '+_g('purchases',id,p=>p.num));
estornarEntrada=_aprova('estornarEntrada',estornarEntrada,'compraEntrada',id=>'Estornar a entrada da compra '+_g('purchases',id,p=>p.num));
pagarTitulo=_aprova('pagarTitulo',pagarTitulo,'baixa',id=>'Dar baixa no título '+_g('titles',id,t=>'"'+t.desc+'" de '+brl(t.valor)));
estornarBaixa=_aprova('estornarBaixa',estornarBaixa,'baixa',id=>'Estornar a baixa do título '+_g('titles',id,t=>'"'+t.desc+'"'));
concluirConc=_aprova('concluirConc',concluirConc,'concluirConc',(b,ym)=>'Concluir a conciliação bancária de '+_mc(ym));
reabrirConc=_aprova('reabrirConc',reabrirConc,'concluirConc',(b,ym)=>'Reabrir a conciliação bancária de '+_mc(ym));
adquirirAtivo=_aprova('adquirirAtivo',adquirirAtivo,'ativo',o=>'Registrar a aquisição do ativo '+((o&&(o.desc||o.nome))||'')+' ('+brl(num(o&&o.valor))+')');
lancManual=_aprova('lancManual',lancManual,'lancManual',o=>'Lançamento contábil: "'+((o&&o.hist)||'')+'" ('+brl(((o&&o.linhas)||[]).reduce((t,l)=>t+(l.l==='D'?num(l.v):0),0))+')');
estornarLanc=_aprova('estornarLanc',estornarLanc,'estornar',(id,motivo)=>'Estornar o lançamento "'+_g('entries',id,e=>e.hist)+'" (motivo: '+(motivo||'—')+')');
/* mudar preço de produto só precisa de alçada quando o preço muda */
salvarProduto=_aprova('salvarProduto',salvarProduto,'produtoPreco',o=>'Alterar o preço do produto '+((o&&o.desc)||''),o=>{const old=o&&o.id?G('products',o.id):null;return !!old&&Math.abs(old.preco-r2(num(o.preco)))>0.004});
/* estagiário vê e usa as telas que o analista usa; a ação vai para aprovação */
can=a=>{const p=PERM[a];return !p||p[0].includes(Me.role)||(Me.role==='estagiario'&&APROV_PERMS.has(a))};


/* ---------- mensagens entre perfis (a "caixinha" de cada perfil) ---------- */
const APROV_REVISORES=['analista','diretor','contador'];
const MSG_PERFIS=['estagiario','analista','diretor','contador'];
function novaMsg({para,tipo,titulo,texto,link,ref}){const id=nid('m');return['put','msgs',id,{id,para:Array.isArray(para)?para:[para],tipo:tipo||'info',titulo:titulo||'',texto:texto||'',link:link||null,ref:ref||'',de:{nome:Me.nome,role:Me.role},lida:{},ts:Date.now()}]}
const msgsPerfil=role=>list('msgs').filter(m=>m.para.includes(role)).sort((a,b)=>b.ts-a.ts);
const msgsNaoLidas=role=>msgsPerfil(role).filter(m=>!m.lida[role]).length;
async function lerMsg(id,role){const m=clone(G('msgs',id));if(!m||m.lida[role])return;m.lida[role]=true;await Store.apply([['put','msgs',id,m]])}
async function lerTodas(role){const ops=msgsPerfil(role).filter(m=>!m.lida[role]).map(m=>{const c=clone(m);c.lida[role]=true;return['put','msgs',c.id,c]});if(ops.length)await Store.apply(ops)}
async function enviarMsg(o){const t=String(o.texto||'').trim();if(t.length<3)E('Escreva a mensagem.');const para=o.para==='todos'?MSG_PERFIS:[o.para];if(!para.length||!para.every(r=>MSG_PERFIS.includes(r)))E('Escolha para quem enviar.');
 await Store.apply([novaMsg({para,tipo:'mensagem',titulo:String(o.titulo||'').trim()||'Mensagem de '+Me.nome,texto:t})])}

/* ---------- onde cada ação acontece e como ela é editada ---------- */
const APROV_META={
 apurar:{tela:['fiscal','apur','fi2','Abrir Apuração'],rot:['Competência']},desfazerApuracao:{tela:['fiscal','apur','fi2','Abrir Apuração'],rot:['Competência']},
 entregarObrig:{tela:['fiscal','obrig','fi2','Abrir Obrigações'],rot:['Competência','Obrigação','Recibo/protocolo'],fixo:[3]},
 lancarFolha:{tela:['folha','proc','fo','Abrir Processar folha'],rot:['Competência']},desfazerFolha:{tela:['folha','proc','fo','Abrir Processar folha'],rot:['Competência']},
 lancarDepr:{tela:['contabil','imob','ct','Abrir Imobilizado'],rot:['Competência']},desfazerDepr:{tela:['contabil','imob','ct','Abrir Imobilizado'],rot:['Competência']},
 salvarCliente:{tela:['escritorio','carteira','es','Abrir Carteira']},criarProcesso:{tela:['escritorio','carteira','es','Abrir Escritório']},toggleEtapa:{fixo:[0,1],tela:['escritorio','depto','es','Abrir Escritório']},
 lancarDP:{fixo:[1],tela:['folha','dp','fo','Abrir Férias, 13º e rescisão'],rot:['Tipo']},desfazerDP:{fixo:[0],tela:['folha','dp','fo','Abrir Férias, 13º e rescisão']},
 registrarAfast:{tela:['folha','afast','fo','Abrir Afastamentos']},excluirAfast:{fixo:[0],tela:['folha','afast','fo','Abrir Afastamentos']},enviarESocial:{fixo:[0],tela:['folha','esoc','fo','Abrir eSocial'],rot:['Evento','Recibo']},
 cancelarNF:{fixo:[0],rot:['Nota','Justificativa'],tela:['vendas','notas','vn','Abrir Vendas e notas']},
 darEntrada:{fixo:[0],tela:['compras','','','Abrir Compras']},recusarNota:{fixo:[0],tela:['compras','','','Abrir Compras']},estornarEntrada:{fixo:[0],tela:['compras','','','Abrir Compras']},
 pagarTitulo:{fixo:[0],tela:['financeiro','pagar','fi','Abrir Contas a pagar']},estornarBaixa:{fixo:[0],tela:['financeiro','pagar','fi','Abrir Contas a pagar']},
 concluirConc:{fixo:[0],rot:['','Competência'],tela:['financeiro','banco','fi','Abrir Bancos e conciliação']},reabrirConc:{fixo:[0],tela:['financeiro','banco','fi','Abrir Bancos e conciliação']},
 adquirirAtivo:{tela:['contabil','imob','ct','Abrir Imobilizado']},lancManual:{tela:['contabil','diario','ct','Abrir Diário']},estornarLanc:{fixo:[0],rot:['Lançamento','Motivo'],tela:['contabil','diario','ct','Abrir Diário']},
 salvarProduto:{tela:['cadastros','prod','ca','Abrir Produtos']}
};
const _ROT={c:'Conta',l:'D/C',v:'Valor',hist:'Histórico',data:'Data',motivo:'Justificativa/motivo',proto:'Recibo/protocolo',valor:'Valor',juros:'Juros',desc:'Descrição/desconto',nome:'Nome',ym:'Competência',cod:'Obrigação',ini:'Início',fim:'Fim',tipo:'Tipo',linhas:'Linha',preco:'Preço',obs:'Observação'};
/* campos que dá para editar no pedido: textos e números (ids e bancos ficam fixos) */
function aprovCampos(a){const args=a.args.map(_unmark),M=APROV_META[a.nome]||{},fixo=M.fixo||[],out=[];
 const walk=(v,path,label)=>{if(v===undefined||v===null)return;if(typeof v==='string'||typeof v==='number')out.push({path,label,val:v,num:typeof v==='number'});
  else if(Array.isArray(v))v.forEach((x,i)=>walk(x,path.concat(i),label+' '+(i+1)));
  else if(typeof v==='object')Object.keys(v).forEach(k=>{if(/(^id$|Id$|^b$|^banco$)/.test(k))return;walk(v[k],path.concat(k),(label?label+' · ':'')+(_ROT[k]||k))})};
 args.forEach((x,i)=>{if(fixo.includes(i))return;walk(x,[i],(M.rot&&M.rot[i])||('Dado '+(i+1)))});return out}
function aplicarCampos(a,vals){const args=clone(a.args.map(_unmark)),campos=aprovCampos(a),mud=[];
 campos.forEach((c,i)=>{if(vals[i]===undefined)return;const novo=c.num?num(vals[i]):String(vals[i]).trim();if(String(novo)===String(c.val))return;
  let o=args;for(let k=0;k<c.path.length-1;k++)o=o[c.path[k]];o[c.path[c.path.length-1]]=novo;mud.push({campo:c.label,de:String(c.val),para:String(novo)})});
 return{args,mud}}

const pendentesAprov=()=>list('aprov').filter(a=>a.status==='pendente').sort((x,y)=>x.ts-y.ts);
const _ver=a=>a.por&&a.por.nome?a.por.nome:'o estagiário';
async function aprovarSolic(id,opt){
 need('aprovar');const a=G('aprov',id);if(!a||a.status!=='pendente')E('Este pedido não está mais aguardando aprovação.');
 const T=APROV_REG[a.nome];if(!T)E('Ação desconhecida: '+a.nome+'.');
 const prev=Me._exec;Me._exec=true;let r;
 try{r=await T.fn(...a.args.map(_unmark))}
 catch(e){Me._exec=prev;if(e instanceof Err){const b=clone(a);b.erro=e.message;await Store.apply([['put','aprov',id,b]]);throw new Err('Não foi possível executar: '+e.message+' Use "Corrigir e aprovar" para ajustar o pedido, ou reprove com o motivo.')}throw e}
 Me._exec=prev;const b=clone(G('aprov',id)||a);b.status='aprovada';delete b.erro;b.res=(r&&r.id)||null;b.rev={nome:Me.nome,role:Me.role};b.fim=Date.now();
 const c=b.corrigido,txt=c?Me.nome+' corrigiu e aprovou o seu pedido "'+b.desc+'".'+(c.mud.length?' O que mudou: '+c.mud.map(m=>m.campo+': "'+m.de+'" → "'+m.para+'"').join('; ')+'.':'')+(c.obs?' Observação: '+c.obs:''):Me.nome+' aprovou o seu pedido: '+b.desc+'.';
 await Store.apply([['put','aprov',id,b],novaMsg({para:'estagiario',tipo:c?'correcao':'aprovada',titulo:c?'Seu pedido foi corrigido e aprovado':'Pedido aprovado',texto:txt,link:['gestao','aprov','ge'],ref:id}),aud('Aprovou o pedido do estagiário '+_ver(a)+(c?' (com correção)':''),id,b.desc)])}
async function corrigirEAprovar(id,vals,obs){
 need('aprovar');const a=G('aprov',id);if(!a||a.status!=='pendente')E('Este pedido não está mais aguardando aprovação.');
 const T=APROV_REG[a.nome];if(!T)E('Ação desconhecida.');const{args,mud}=aplicarCampos(a,vals||[]);
 if(!mud.length&&String(obs||'').trim().length<5)E('Altere algum campo ou escreva uma observação para o estagiário.');
 const b=clone(a);b.args=JSON.parse(JSON.stringify(args.map(_mark)));b.desc=T.desc(...args);b.corrigido={por:Me.nome,role:Me.role,mud,obs:String(obs||'').trim()};delete b.erro;
 await Store.apply([['put','aprov',id,b]]);await aprovarSolic(id)}
async function reprovarSolic(id,motivo){
 need('aprovar');const a=G('aprov',id);if(!a||a.status!=='pendente')E('Este pedido não está mais aguardando aprovação.');
 if(String(motivo||'').trim().length<5)E('Explique o motivo (mínimo 5 caracteres) para o estagiário saber o que corrigir.');
 const b=clone(a);b.status='reprovada';b.motivo=String(motivo).trim();b.rev={nome:Me.nome,role:Me.role};b.fim=Date.now();
 await Store.apply([['put','aprov',id,b],novaMsg({para:'estagiario',tipo:'reprovada',titulo:'Pedido devolvido para correção',texto:Me.nome+' devolveu "'+a.desc+'": '+b.motivo,link:['gestao','aprov','ge'],ref:id}),aud('Reprovou o pedido do estagiário '+_ver(a),id,a.desc+' · '+b.motivo)])}
async function dispensarSolic(id){const a=G('aprov',id);if(!a||a.status==='pendente')return;await Store.apply([['del','aprov',id]])}
/* o estagiário corrige o que foi devolvido e reenvia, sem refazer tudo do zero */
async function reenviarAprov(id,vals,obs){
 const a=G('aprov',id);if(!a||!['reprovada','desfeita'].includes(a.status))E('Só pedidos devolvidos podem ser corrigidos e reenviados.');
 const T=APROV_REG[a.nome];if(!T)E('Ação desconhecida.');const{args,mud}=aplicarCampos(a,vals||[]);
 const desc=T.desc(...args),nid2=nid('v'),k=a.nome+'|'+JSON.stringify(args.map(_mark));
 if(list('aprov').some(x=>x.status==='pendente'&&x.k===k))E('Esse pedido já está aguardando aprovação.');
 const doc={id:nid2,nome:a.nome,args:JSON.parse(JSON.stringify(args.map(_mark))),desc,k,por:{uid:Me.uid,nome:Me.nome},status:'pendente',ym:curYm,ts:Date.now(),reenvio:{de:id,mud,obs:String(obs||'').trim()}};
 await Store.apply([['del','aprov',id],['put','aprov',nid2,doc],novaMsg({para:APROV_REVISORES,tipo:'aprovacao',titulo:'Pedido corrigido e reenviado',texto:Me.nome+' corrigiu e reenviou: '+desc+(mud.length?'. Mudou: '+mud.map(m=>m.campo+': "'+m.de+'" → "'+m.para+'"').join('; '):'')+(obs?'. '+obs:''),link:['gestao','aprov','ge'],ref:nid2}),aud('Corrigiu e reenviou pedido',nid2,desc)])}

/* ---------- voltar atrás ---------- */
async function desfazerEntrega(ym,cod,cid){need('obrig');cid=cid||Store.co;const id=cid+'_'+ym+'_'+cod;if(!G('obr',id))E('Esta entrega não está registrada.');await Store.apply([['del','obr',id],aud('Desfez o registro de entrega',id,cod)])}
async function reemitirNF(id){
 need('nfRascunho');const o=G('nfs',id);if(!o||o.status!=='cancelada')E('Só uma nota cancelada pode ser reemitida.');
 const n=clone(o);n.id=nid('n');n.status='rascunho';n.h.numero=String(proxNum(o.tipo==='nfse'?'nfse':'nfe'));n.h.data=today;n.reemitidaDe=id;
 ['autorizadaEm','aprovadoPor','chave','protocolo','tot','entryId','titleId','cmv','cancelamento','conf','enviadoPor','motivoFila','devolvida','rejMotivo','rej'].forEach(k=>{delete n[k]});
 await Store.apply([['put','nfs',n.id,n],aud('Reemitiu nota cancelada como rascunho',n.id,'a partir de '+o.h.numero)]);return n}
/* o que desfaz cada ação aprovada: t=rótulo do botão; f=como desfaz; res=precisa do id gerado */
const APROV_INV={
 apurar:{t:'Desfazer a apuração',f:(a)=>desfazerApuracao(a.args[0])},
 lancarFolha:{t:'Desfazer a folha',f:a=>desfazerFolha(a.args[0])},
 lancarDepr:{t:'Desfazer a depreciação',f:a=>desfazerDepr(a.args[0])},
 darEntrada:{t:'Estornar a entrada',f:a=>estornarEntrada(a.args[0])},
 pagarTitulo:{t:'Estornar a baixa',f:a=>estornarBaixa(a.args[0])},
 lancManual:{t:'Estornar o lançamento',res:1,f:(a,m)=>estornarLanc(a.res,'Desfeito na revisão: '+m)},
 concluirConc:{t:'Reabrir a conciliação',f:a=>reabrirConc(a.args[0],a.args[1])},
 registrarAfast:{t:'Excluir o afastamento',res:1,f:a=>excluirAfast(a.res)},
 entregarObrig:{t:'Desfazer o registro de entrega',f:a=>desfazerEntrega(a.args[0],a.args[1],a.args[3])},
 cancelarNF:{t:'Reemitir a nota como rascunho',f:a=>reemitirNF(a.args[0]),nota:1}
};
const podeDesfazer=a=>a.status==='aprovada'&&!a.desfeita&&!!APROV_INV[a.nome]&&(!APROV_INV[a.nome].res||!!a.res);
async function desfazerAprov(id,motivo){
 need('aprovar');const a=G('aprov',id);if(!a||!podeDesfazer(a))E('Esta aprovação não pode ser desfeita por aqui.');
 if(String(motivo||'').trim().length<5)E('Explique por que está voltando atrás (mínimo 5 caracteres).');
 const I=APROV_INV[a.nome],a2=Object.assign({},a,{args:a.args.map(_unmark)});
 await I.f(a2,String(motivo).trim());
 const b=clone(G('aprov',id));b.status='desfeita';b.desfeita={por:Me.nome,role:Me.role,motivo:String(motivo).trim(),acao:I.t,ts:Date.now()};
 const tela=(APROV_META[a.nome]||{}).tela;
 await Store.apply([['put','aprov',id,b],novaMsg({para:'estagiario',tipo:'desfeita',titulo:I.nota?'Nota reemitida como rascunho':'Uma aprovação foi desfeita',texto:Me.nome+' voltou atrás em "'+a.desc+'" ('+I.t.toLowerCase()+'): '+b.desfeita.motivo+'. Abra o pedido em Aprovações para corrigir e reenviar.',link:['gestao','aprov','ge'],ref:id}),aud('Desfez aprovação ('+I.t+')',id,a.desc+' · '+b.desfeita.motivo)])}
