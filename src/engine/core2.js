/* ===== Emet · núcleo 2: cadastros, vendas, compras, financeiro, bancos, ativos ===== */

/* ---------- cadastros ---------- */
async function salvarParceiro(o){
 need('cadastro');
 const nome=String(o.nome||'').trim();if(nome.length<3)E('Informe o nome ou a razão social (mínimo 3 letras).');
 const ok=o.docTipo==='cnpj'?cnpjOk(o.doc):cpfOk(o.doc);
 if(!ok)E((o.docTipo==='cnpj'?'CNPJ':'CPF')+' inválido: os dígitos verificadores não conferem. É a mesma checagem que a SEFAZ faz na nota.');
 if(!UFS[o.uf])E('Escolha a UF.');
 if(o.ind==='1'&&!String(o.ie||'').trim())E('Contribuinte do ICMS precisa de inscrição estadual. Se não tem, marque "Não contribuinte" ou "Isento".');
 if(o.ind!=='1'&&String(o.ie||'').trim())E('Inscrição estadual informada para quem não é contribuinte. Deixe a IE vazia ou marque "Contribuinte".');
 const dup=list('partners').find(p=>p.id!==o.id&&digits(p.doc)===digits(o.doc));
 if(dup)E('Já existe cadastro com este documento: '+dup.nome+'.');
 const id=o.id||nid('p');
 const p={id,papel:o.papel||'cliente',nome,docTipo:o.docTipo,doc:String(o.doc).trim(),uf:o.uf,mun:String(o.mun||'').trim(),ie:String(o.ie||'').trim(),ind:o.ind||'9',ativo:o.ativo!==false};
 await Store.apply([['put','partners',id,p],aud(o.id?'Alterou cadastro':'Criou cadastro',id,nome)]);return p;
}
async function salvarProduto(o){
 need('cadastro');
 const old=o.id?G('products',o.id):null;
 const desc=String(o.desc||'').trim();if(desc.length<3)E('Descreva o produto (mínimo 3 letras).');
 if(!/^\d{8}$/.test(String(o.ncm||'').trim()))E('O NCM tem sempre 8 dígitos (consulte a tabela TIPI). Ele define a tributação da mercadoria.');
 const preco=r2(num(o.preco));if(!(preco>0))E('Informe um preço de venda maior que zero.');
 if(old&&Math.abs(old.preco-preco)>0.004)need('produtoPreco');
 const min=Math.max(0,num(o.min));
 const id=o.id||nid('i');
 const p={id,cod:String(o.cod||'').trim()||('P'+(list('products').length+1)),desc,ncm:String(o.ncm).trim(),un:String(o.un||'un').trim(),preco,min,qty:old?old.qty:0,custo:old?old.custo:0,ativo:true};
 await Store.apply([['put','products',id,p],aud(old?'Alterou produto':'Criou produto',id,desc)]);return p;
}

/* ---------- vendas: validações extras ---------- */
function validarVenda(nf){
 const R=validarNF(nf,nf.id),cfg=CFG();
 const add=(g,t,ok,nivel,m,p,c)=>R.push({g,t,ok,nivel,m,p,c});
 if(cfg){
  add('Empresa','Emitente igual ao cadastro da empresa',digits(nf.e.cnpj)===digits(cfg.cnpj),'erro','O CNPJ do emitente ('+nf.e.cnpj+') difere do CNPJ da empresa ('+cfg.cnpj+').','Só a própria empresa emite nota em seu nome.','Corrija o emitente da nota.');
  add('Empresa','Regime da nota igual ao regime da empresa',nf.e.regime===cfg.regime,'erro','A nota usa o regime "'+nf.e.regime+'", mas a empresa é "'+cfg.regime+'".','O regime define se o código é CST (Presumido/Real) ou CSOSN (Simples).','Ajuste o regime tributário do emitente.');
 }
 add('Período','Competência aberta',!isClosed(ymOf(nf.h.data)),'erro','O mês '+mesNome(ymOf(nf.h.data))+' está fechado.','Período fechado não aceita novos fatos contábeis.','Use uma data em mês aberto ou peça ao diretor para reabrir o período.');
 const need_={};
 nf.itens.forEach((it,i)=>{
  if(!it.prodId)return;const p=G('products',it.prodId);const g='Item '+(i+1);
  if(!p){add(g,'Produto existe no cadastro',false,'erro','O produto deste item não existe mais no cadastro.','Sem cadastro não há controle de estoque nem custo.','Refaça o item a partir do cadastro de produtos.');return}
  add(g,'NCM igual ao do cadastro',String(it.ncm).trim()===p.ncm,'erro','O NCM da nota ('+it.ncm+') difere do cadastro ('+p.ncm+') para "'+p.desc+'".','NCM errado muda a tributação e o fisco cruza esse dado com o cadastro de entradas.','Use o NCM '+p.ncm+'.');
  need_[it.prodId]=(need_[it.prodId]||0)+num(it.q);
  const pu=num(it.v);if(p.custo>0)add(g,'Preço de venda acima do custo médio',pu>=p.custo,'alerta','O preço unitário ('+brl(pu)+') é menor que o custo médio ('+brl(p.custo)+').','Vender abaixo do custo gera prejuízo em cada unidade.','Revise o preço ou obtenha autorização do diretor.');
 });
 Object.keys(need_).forEach(pid=>{const p=G('products',pid);if(!p)return;add('Estoque','Saldo suficiente de "'+p.desc+'"',p.qty+1e-9>=need_[pid],'erro','Saldo de '+p.qty+' un e a nota pede '+need_[pid]+'.','Vender sem estoque distorce o custo e indica falha de entrada de compra.','Dê entrada na compra pendente ou reduza a quantidade.')});
 if(nf.clienteId){const c=G('partners',nf.clienteId);if(c)add('Destinatário','Documento igual ao do cadastro do cliente',digits(c.doc)===digits(nf.d.doc),'alerta','O documento da nota difere do cadastro de "'+c.nome+'".','Divergência entre nota e cadastro costuma ser digitação.','Confira com o cliente.')}
 const mx=Math.max(1523,...list('nfs').filter(n=>(n.tipo||'nfe')==='nfe'&&n.id!==nf.id&&n.status!=='rascunho').map(n=>+n.h.numero||0));
 if(+nf.h.numero>mx+1)add('Cabeçalho','Numeração sequencial',false,'alerta','O número '+nf.h.numero+' pula a sequência (último usado: '+mx+').','Saltos de numeração exigem inutilização junto à SEFAZ.','Use o número '+(mx+1)+'.');
 return R;
}
function validarServico(nf){
 const R=validarNFSe(nf,nf.id),cfg=CFG();
 const add=(g,t,ok,nivel,m,p,c)=>R.push({g,t,ok,nivel,m,p,c});
 if(cfg){add('Empresa','Prestador igual ao cadastro da empresa',digits(nf.e.cnpj)===digits(cfg.cnpj),'erro','O CNPJ do prestador difere do CNPJ da empresa ('+cfg.cnpj+').','Só a própria empresa emite nota em seu nome.','Corrija o prestador.');
  add('Empresa','Regime da nota igual ao regime da empresa',nf.e.regime===cfg.regime,'erro','Regime da nota ("'+nf.e.regime+'") difere do da empresa ("'+cfg.regime+'").','No Simples o ISS vai no DAS; nos demais regimes é guia própria.','Ajuste o regime.')}
 add('Período','Competência aberta',!isClosed(ymOf(nf.h.data)),'erro','O mês '+mesNome(ymOf(nf.h.data))+' está fechado.','Período fechado não aceita novos fatos.','Use data em mês aberto ou peça reabertura.');
 return R;
}

