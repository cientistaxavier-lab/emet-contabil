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
 await Store.apply([['put','aprov',id,doc],aud('Enviou para aprovação',id,desc)]);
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

const pendentesAprov=()=>list('aprov').filter(a=>a.status==='pendente').sort((x,y)=>x.ts-y.ts);
async function aprovarSolic(id){
 need('aprovar');const a=G('aprov',id);if(!a||a.status!=='pendente')E('Este pedido não está mais aguardando aprovação.');
 const T=APROV_REG[a.nome];if(!T)E('Ação desconhecida: '+a.nome+'.');
 const prev=Me._exec;Me._exec=true;
 try{await T.fn(...a.args.map(_unmark))}
 catch(e){Me._exec=prev;if(e instanceof Err){const b=clone(a);b.erro=e.message;await Store.apply([['put','aprov',id,b]]);throw new Err('Não foi possível executar: '+e.message+' Reprove com o motivo para o estagiário corrigir.')}throw e}
 Me._exec=prev;const b=clone(G('aprov',id)||a);b.status='aprovada';delete b.erro;b.rev={nome:Me.nome,role:Me.role};b.fim=Date.now();
 await Store.apply([['put','aprov',id,b],aud('Aprovou o pedido do estagiário '+a.por.nome,id,a.desc)])}
async function reprovarSolic(id,motivo){
 need('aprovar');const a=G('aprov',id);if(!a||a.status!=='pendente')E('Este pedido não está mais aguardando aprovação.');
 if(String(motivo||'').trim().length<5)E('Explique o motivo (mínimo 5 caracteres) para o estagiário saber o que corrigir.');
 const b=clone(a);b.status='reprovada';b.motivo=String(motivo).trim();b.rev={nome:Me.nome,role:Me.role};b.fim=Date.now();
 await Store.apply([['put','aprov',id,b],aud('Reprovou o pedido do estagiário '+a.por.nome,id,a.desc+' · '+b.motivo)])}
async function dispensarSolic(id){const a=G('aprov',id);if(!a||a.status==='pendente')return;await Store.apply([['del','aprov',id]])}