/* ---------- vendas: montagem e fluxo ---------- */
const proxNum=tipo=>Math.max(tipo==='nfe'?1523:40,...list('nfs').filter(n=>(n.tipo||'nfe')===tipo).map(n=>+n.h.numero||0))+1;
function montarVenda(o){
 const cfg=CFG(),cli=G('partners',o.clienteId);
 if(!cfg)E('Cadastre a empresa primeiro.');if(!cli)E('Escolha o cliente.');
 if(!(o.itens||[]).length)E('Adicione ao menos um item.');
 const simples=cfg.regime==='simples',interna=cfg.uf===cli.uf;let soma=0;
 const itens=o.itens.map(i=>{
  const p=G('products',i.prodId);if(!p)E('Escolha o produto de cada item.');
  const q=num(i.q);if(!(q>0))E('A quantidade de "'+p.desc+'" precisa ser maior que zero.');
  const v=num(i.preco)>0?num(i.preco):p.preco;const bruto=r2(q*v);soma+=bruto;
  const al=simples?0:(interna?18:aliqInter(cfg.uf,cli.uf));const ic=simples?0:r2(bruto*al/100);
  return{prodId:p.id,d:p.desc,ncm:p.ncm,cfop:(interna?'5':'6')+'102',cst:simples?'102':'00',q:String(q),v:fmt2(v),dsc:'0',bc:simples?'0':fmt2(bruto),al:simples?'0':String(al),ic:simples?'0':fmt2(ic),mva:'0',ai:'0',bst:'0',ist:'0'};
 });
 const frete=Math.max(0,num(o.frete));
 return{id:nid('n'),tipo:'nfe',status:'rascunho',clienteId:cli.id,cond:+o.cond||30,
  h:{natureza:'Venda de mercadoria adquirida de terceiros',data:o.data||today,serie:'1',numero:String(proxNum('nfe'))},
  e:{nome:cfg.nome,cnpj:cfg.cnpj,uf:cfg.uf,ie:cfg.ie,regime:cfg.regime},
  d:{nome:cli.nome,tipo:cli.docTipo,doc:cli.doc,uf:cli.uf,ind:cli.ind,ie:cli.ie},
  itens,t:{frete:fmt2(frete),total:fmt2(soma+frete)},criadoPor:{uid:Me.uid,nome:Me.nome,role:Me.role},ts:Date.now()};
}
function montarServico(o){
 const cfg=CFG(),cli=G('partners',o.clienteId);
 if(!cfg)E('Cadastre a empresa primeiro.');if(!cli)E('Escolha o tomador do serviço.');
 const v=num(o.valor);if(!(v>0))E('Informe o valor do serviço.');
 const al=num(o.aliq)||5,iss=r2(v*al/100);
 return{id:nid('n'),tipo:'nfse',status:'rascunho',clienteId:cli.id,cond:+o.cond||30,
  h:{data:o.data||today,numero:String(proxNum('nfse'))},
  e:{nome:cfg.nome,cnpj:cfg.cnpj,mun:cfg.mun,im:cfg.im,regime:cfg.regime},
  d:{nome:cli.nome,tipo:cli.docTipo,doc:cli.doc,mun:cli.mun||cfg.mun},
  s:{desc:String(o.desc||'').trim(),item:o.item||'17.01',valor:fmt2(v),ded:'0',aliq:String(al),iss:fmt2(iss),ret:o.ret?'1':'0'},
  criadoPor:{uid:Me.uid,nome:Me.nome,role:Me.role},ts:Date.now()};
}
async function criarNF(nf){need('nfRascunho');await Store.apply([['put','nfs',nf.id,nf],aud('Criou '+(nf.tipo==='nfse'?'NFS-e':'NF-e')+' (rascunho)',nf.id,nf.d.nome)]);return nf}
async function salvarNF(nf){
 need('nfRascunho');const old=G('nfs',nf.id);if(!old)E('Nota não encontrada.');
 if(!['rascunho','rejeitada'].includes(old.status))E('Só rascunhos e notas rejeitadas podem ser editados. Nota autorizada não se edita: cancele e emita outra.');
 nf.status=old.status;await Store.apply([['put','nfs',nf.id,nf]]);
}
async function excluirRascunho(id){need('nfRascunho');const n=G('nfs',id);if(!n)return;if(!['rascunho','rejeitada'].includes(n.status))E('Só rascunhos podem ser excluídos.');await Store.apply([['del','nfs',id],aud('Excluiu rascunho',id,n.d.nome)])}

function titulo(o){return{id:nid('t'),tipo:o.tipo,conta:o.conta,parceiroId:o.parceiroId||null,desc:o.desc,valor:r2(o.valor),venc:o.venc,emissao:o.emissao||today,status:'aberto',origem:o.origem||{}}}

function autorizarOps(nf){
 const cfg=CFG(),isS=nf.tipo==='nfse',ops=[];let linhas,hist,vt;
 nf.status='autorizada';nf.autorizadaEm=Date.now();nf.aprovadoPor={uid:Me.uid,nome:Me.nome,role:Me.role};
 if(!isS){
  nf.chave=gerarChave(nf);nf.protocolo=pad(UFS[nf.e.uf],2)+String(Date.now()).slice(-13);
  nf.tot=totaisNF(nf);const T=nf.tot;
  linhas=[{c:'1.1.02',l:'D',v:T.total},{c:'4.1.01',l:'C',v:r2(T.total-T.st)}];
  if(T.st>0)linhas.push({c:'2.1.09',l:'C',v:T.st});
  if(T.icms>0)linhas.push({c:'4.2.01',l:'D',v:T.icms},{c:'2.1.03',l:'C',v:T.icms});
  const q={};nf.itens.forEach(it=>{if(it.prodId)q[it.prodId]=(q[it.prodId]||0)+num(it.q)});
  let cmv=0;const det=[];
  for(const pid in q){const p=clone(G('products',pid));if(!p)E('O produto de um item não existe mais no cadastro.');
   if(p.qty+1e-9<q[pid])E('Estoque insuficiente de "'+p.desc+'": saldo '+p.qty+', venda de '+q[pid]+'.');
   const c=r2(q[pid]*p.custo);cmv+=c;det.push({prodId:pid,q:q[pid],custo:c});p.qty=r2(p.qty-q[pid]);ops.push(['put','products',pid,p])}
  cmv=r2(cmv);nf.cmv={total:cmv,itens:det};
  if(cmv>0)linhas.push({c:'5.1.01',l:'D',v:cmv},{c:'1.1.03',l:'C',v:cmv});
  hist='Venda conforme NF-e nº '+nf.h.numero+' para '+nf.d.nome;vt=T.total;
 }else{
  nf.tot=totaisNFSe(nf);const v=nf.tot.total,iss=nf.tot.imp,ret=nf.s.ret==='1',sim=cfg.regime==='simples';
  nf.codigo=('ISS'+String(Date.now()).slice(-8)+pad(+nf.h.numero%1000,3)).toUpperCase();nf.protocolo=String(Date.now()).slice(-13);
  vt=r2(v-(ret&&!sim?iss:0));linhas=[{c:'1.1.02',l:'D',v:vt},{c:'4.1.02',l:'C',v}];
  if(!sim&&iss>0){linhas.push({c:'4.2.03',l:'D',v:iss});if(!ret)linhas.push({c:'2.1.08',l:'C',v:iss})}
  hist='Serviço conforme NFS-e nº '+nf.h.numero+' para '+nf.d.nome;
 }
 const en=entryOps({data:nf.h.data,hist,linhas,origem:{tipo:'nf',ref:nf.id}});nf.entryId=en.e.id;
 const t=titulo({tipo:'receber',conta:'1.1.02',parceiroId:nf.clienteId,desc:(isS?'NFS-e ':'NF-e ')+nf.h.numero+' · '+nf.d.nome,valor:vt,venc:addDays(nf.h.data,nf.cond||30),emissao:nf.h.data,origem:{tipo:'nf',ref:nf.id}});
 nf.titleId=t.id;
 ops.unshift(['put','nfs',nf.id,nf]);ops.push(...en.ops,['put','titles',t.id,t],aud('Autorizou '+(isS?'NFS-e ':'NF-e ')+nf.h.numero+' (simulação)',nf.id,brl(vt)));
 return ops;
}
async function transmitirNF(id){
 const nf=clone(G('nfs',id));if(!nf)E('Nota não encontrada.');
 if(!['rascunho','rejeitada','aguardando'].includes(nf.status))E('Esta nota já foi processada ('+nf.status+').');
 const isS=nf.tipo==='nfse',R=isS?validarServico(nf):validarVenda(nf),erros=R.filter(x=>!x.ok&&x.nivel==='erro');
 const total=isS?num(nf.s.valor):num(nf.t.total),cfg=CFG(),role=Me.role;
 nf.conf={erros:erros.length,alertas:R.filter(x=>!x.ok&&x.nivel==='alerta').length,ts:Date.now(),por:Me.nome};
 if(role==='estagiario'||role==='contador'){
  need('nfRascunho');
  if(erros.length){await Store.apply([['put','nfs',id,nf]]);return{ok:false,R,msg:'A conferência achou '+erros.length+' erro(s). Corrija antes de enviar para revisão.'}}
  nf.status='aguardando';nf.motivoFila='revisão';nf.enviadoPor={uid:Me.uid,nome:Me.nome};
  await Store.apply([['put','nfs',id,nf],novaMsg({para:['analista','diretor','contador'],tipo:'aprovacao',titulo:'Nota para revisar',texto:Me.nome+' enviou a nota '+nf.h.numero+' ('+(nf.d&&nf.d.nome||'')+') para revisão.',link:['vendas','fila','vn']}),aud('Enviou nota para revisão',id,nf.d.nome)]);Prog.mark('nf_revisao');
  return{ok:true,fila:true,R,msg:'Enviada para revisão do analista. Estagiário prepara, quem tem alçada transmite.'};
 }
 if(erros.length){nf.status='rejeitada';nf.rej=(nf.rej||0)+1;await Store.apply([['put','nfs',id,nf],aud('Nota REJEITADA na transmissão (simulação)',id,erros.length+' erro(s)')]);Prog.mark('nf_rejeitada');return{ok:false,R,msg:'NOTA REJEITADA (simulação): '+erros.length+' erro(s). Nada foi emitido. Corrija e transmita de novo.'}}
 if(role==='analista'&&total>cfg.alcadaNF){
  if(nf.status==='aguardando')E('Esta nota ('+brl(total)+') está acima da sua alçada de '+brl(cfg.alcadaNF)+'. Só o diretor aprova.');
  nf.status='aguardando';nf.motivoFila='alçada';nf.enviadoPor={uid:Me.uid,nome:Me.nome};
  await Store.apply([['put','nfs',id,nf],aud('Nota acima da alçada enviada ao diretor',id,brl(total))]);
  return{ok:true,fila:true,R,msg:'Valor de '+brl(total)+' acima da sua alçada ('+brl(cfg.alcadaNF)+'). A nota foi para a fila de aprovação do diretor.'};
 }
 nf.rejMotivo=null;
 await Store.apply(autorizarOps(nf));Prog.mark('nf_autorizada');if(nf.rej)Prog.mark('nf_corrigida');
 return{ok:true,R,msg:(isS?'NFS-e':'NF-e')+' AUTORIZADA (simulação). Lançamento, imposto'+(isS?'':', baixa de estoque')+' e título gerados.'};
}
async function recusarNF(id,motivo){
 if(!['analista','diretor'].includes(Me.role))E('Só analista ou diretor recusam notas da fila.');
 if(String(motivo||'').trim().length<5)E('Diga ao autor o que corrigir (mínimo 5 caracteres).');
 const nf=clone(G('nfs',id));if(!nf||nf.status!=='aguardando')E('A nota não está na fila.');
 nf.status='rascunho';nf.devolvida=String(motivo).trim();
 await Store.apply([['put','nfs',id,nf],novaMsg({para:'estagiario',tipo:'reprovada',titulo:'Nota devolvida para correção',texto:Me.nome+' devolveu a nota '+nf.h.numero+': '+String(motivo).trim(),link:['vendas','notas','vn'],ref:id}),aud('Devolveu nota ao autor',id,motivo)]);
}
async function cancelarNF(id,motivo){
 need('nfCancelar');const nf=clone(G('nfs',id));if(!nf||nf.status!=='autorizada')E('Só nota autorizada pode ser cancelada.');
 if(String(motivo||'').trim().length<15)E('A justificativa do cancelamento exige no mínimo 15 caracteres (regra da SEFAZ para NF-e).');
 const t=clone(G('titles',nf.titleId));
 if(t&&t.status==='pago')E('O valor desta nota já foi recebido. Estorne o recebimento no financeiro antes de cancelar.');
 const ym=ymOf(nf.h.data);if(G('apur',ym))E('A apuração de '+mesNome(ym)+' já foi gerada com esta nota. Desfaça a apuração, cancele a nota e apure de novo.');
 const en=G('entries',nf.entryId);const r=estornoOps(en,'cancelamento NF '+nf.h.numero);const ops=[...r.ops];
 if(nf.cmv)nf.cmv.itens.forEach(it=>{const p=clone(G('products',it.prodId));if(p){const q0=p.qty;p.qty=r2(p.qty+it.q);p.custo=p.qty>0?r4((q0*p.custo+it.custo)/p.qty):p.custo;ops.push(['put','products',p.id,p])}});
 if(t){t.status='cancelado';ops.push(['put','titles',t.id,t])}
 nf.status='cancelada';nf.cancelamento={motivo:String(motivo).trim(),por:Me.nome,ts:Date.now()};ops.push(['put','nfs',id,nf],aud('Cancelou nota '+nf.h.numero,id,motivo));
 await Store.apply(ops);Prog.mark('nf_cancelada');
}

/* ---------- compras ---------- */
async function criarPedido(o){
 need('compraCriar');const f=G('partners',o.fornecedorId);if(!f||f.papel==='cliente')E('Escolha um fornecedor.');
 if(!(o.itens||[]).length)E('Adicione itens ao pedido.');
 const itens=o.itens.map(i=>{const p=G('products',i.prodId);if(!p)E('Escolha o produto de cada item.');const q=num(i.q),v=num(i.v);if(!(q>0))E('Quantidade de "'+p.desc+'" precisa ser maior que zero.');if(!(v>0))E('Informe o custo unitário de "'+p.desc+'".');return{prodId:p.id,q,v:r2(v)}});
 const id=nid('c');const pc={id,num:'PC-'+pad(list('purchases').length+1,4),fornecedorId:f.id,data:o.data||today,cond:+o.cond||30,itens,status:'pedido',criadoPor:{uid:Me.uid,nome:Me.nome}};
 await Store.apply([['put','purchases',id,pc],aud('Criou pedido de compra',id,pc.num+' · '+f.nome)]);return pc;
}
const trocaDV=s=>{s=digits(s);return s.slice(0,-1)+String((+s.slice(-1)+4)%10)};
async function simularNota(id,comErro){
 const pc=clone(G('purchases',id));if(!pc||pc.status!=='pedido')E('Só pedidos em aberto recebem nota.');
 const f=G('partners',pc.fornecedorId),cfg=CFG();const itens=pc.itens.map(i=>({prodId:i.prodId,q:i.q,v:i.v}));
 let numero=String(1000+Math.floor(Math.random()*8000)),cnpjE=f.doc,treino=null;
 const al=(cfg.regime==='simples'||f.ind==='9')?0:(f.uf===cfg.uf?18:aliqInter(f.uf,cfg.uf));
 if(comErro){
  const outras=list('purchases').filter(p=>p.id!==pc.id&&p.fornecedorId===pc.fornecedorId&&p.nota);
  const op=['qtd','preco','cnpj','chave','icms'];if(outras.length)op.push('dup');
  treino=op[Math.floor(Math.random()*op.length)];const k=Math.floor(Math.random()*itens.length);
  if(treino==='qtd')itens[k].q=itens[k].q+Math.max(1,Math.round(itens[k].q*0.1));
  if(treino==='preco')itens[k].v=r2(itens[k].v*1.08);
  if(treino==='cnpj')cnpjE=trocaDV(f.doc);
  if(treino==='dup')numero=outras[0].nota.numero;
 }
 const total=r2(itens.reduce((t,i)=>t+i.q*i.v,0));let icms=r2(total*al/100);if(treino==='icms')icms=r2(icms*1.1);
 let chave=gerarChave({e:{uf:f.uf,cnpj:f.doc},h:{data:pc.data,serie:'1',numero}});
 if(treino==='chave')chave=chave.slice(0,43)+String((+chave[43]+3)%10);
 pc.nota={numero,serie:'1',chave,data:pc.data,cnpj:cnpjE,itens,al,icms,total,treino};pc.status='nota';
 await Store.apply([['put','purchases',id,pc],aud('Recebeu nota do fornecedor (simulação)',id,f.nome)]);return pc;
}
function conferirCompra(pc,receb){
 const R=[],f=G('partners',pc.fornecedorId),cfg=CFG(),n=pc.nota;
 const add=(t,ok,nivel,m,p,c)=>R.push({g:'Conferência',t,ok,nivel,m,p,c});
 if(!n)return R;
 add('CNPJ do emitente igual ao do fornecedor do pedido',digits(n.cnpj)===digits(f.doc),'erro','A nota veio do CNPJ '+n.cnpj+' e o fornecedor do pedido é '+f.doc+'.','Pagar nota de quem não foi o fornecedor contratado é a base de fraudes.','Recuse a nota e peça a correção ao fornecedor.');
 add('CNPJ do emitente válido',cnpjOk(n.cnpj),'erro','Os dígitos verificadores do CNPJ '+n.cnpj+' não conferem.','Documento inválido indica nota falsa ou erro grave.','Recuse a nota.');
 const ch=digits(n.chave),dvOk=ch.length===44&&dvChave(ch.slice(0,43))===ch[43];
 add('Chave de acesso com dígito verificador correto',dvOk,'erro','A chave informada não passa no dígito verificador (módulo 11).','Chave inválida significa que a nota não existe na SEFAZ.','Consulte a chave no portal da NF-e e peça a nota correta.');
 if(ch.length===44){add('Chave contém o CNPJ e o número da nota',ch.slice(6,20)===digits(f.doc)&&+ch.slice(25,34)===+n.numero,'erro','O CNPJ ou o número dentro da chave não correspondem aos dados da nota.','Os campos da chave precisam bater com os da nota.','Peça a nota correta.')}
 const dup=list('purchases').find(p=>p.id!==pc.id&&p.fornecedorId===pc.fornecedorId&&p.nota&&p.nota.numero===n.numero&&['nota','entrada'].includes(p.status));
 add('Nota ainda não lançada (sem duplicidade)',!dup,'erro','A nota nº '+n.numero+' deste fornecedor já consta em '+(dup?dup.num:'')+'.','Lançar duas vezes a mesma nota duplica estoque, crédito de ICMS e dívida.','Não dê entrada. Confirme com o fornecedor.');
 pc.itens.forEach(i=>{
  const p=G('products',i.prodId),ni=n.itens.find(x=>x.prodId===i.prodId),nm=p?p.desc:i.prodId;
  if(!ni){add('Item "'+nm+'" consta na nota',false,'erro','O item do pedido não veio na nota.','Faltou faturar ou foi enviado em outra nota.','Peça nota complementar ou ajuste o pedido.');return}
  add('Quantidade da nota = pedido ("'+nm+'")',Math.abs(ni.q-i.q)<1e-9,'erro','Pedido de '+i.q+' un e nota de '+ni.q+' un.','Pagar por mais do que se pediu é perda direta de caixa.','Devolva ou peça nota corrigida.');
  add('Preço da nota = pedido ("'+nm+'")',Math.abs(ni.v-i.v)<0.005,'erro','Pedido a '+brl(i.v)+' e nota a '+brl(ni.v)+' por unidade.','Preço acima do negociado vira custo indevido.','Peça nota corrigida ao preço do pedido.');
  const rc=receb&&receb[i.prodId];
  add('Quantidade recebida = nota ("'+nm+'")',rc!==undefined&&rc!==''&&Math.abs(num(rc)-ni.q)<1e-9,'erro',(rc===undefined||rc==='')?'Informe a quantidade realmente recebida na doca.':'Chegaram '+num(rc)+' un e a nota cobra '+ni.q+' un.','Recebimento é a terceira via da conferência: pagar só o que chegou.','Registre a divergência com o fornecedor antes de dar entrada.');
 });
 n.itens.forEach(ni=>{if(!pc.itens.find(i=>i.prodId===ni.prodId)){const p=G('products',ni.prodId);add('Item fora do pedido',false,'erro','A nota traz "'+(p?p.desc:ni.prodId)+'", que não estava no pedido.','Item não pedido não deve ser pago.','Devolva o item ao fornecedor.')}});
 const soma=r2(n.itens.reduce((t,i)=>t+i.q*i.v,0));
 add('Total da nota = soma dos itens',Math.abs(soma-n.total)<0.005,'erro','Total informado '+brl(n.total)+'; soma dos itens '+brl(soma)+'.','O total precisa fechar.','Peça nota corrigida.');
 const esp=r2(n.total*n.al/100);
 add('ICMS destacado = total × alíquota ('+n.al+'%)',Math.abs(n.icms-esp)<0.005,'erro','ICMS destacado '+brl(n.icms)+'; esperado '+brl(esp)+'.','O crédito de ICMS só vale pelo imposto corretamente destacado.','Peça nota corrigida.');
 add('Data da nota não futura',n.data<=today,'erro','A data da nota é posterior a hoje.','Nota futura é inválida.','Recuse a nota.');
 return R;
}
async function darEntrada(id,receb,data){
 need('compraEntrada');const pc=clone(G('purchases',id));if(!pc||pc.status!=='nota')E('Registre a chegada da nota do fornecedor antes da entrada.');
 const R=conferirCompra(pc,receb),er=R.filter(x=>!x.ok&&x.nivel==='erro');
 if(er.length)E('Entrada bloqueada: '+er.length+' divergência(s) na conferência de 3 vias. Resolva com o fornecedor ou recuse a nota.');
 const cfg=CFG(),n=pc.nota,dt=data||pc.data;const credito=cfg.regime==='simples'?0:n.icms;
 let acum=0;const itens=n.itens.map((i,k)=>{const bruto=r2(i.q*i.v);let cred=n.total>0?r2(credito*bruto/n.total):0;if(k===n.itens.length-1)cred=r2(credito-acum);acum=r2(acum+cred);return{...i,bruto,cred,liq:r2(bruto-cred)}});
 const ops=[];
 itens.forEach(i=>{const p=clone(G('products',i.prodId));const q0=p.qty;p.qty=r2(q0+i.q);p.custo=r4((q0*p.custo+i.liq)/p.qty);ops.push(['put','products',p.id,p])});
 const linhas=[{c:'1.1.03',l:'D',v:r2(n.total-credito)},{c:'2.1.01',l:'C',v:n.total}];if(credito>0)linhas.push({c:'1.1.04',l:'D',v:credito});
 const en=entryOps({data:dt,hist:'Compra conforme NF '+n.numero+' de '+G('partners',pc.fornecedorId).nome,linhas,origem:{tipo:'compra',ref:id}});
 const t=titulo({tipo:'pagar',conta:'2.1.01',parceiroId:pc.fornecedorId,desc:'NF '+n.numero+' · '+G('partners',pc.fornecedorId).nome,valor:n.total,venc:addDays(dt,pc.cond),emissao:dt,origem:{tipo:'compra',ref:id}});
 pc.status='entrada';pc.entrada={data:dt,entryId:en.e.id,titleId:t.id,itens,credito};
 ops.unshift(['put','purchases',id,pc]);ops.push(...en.ops,['put','titles',t.id,t],aud('Deu entrada na compra',id,pc.num+' · '+brl(n.total)));
 await Store.apply(ops);Prog.mark('compra_entrada');if(n.treino)Prog.mark('compra_erro_pego');
 return pc;
}
async function recusarNota(id){
 need('compraEntrada');const pc=clone(G('purchases',id));if(!pc||pc.status!=='nota')E('Não há nota pendente neste pedido.');
 const tr=pc.nota.treino;pc.status='pedido';pc.recusada={numero:pc.nota.numero,ts:Date.now(),treino:tr};delete pc.nota;
 await Store.apply([['put','purchases',id,pc],aud('Recusou nota do fornecedor',id,tr?'divergência plantada: '+tr:'')]);if(tr)Prog.mark('compra_erro_pego');return tr;
}
async function estornarEntrada(id){
 need('compraEntrada');const pc=clone(G('purchases',id));if(!pc||pc.status!=='entrada')E('Entrada não encontrada.');
 const ym=ymOf(pc.entrada.data);if(G('apur',ym))E('A apuração de '+mesNome(ym)+' usa o crédito desta compra. Desfaça a apuração antes.');
 const t=clone(G('titles',pc.entrada.titleId));if(t&&t.status==='pago')E('O fornecedor já foi pago. Estorne o pagamento no financeiro antes.');
 const ops=[];
 for(const i of pc.entrada.itens){const p=clone(G('products',i.prodId));if(p.qty+1e-9<i.q)E('A mercadoria "'+p.desc+'" já foi (em parte) vendida: o saldo é '+p.qty+' e a entrada era de '+i.q+'.');const q1=r2(p.qty-i.q);p.custo=q1>0?r4((p.qty*p.custo-i.liq)/q1):p.custo;p.qty=q1;ops.push(['put','products',p.id,p])}
 const r=estornoOps(G('entries',pc.entrada.entryId),'estorno da compra '+pc.num);ops.push(...r.ops);
 if(t){t.status='cancelado';ops.push(['put','titles',t.id,t])}
 pc.status='pedido';pc.estornada=Date.now();delete pc.entrada;delete pc.nota;ops.push(['put','purchases',id,pc],aud('Estornou entrada de compra',id,pc.num));
 await Store.apply(ops);
}

/* ---------- financeiro: baixa de títulos ---------- */
async function pagarTitulo(id,o){
 need('baixa');const t=clone(G('titles',id));if(!t||t.status!=='aberto')E('Este título não está em aberto.');
 const cfg=CFG(),b=G('bank',o.banco);if(!b)E('Escolha a conta bancária.');
 const data=o.data;if(!/^\d{4}-\d{2}-\d{2}$/.test(data||''))E('Informe a data da baixa.');if(data>today)E('A data da baixa não pode ser futura: registre o que já aconteceu no banco.');
 if(data<t.emissao)E('A baixa não pode ser anterior à emissão do título ('+fmtData(t.emissao)+').');
 const juros=Math.max(0,r2(num(o.juros))),desc=Math.max(0,r2(num(o.desc)));if(desc>=t.valor)E('O desconto precisa ser menor que o valor do título.');
 if(t.tipo==='pagar'&&Me.role==='analista'&&t.valor>cfg.alcadaPag)E('Pagamento de '+brl(t.valor)+' acima da alçada do analista ('+brl(cfg.alcadaPag)+'). Só o diretor autoriza.');
 const hist=(t.tipo==='receber'?'Recebimento: ':'Pagamento: ')+t.desc;let linhas;
 if(t.tipo==='receber'){linhas=[{c:'1.1.01',l:'D',v:r2(t.valor+juros-desc),b:b.id},{c:'5.2.08',l:'D',v:desc},{c:t.conta,l:'C',v:t.valor},{c:'4.3.01',l:'C',v:juros}]}
 else{linhas=[{c:t.conta,l:'D',v:t.valor},{c:'5.2.04',l:'D',v:juros},{c:'1.1.01',l:'C',v:r2(t.valor+juros-desc),b:b.id},{c:'4.3.02',l:'C',v:desc}]}
 const en=entryOps({data,hist,linhas,origem:{tipo:'baixa',ref:id}});
 t.status='pago';t.pagoEm=data;t.entryId=en.e.id;t.banco=b.id;t.juros=juros;t.descAplicado=desc;
 await Store.apply([['put','titles',id,t],...en.ops,aud(t.tipo==='receber'?'Recebeu título':'Pagou título',id,t.desc+' · '+brl(t.valor))]);Prog.mark('baixa');return t;
}
async function estornarBaixa(id){
 need('baixa');const t=clone(G('titles',id));if(!t||t.status!=='pago')E('Este título não está pago.');
 const en=G('entries',t.entryId);const r=estornoOps(en,'estorno da baixa');
 t.status='aberto';delete t.pagoEm;delete t.entryId;delete t.banco;delete t.juros;delete t.descAplicado;
 await Store.apply([['put','titles',id,t],...r.ops,aud('Estornou baixa',id,t.desc)]);
}

/* ---------- bancos e conciliação ---------- */
const bancoSaldo=(b,ate)=>r2(list('bankmoves').filter(m=>m.banco===b&&(!ate||m.data<=ate)).reduce((t,m)=>t+m.valor,0));
const extId=(b,ym)=>b+'_'+ym;
async function gerarExtrato(b,ym){
 need('conciliar');if(G('extract',extId(b,ym)))E('O extrato de '+mesNome(ym)+' já foi importado.');
 const from=ym+'-01',to=endOfMonth(ym);
 const mv=list('bankmoves').filter(m=>m.banco===b&&m.data>=from&&m.data<=to).sort((x,y)=>x.data<y.data?-1:1);
 if(!mv.length)E('Não há movimentos bancários em '+mesNome(ym)+'.');
 const jan=addDays(to,-5);const pend=[...mv].reverse().find(m=>m.data>=jan);
 const linhas=[];mv.forEach(m=>{if(pend&&m.id===pend.id)return;linhas.push({id:nid('x'),data:m.data,hist:m.hist.toUpperCase().slice(0,40),valor:m.valor,kind:'normal',match:null})});
 linhas.push({id:nid('x'),data:diaUtil(to,-1),hist:'TARIFA PACOTE DE SERVICOS',valor:-29.9,kind:'tarifa',match:null});
 const sf=bancoSaldo(b,to);if(sf>10000)linhas.push({id:nid('x'),data:diaUtil(to,-1),hist:'RENDIMENTO APLICACAO AUTOMATICA',valor:r2(sf*0.0004),kind:'rend',match:null});
 const ini=bancoSaldo(b,addDays(from,-1));
 const doc={id:extId(b,ym),banco:b,ym,linhas,saldoInicial:ini,saldoFinal:r2(ini+linhas.reduce((t,l)=>t+l.valor,0))};
 await Store.apply([['put','extract',doc.id,doc],aud('Importou extrato (simulado)',doc.id,mesNome(ym))]);return doc;
}
async function casarLinha(b,ym,lineId,moveId){
 need('conciliar');const ex=clone(G('extract',extId(b,ym)));const ln=ex.linhas.find(l=>l.id===lineId);const mv=clone(G('bankmoves',moveId));
 if(!ln||!mv)E('Linha ou movimento não encontrado.');if(Math.abs(ln.valor-mv.valor)>0.004)E('Os valores não batem: extrato '+brl(ln.valor)+' e razão '+brl(mv.valor)+'. Só se concilia o que tem o mesmo valor; a diferença exige um lançamento.');
 if(mv.conc)E('Este movimento do razão já foi casado com outra linha.');
 ln.match=moveId;mv.conc=true;await Store.apply([['put','extract',ex.id,ex],['put','bankmoves',moveId,mv]]);
}
async function autoCasar(b,ym){
 need('conciliar');const ex=clone(G('extract',extId(b,ym)));const ops=[];let n=0;
 const used=new Set(ex.linhas.map(l=>l.match).filter(Boolean));
 ex.linhas.filter(l=>!l.match&&l.kind==='normal').forEach(l=>{const m=list('bankmoves').find(x=>x.banco===b&&!x.conc&&!used.has(x.id)&&Math.abs(x.valor-l.valor)<0.004&&Math.abs(daysBetween(x.data,l.data))<=3);if(m){l.match=m.id;used.add(m.id);const mm=clone(m);mm.conc=true;ops.push(['put','bankmoves',m.id,mm]);n++}});
 if(ops.length)await Store.apply([['put','extract',ex.id,ex],...ops]);return n;
}
async function lancarLinhaExtrato(b,ym,lineId){
 need('conciliar');const ex=clone(G('extract',extId(b,ym)));const ln=ex.linhas.find(l=>l.id===lineId);if(!ln||ln.match)E('Linha já conciliada.');
 let linhas,hist;
 if(ln.kind==='tarifa'){hist='Tarifa bancária conforme extrato';linhas=[{c:'5.2.06',l:'D',v:Math.abs(ln.valor)},{c:'1.1.01',l:'C',v:Math.abs(ln.valor),b}]}
 else if(ln.kind==='rend'){hist='Rendimento de aplicação conforme extrato';linhas=[{c:'1.1.01',l:'D',v:ln.valor,b},{c:'4.3.01',l:'C',v:ln.valor}]}
 else E('Esta linha tem correspondente no razão: use "Casar".');
 const en=entryOps({data:ln.data,hist,linhas,origem:{tipo:'concil',ref:ex.id}});
 const idx=en.e.linhas.findIndex(l=>l.c==='1.1.01'),mvId=en.e.id+'_'+idx;ln.match=mvId;
 const ops=[['put','extract',ex.id,ex],...en.ops];const bm=ops.find(o=>o[1]==='bankmoves'&&o[2]===mvId);if(bm)bm[3].conc=true;
 await Store.apply(ops);
}
function resumoConc(b,ym){
 const ex=G('extract',extId(b,ym));if(!ex)return null;const to=endOfMonth(ym),from=ym+'-01';
 const abertas=ex.linhas.filter(l=>!l.match);
 const pend=list('bankmoves').filter(m=>m.banco===b&&m.data>=from&&m.data<=to&&!m.conc);
 const emTransito=r2(pend.filter(m=>m.valor>0).reduce((t,m)=>t+m.valor,0)),pendentes=r2(pend.filter(m=>m.valor<0).reduce((t,m)=>t+m.valor,0));
 const razao=bancoSaldo(b,to),ajust=r2(ex.saldoFinal+emTransito+pendentes);
 return{ex,abertas,pend,emTransito,pendentes,razao,ajust,ok:abertas.length===0&&Math.abs(ajust-razao)<0.005};
}
async function concluirConc(b,ym){
 need('concluirConc');const r=resumoConc(b,ym);if(!r)E('Importe o extrato primeiro.');
 if(r.abertas.length)E('Ainda há '+r.abertas.length+' linha(s) do extrato sem conciliação.');
 if(Math.abs(r.ajust-r.razao)>=0.005)E('Saldo do extrato ajustado ('+brl(r.ajust)+') diferente do saldo do razão ('+brl(r.razao)+'). Há diferença sem explicação.');
 await Store.apply([['put','concils',extId(b,ym),{id:extId(b,ym),banco:b,ym,status:'ok',saldoExtrato:r.ex.saldoFinal,saldoRazao:r.razao,por:Me.nome,ts:Date.now()}],aud('Concluiu conciliação bancária',extId(b,ym),mesNome(ym))]);Prog.mark('conciliacao');
}
async function reabrirConc(b,ym){need('concluirConc');await Store.apply([['del','concils',extId(b,ym)],aud('Reabriu conciliação',extId(b,ym),mesNome(ym))])}

/* ---------- ativo imobilizado ---------- */
async function adquirirAtivo(o){
 need('ativo');const v=r2(num(o.valor)),vida=Math.round(num(o.vida));
 if(String(o.desc||'').trim().length<3)E('Descreva o bem.');if(!(v>0))E('Informe o valor do bem.');if(!(vida>=12&&vida<=600))E('Vida útil em meses (12 a 600). Referência fiscal: 10 anos (120 meses) para móveis e 5 anos (60) para computadores.');
 const data=o.data||today;const ops=[];const id=nid('f');
 let linhas=[{c:'1.2.01',l:'D',v}];
 if(o.forma==='vista'){if(!G('bank',o.banco))E('Escolha a conta bancária.');linhas.push({c:'1.1.01',l:'C',v,b:o.banco})}
 else{const f=G('partners',o.fornecedorId);if(!f)E('Escolha o fornecedor.');linhas.push({c:'2.1.01',l:'C',v});const t=titulo({tipo:'pagar',conta:'2.1.01',parceiroId:f.id,desc:'Aquisição de '+o.desc+' · '+f.nome,valor:v,venc:addDays(data,+o.cond||30),emissao:data,origem:{tipo:'ativo',ref:id}});ops.push(['put','titles',t.id,t])}
 const en=entryOps({data,hist:'Aquisição de ativo imobilizado: '+o.desc,linhas,origem:{tipo:'ativo',ref:id}});
 ops.push(['put','assets',id,{id,desc:String(o.desc).trim(),valor:v,vida,inicio:data,deprAcum:0,entryId:en.e.id}],...en.ops,aud('Adquiriu ativo',id,o.desc+' · '+brl(v)));
 await Store.apply(ops);
}
