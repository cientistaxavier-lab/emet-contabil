/* ===== Emet · interface 2: vendas, financeiro, contabilidade ===== */
const NFLAB={};
function vendaItemRow(i){i=i||{};return `<div class="irow"><div class="f"><label>Produto</label><select name="prod[]"><option value="">Escolha</option>${list('products').map(p=>`<option value="${p.id}"${p.id===i.prodId?' selected':''}>${esc(p.desc)} (saldo ${p.qty})</option>`).join('')}</select></div><div class="f"><label>Quantidade</label><input name="q[]" class="mono" inputmode="decimal" value=""></div><div class="f"><label>Preço (vazio = tabela)</label><input name="v[]" class="mono" inputmode="decimal" value=""></div><button type="button" class="btn sm ghost" data-a="row-del">Remover</button></div>`}

/* ---------- editor de nota (usado em Vendas e no Laboratório) ---------- */
const ctxObj=c=>c==='lab'?UI.lab.nf:UI.nf;
function bi(c,path,label,o){o=o||{};const v=getp(ctxObj(c),path);return `<div class="f ${o.cls||''}"><label>${label}</label><input class="${o.m?'mono':''}" data-bind="${path}" data-ctx="${c}" value="${esc(v==null?'':v)}"${o.dis?' disabled':''}></div>`}
function bs(c,path,label,opts,o){o=o||{};const v=getp(ctxObj(c),path);return `<div class="f ${o.cls||''}"><label>${label}</label><select data-bind="${path}" data-ctx="${c}"${o.dis?' disabled':''}>${opts.map(x=>{const a=Array.isArray(x)?x[0]:x,t=Array.isArray(x)?x[1]:x;return `<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(t)}</option>`}).join('')}</select></div>`}
function nfEditor(c,dis){
 const n=ctxObj(c),isS=n.tipo==='nfse';
 if(isS)return `<div class="stack"><h3>Identificação</h3><div class="grid">${bi(c,'h.numero','Número',{m:1,dis})}${bi(c,'h.data','Data (AAAA-MM-DD)',{m:1,dis})}</div>
 <h3>Prestador</h3><div class="grid">${bi(c,'e.nome','Nome',{cls:'span2',dis})}${bi(c,'e.cnpj','CNPJ',{m:1,dis})}${bi(c,'e.mun','Município',{dis})}${bi(c,'e.im','Inscrição municipal',{m:1,dis})}${bs(c,'e.regime','Regime',[['simples','Simples Nacional'],['presumido','Lucro Presumido']],{dis})}</div>
 <h3>Tomador</h3><div class="grid">${bi(c,'d.nome','Nome',{cls:'span2',dis})}${bs(c,'d.tipo','Documento',[['cnpj','CNPJ'],['cpf','CPF']],{dis})}${bi(c,'d.doc','Número',{m:1,dis})}${bi(c,'d.mun','Município',{dis})}</div>
 <h3>Serviço</h3><div class="grid">${bi(c,'s.desc','Discriminação do serviço',{cls:'span2',dis})}${bi(c,'s.item','Item da lista LC 116 (ex.: 17.19)',{m:1,dis})}${bi(c,'s.valor','Valor (R$)',{m:1,dis})}${bi(c,'s.ded','Deduções (R$)',{m:1,dis})}${bi(c,'s.aliq','Alíquota ISS (%)',{m:1,dis})}${bi(c,'s.iss','ISS (R$)',{m:1,dis})}${bs(c,'s.ret','ISS retido pelo tomador?',[['0','Não'],['1','Sim']],{dis})}</div></div>`;
 return `<div class="stack"><h3>Identificação</h3><div class="grid">${bi(c,'h.natureza','Natureza da operação',{cls:'span2',dis})}${bi(c,'h.numero','Número',{m:1,dis})}${bi(c,'h.serie','Série',{m:1,dis})}${bi(c,'h.data','Data (AAAA-MM-DD)',{m:1,dis})}</div>
 <h3>Emitente</h3><div class="grid">${bi(c,'e.nome','Nome',{cls:'span2',dis})}${bi(c,'e.cnpj','CNPJ',{m:1,dis})}${bs(c,'e.uf','UF',UFOPT,{dis})}${bi(c,'e.ie','Inscrição estadual',{m:1,dis})}${bs(c,'e.regime','Regime',[['simples','Simples Nacional'],['presumido','Lucro Presumido']],{dis})}</div>
 <h3>Destinatário</h3><div class="grid">${bi(c,'d.nome','Nome',{cls:'span2',dis})}${bs(c,'d.tipo','Documento',[['cnpj','CNPJ'],['cpf','CPF']],{dis})}${bi(c,'d.doc','Número',{m:1,dis})}${bs(c,'d.uf','UF',UFOPT,{dis})}${bs(c,'d.ind','Indicador de IE',[['1','1 · Contribuinte'],['2','2 · Isento'],['9','9 · Não contribuinte']],{dis})}${bi(c,'d.ie','Inscrição estadual',{m:1,dis})}</div>
 <h3>Itens</h3>${n.itens.map((it,i)=>`<div class="itcard"><div class="row between"><b>Item ${i+1}</b>${dis?'':`<button type="button" class="btn sm ghost" data-a="it-del" data-c="${c}" data-i="${i}">Remover item</button>`}</div><div class="grid g4">${bi(c,'itens.'+i+'.d','Descrição',{cls:'span2',dis})}${bi(c,'itens.'+i+'.ncm','NCM',{m:1,dis})}${bi(c,'itens.'+i+'.cfop','CFOP',{m:1,dis})}${bi(c,'itens.'+i+'.cst','CST/CSOSN',{m:1,dis})}${bi(c,'itens.'+i+'.q','Qtd',{m:1,dis})}${bi(c,'itens.'+i+'.v','Valor unit.',{m:1,dis})}${bi(c,'itens.'+i+'.dsc','Desconto',{m:1,dis})}${bi(c,'itens.'+i+'.bc','Base ICMS',{m:1,dis})}${bi(c,'itens.'+i+'.al','Alíq. ICMS %',{m:1,dis})}${bi(c,'itens.'+i+'.ic','ICMS (R$)',{m:1,dis})}${bi(c,'itens.'+i+'.mva','MVA % (ST)',{m:1,dis})}${bi(c,'itens.'+i+'.ai','Alíq. interna ST %',{m:1,dis})}${bi(c,'itens.'+i+'.bst','Base ST',{m:1,dis})}${bi(c,'itens.'+i+'.ist','ICMS-ST (R$)',{m:1,dis})}</div></div>`).join('')}${dis?'':`<button type="button" class="btn sm" data-a="it-add" data-c="${c}">Adicionar item</button>`}
 <h3>Totais</h3><div class="grid">${bi(c,'t.frete','Frete (R$)',{m:1,dis})}${bi(c,'t.total','Valor total da nota (R$)',{m:1,dis})}</div></div>`;
}
function blankItem(){return{d:'',ncm:'',cfop:'',cst:'00',q:'1',v:'0',dsc:'0',bc:'0',al:'0',ic:'0',mva:'0',ai:'0',bst:'0',ist:'0'}}
/* correção automática: só corrige o que é aritmética ou regra mecânica. O que depende de fato (CNPJ, IE) fica para você. */
function corrigirNF(n0){
 const n=clone(n0),ch=[],set=(obj,k,v,rot,porque)=>{if(String(obj[k]??'')!==String(v)){ch.push({rot,de:String(obj[k]??'')||'(vazio)',para:String(v),porque});obj[k]=v}};
 if(n.tipo==='nfse'){
  const s=n.s;let it=String(s.item||'').trim();if(/^\d{3,4}$/.test(it)){const d=it.padStart(4,'0');set(s,'item',d.slice(0,2)+'.'+d.slice(2),'Item da lista de serviços','A lista da LC 116 usa o formato NN.NN.')}
  let al=num(s.aliq);if(al<2||al>5){set(s,'aliq','5','Alíquota do ISS','A LC 116 fixa o ISS entre 2% e 5%. Ajustei para o teto de 5%: confirme a alíquota do seu município.');al=5}
  set(s,'iss',fmt2(r2((num(s.valor)-num(s.ded))*al/100)),'ISS (R$)','ISS = (valor − deduções) × alíquota.');
  if(!String(n.e.mun||'').trim()&&String(n.d.mun||'').trim())set(n.e,'mun',n.d.mun,'Município do prestador','Preenchi com o município do tomador. Confirme.');
  if(String(s.desc||'').trim().length<15)ch.push({rot:'Discriminação do serviço',de:s.desc||'(vazio)',para:'(precisa de você)',porque:'Descreva o serviço com pelo menos 15 caracteres. O sistema não inventa a descrição.',manual:1});
  return{n,ch};
 }
 const interna=n.e.uf&&n.e.uf===n.d.uf;let soma=0,st=0;
 n.itens.forEach((it,i)=>{const r=x=>'Item '+(i+1)+' · '+x;
  const nc=digits(it.ncm);if(nc!==String(it.ncm))set(it,'ncm',nc,r('NCM'),'O NCM tem só dígitos.');
  if(digits(it.ncm).length!==8)ch.push({rot:r('NCM'),de:it.ncm||'(vazio)',para:'(precisa de você)',porque:'O NCM tem 8 dígitos e depende do produto. Consulte a tabela TIPI.',manual:1});
  const pf=interna?'5':'6';const cf=String(it.cfop||'');if(/^[1-7]\d{3}$/.test(cf)&&cf[0]!==pf)set(it,'cfop',pf+cf.slice(1),r('CFOP'),interna?'Operação dentro do estado começa com 5.':'Operação para outro estado começa com 6.');
  const bruto=r2(num(it.q)*num(it.v)-num(it.dsc));soma+=bruto;
  if(n.e.regime==='presumido'&&(it.cst==='00'||it.cst==='10')){
   const al=interna?18:aliqInter(n.e.uf,n.d.uf);set(it,'al',String(al),r('Alíquota de ICMS'),interna?'Operação interna: 18%.':'Operação interestadual: '+al+'% para '+n.e.uf+' → '+n.d.uf+'.');
   set(it,'bc',fmt2(bruto),r('Base do ICMS'),'Base = quantidade × valor − desconto.');set(it,'ic',fmt2(r2(bruto*al/100)),r('ICMS (R$)'),'ICMS = base × alíquota.');
   if(it.cst==='10'){const bst=r2(bruto*(1+num(it.mva)/100)),ist=r2(Math.max(0,bst*num(it.ai)/100-bruto*al/100));set(it,'bst',fmt2(bst),r('Base do ICMS-ST'),'Base ST = valor × (1 + MVA).');set(it,'ist',fmt2(ist),r('ICMS-ST (R$)'),'ST = base ST × alíquota interna − ICMS próprio.');st+=ist}
  }
 });
 set(n.t,'total',fmt2(r2(soma+st+num(n.t.frete))),'Valor total da nota','Total = soma dos itens + ST + frete.');
 const hdr=document.createElement('div');
 return{n,ch};
}
function corrigidoHtml(r,R2){
 const man=r.ch.filter(x=>x.manual),auto=r.ch.filter(x=>!x.manual);
 return `<div class="stack"><h3>Correção automática</h3>${auto.length?`<ul class="chg">${auto.map(x=>`<li><b>${esc(x.rot)}</b>: <s>${esc(x.de)}</s> → <b>${esc(x.para)}</b><br><span class="muted small">${esc(x.porque)}</span></li>`).join('')}</ul>`:'<p class="muted">Nada pôde ser corrigido de forma mecânica.</p>'}${man.length?`<p class="note"><b>Ficou para você:</b> ${man.map(x=>esc(x.rot)+' ('+esc(x.porque)+')').join(' ')}</p>`:''}<p class="muted small">Depois da correção a nota foi validada de novo. O que continuar vermelho depende de um fato que só você conhece, como CNPJ ou inscrição estadual.</p></div>`;
}
const validarGeral=n=>n.tipo==='nfse'?validarServico(n):validarVenda(n);

/* ---------- vendas ---------- */
VIEWS.vendas=function(){
 const cfg=CFG();if(!cfg)return head('Vendas e notas')+noCo();
 if(UI.nfId&&G('nfs',UI.nfId)&&UI.nf)return nfView();
 const items=[['notas','Notas emitidas'],['fila','Fila de aprovação'],['clientes','Contas a receber']];const t=curTab('vn','notas',items);let b='';
 const nfs=list('nfs').sort((a,b)=>(b.ts||0)-(a.ts||0));const tot=n=>n.tipo==='nfse'?num(n.s.valor):num(n.t.total);
 if(t==='notas'){const ym=UI.ym;const rows=nfs.filter(n=>ymOf(n.h.data)===ym||['rascunho','aguardando','rejeitada'].includes(n.status));
  b=`<div class="card stack"><p class="muted">Notas de ${mesNome(ym)} e todas as que ainda estão pendentes.</p>${table([{h:'Nota',f:n=>`<b>${n.tipo==='nfse'?'NFS-e':'NF-e'} ${esc(n.h.numero)}</b><br><span class="muted small">${fmtData(n.h.data)}</span>`},{h:'Cliente',f:n=>esc(n.d.nome)+(n.devolvida?`<br><span class="neg small">Devolvida: ${esc(n.devolvida)}</span>`:'')},{h:'Total',n:1,f:n=>money(tot(n))},{h:'Situação',f:n=>stPill(n.status)+(n.status==='autorizada'&&n.protocolo?`<br><span class="muted small mono">${esc(n.protocolo)}</span>`:'')},{h:'',f:n=>`<div class="row">${btn('nf-open',['rascunho','rejeitada'].includes(n.status)?'Editar':'Ver',{k:'sm',d:{id:n.id}})}${n.status==='autorizada'?btn('nf-cancel','Cancelar',{k:'sm',perm:'nfCancelar',d:{id:n.id}}):''}${['rascunho','rejeitada'].includes(n.status)?btn('nf-del','Excluir',{k:'sm ghost',perm:'nfRascunho',d:{id:n.id}}):''}</div>`}],rows,{empty:'Nenhuma nota neste mês.'})}</div>`}
 if(t==='fila'){const rows=nfs.filter(n=>n.status==='aguardando');
  b=`<div class="card stack"><p class="muted">Notas preparadas por estagiários ou acima da alçada do analista (${money(cfg.alcadaNF)}). Quem aprova transmite.</p>${table([{h:'Nota',f:n=>`<b>${n.tipo==='nfse'?'NFS-e':'NF-e'} ${esc(n.h.numero)}</b><br><span class="muted small">${esc(n.d.nome)}</span>`},{h:'Total',n:1,f:n=>money(tot(n))},{h:'Motivo',f:n=>pill(n.motivoFila||'revisão','warn')+`<br><span class="muted small">por ${esc((n.enviadoPor||{}).nome||'')}</span>`},{h:'',f:n=>`<div class="row">${btn('nf-open','Abrir',{k:'sm',d:{id:n.id}})}${btn('nf-ap','Aprovar e transmitir',{k:'sm primary',perm:'nfTransmitir',d:{id:n.id}})}${btn('nf-dev','Devolver',{k:'sm',perm:'nfTransmitir',d:{id:n.id}})}</div>`}],rows,{empty:'Fila vazia.'})}</div>`}
 if(t==='clientes'){b=titulosCard('receber')}
 return head('Vendas e notas','Emissão com conferência completa antes do envio.',`${btn('nf-new','Nova NF-e',{k:'primary',perm:'nfRascunho',d:{t:'nfe'}})}${btn('nf-new','Nova NFS-e',{k:'',perm:'nfRascunho',d:{t:'nfse'}})}`)+tabs('vn',items,t)+b;
};
function nfView(){
 const n=UI.nf,isS=n.tipo==='nfse',ed=['rascunho','rejeitada'].includes(n.status);
 const tot=isS?num(n.s.valor):num(n.t.total);
 return head((isS?'NFS-e ':'NF-e ')+n.h.numero,stPill(n.status)+' '+esc(n.d.nome)+' · '+money(tot),btn('nf-back','Voltar'))+
 `<div class="cols nfc"><div class="card">${n.devolvida?`<p class="res err"><b>Devolvida pelo revisor:</b> ${esc(n.devolvida)}</p>`:''}${nfEditor('nf',!ed)}${ed?`<div class="row sticky">${btn('nf-save','Salvar rascunho',{perm:'nfRascunho'})}${btn('nf-check','Conferir 100%',{k:'primary'})}${btn('nf-fix','Corrigir automaticamente',{perm:'nfRascunho'})}${btn('nf-send',Me.role==='estagiario'||Me.role==='contador'?'Enviar para revisão':'Transmitir (simulação)',{perm:'nfRascunho'})}</div>`:`<p class="note">Nota ${n.status}. Nota autorizada não se edita: se estiver errada, cancele e emita outra.</p>`}</div>
 <div class="card stack"><h2>Conferência</h2>${UI.nfRep?repHtml(UI.nfRep.R,UI.nfRep.msg?`<p class="res ${UI.nfRep.ok?'ok':'err'}"><b>${esc(UI.nfRep.msg)}</b></p>`:''):'<p class="muted">Clique em "Conferir 100%" para rodar todas as verificações. Tudo que o sistema reprova aqui, a SEFAZ também reprova: ele explica o erro, o motivo e a correção.</p>'}${UI.nfFix?corrigidoHtml(UI.nfFix):''}${n.status==='autorizada'?`<div class="kv"><span>Chave de acesso</span><b class="mono small brk">${grupos4(esc(n.chave||''))}</b></div><div class="kv"><span>Protocolo</span><b class="mono">${esc(n.protocolo||'')}</b></div>`:''}</div></div>`;
}
function nfOpen(id){UI.nfId=id;UI.nf=clone(G('nfs',id));UI.nfRep=null;UI.nfFix=null;UI._force=true;render();UI._force=false;window.scrollTo(0,0)}
A['nf-open']=el=>nfOpen(el.dataset.id);
A['nf-back']=()=>{UI.nfId=null;UI.nf=null;UI.nfRep=null;UI.nfFix=null;render()};
A['nf-new']=el=>{const tipo=el.dataset.t;const cs=list('partners').filter(p=>p.papel!=='fornecedor');
 const cl=sel(tipo==='nfse'?'Tomador':'Cliente','clienteId',[['','Escolha']].concat(cs.map(c=>[c.id,c.nome+' ('+c.uf+')'])),'');
 const body=tipo==='nfse'?`<div class="grid">${cl}${fld('Data','data',today,{type:'date'})}${fld('Valor (R$)','valor','',{m:1,im:'decimal'})}${fld('Alíquota ISS (%)','aliq','5',{m:1})}${fld('Item da lista LC 116','item','17.19',{m:1})}${sel('Prazo','cond',[['0','À vista'],['30','30 dias']],'30')}${fld('Discriminação do serviço','desc','',{cls:'span2'})}</div>`:`<div class="grid">${cl}${fld('Data','data',today,{type:'date'})}${sel('Prazo','cond',[['0','À vista'],['30','30 dias'],['60','60 dias']],'30')}${fld('Frete (R$)','frete','0',{m:1})}</div><div id="rows" class="stack">${vendaItemRow()}</div><button type="button" class="btn sm" data-a="row-add" data-k="venda">Adicionar item</button>${note('O sistema monta CFOP, CST, base e ICMS conforme o regime da empresa e o estado do cliente. Depois você pode editar tudo para estudar os erros.')}`;
 openModal(tipo==='nfse'?'Nova NFS-e':'Nova NF-e',body,async v=>{const nf=tipo==='nfse'?montarServico(v):montarVenda({...v,itens:(v.prod||[]).map((p,i)=>({prodId:p,q:v.q[i],preco:v.v[i]})).filter(i=>i.prodId||i.q)});await criarNF(nf);UI.nfId=nf.id;UI.nf=clone(nf);UI.nfRep=null;UI.nfFix=null},{ok:'Criar rascunho',wide:1,msg:'Rascunho criado. Revise e confira.'})};
A['nf-save']=()=>act(async()=>{await salvarNF(UI.nf);UI.nf=clone(G('nfs',UI.nf.id));return{msg:'Rascunho salvo.'}});
A['nf-check']=()=>{UI.nfRep={R:validarGeral(UI.nf)};UI.nfFix=null;const R=UI.nfRep.R;Prog.mark('nf_conferida');render()};
A['nf-fix']=()=>{const r=corrigirNF(UI.nf);UI.nf=r.n;UI.nfFix=r;UI.nfRep={R:validarGeral(r.n)};Prog.mark('nf_autocorrecao');UI._force=true;render();UI._force=false};
A['nf-send']=()=>act(async()=>{const id=UI.nf.id;await salvarNF(UI.nf);const r=await transmitirNF(id);UI.nf=clone(G('nfs',id));UI.nfRep={R:r.R,ok:r.ok,msg:r.msg};UI.nfFix=null;if(r.ok&&!r.fila){UI.nfId=null;UI.nf=null;UI.nfRep=null}if(!r.ok)throw new Err(r.msg);toast(r.msg,'ok');return{msg:r.msg}},false).then(()=>{});
A['nf-del']=el=>confirmar('Excluir rascunho','A nota ainda não foi emitida, então some sem deixar rastro fiscal. A exclusão fica na auditoria.',()=>excluirRascunho(el.dataset.id),'Excluir');
A['nf-ap']=el=>act(async()=>{const r=await transmitirNF(el.dataset.id);if(!r.ok)throw new Err(r.msg);return{msg:r.msg}});
A['nf-dev']=el=>openModal('Devolver ao autor',fld('O que o autor deve corrigir?','motivo','',{cls:'span2'}),v=>recusarNF(el.dataset.id,v.motivo),{ok:'Devolver',msg:'Nota devolvida.'});
A['nf-cancel']=el=>openModal('Cancelar nota autorizada',`<p class="muted">Cancela a receita, o imposto, o título e devolve o estoque. A SEFAZ exige justificativa de no mínimo 15 caracteres.</p>`+fld('Justificativa','motivo','',{cls:'span2'}),v=>cancelarNF(el.dataset.id,v.motivo),{ok:'Cancelar nota',msg:'Nota cancelada.'});
A['it-add']=el=>{const o=ctxObj(el.dataset.c);o.itens.push(blankItem());UI._force=true;render();UI._force=false};
A['it-del']=el=>{const o=ctxObj(el.dataset.c);if(o.itens.length>1)o.itens.splice(+el.dataset.i,1);UI._force=true;render();UI._force=false};

/* ---------- financeiro ---------- */
function titulosCard(tipo){
 const rows=list('titles').filter(t=>t.tipo===tipo&&t.status!=='cancelado').sort((a,b)=>a.status==='aberto'&&b.status!=='aberto'?-1:a.status!=='aberto'&&b.status==='aberto'?1:a.venc<b.venc?-1:1);
 const abertos=rows.filter(t=>t.status==='aberto'),sa=r2(abertos.reduce((s,t)=>s+t.valor,0)),sv=r2(abertos.filter(t=>t.venc<today).reduce((s,t)=>s+t.valor,0));
 return `<div class="card stack"><div class="kpis sm">${kpi(money(sa),'Em aberto')}${kpi(money(sv),'Vencido',sv?'bad':'')}</div>${table([{h:'Título',f:t=>`<b>${esc(t.desc)}</b>${t.parceiroId&&G('partners',t.parceiroId)?`<br><span class="muted small">${esc(G('partners',t.parceiroId).nome)}</span>`:''}`},{h:'Vencimento',f:t=>fmtData(t.venc)+(t.status==='aberto'&&t.venc<today?`<br><span class="neg small">${daysBetween(t.venc,today)} dia(s) de atraso</span>`:'')},{h:'Valor',n:1,f:t=>money(t.valor)},{h:'Situação',f:t=>t.status==='pago'?pill('pago em '+fmtData(t.pagoEm),'ok'):t.venc<today?pill('vencido','err'):pill('aberto')},{h:'',f:t=>t.status==='aberto'?btn('baixa',tipo==='receber'?'Receber':'Pagar',{k:'sm primary',perm:'baixa',d:{id:t.id}}):btn('baixa-est','Estornar',{k:'sm ghost',perm:'baixa',d:{id:t.id}})}],rows,{empty:'Nenhum título.'})}${note(tipo==='pagar'?'Pagamento acima da alçada do analista ('+money(CFG().alcadaPag)+') só o diretor autoriza.':'Receber só depois de ver o crédito no extrato. A baixa lança no razão e no banco ao mesmo tempo.')}</div>`;
}
VIEWS.financeiro=function(){
 const cfg=CFG();if(!cfg)return head('Financeiro')+noCo();
 const items=[['receber','A receber'],['pagar','A pagar'],['banco','Bancos e conciliação'],['fluxo','Fluxo de caixa']];const t=curTab('fi','receber',items);let b='';
 if(t==='receber'||t==='pagar')b=titulosCard(t);
 if(t==='fluxo')b=`<div class="card stack"><h2>Projeção de 8 semanas</h2>${fluxoHtml()}</div>`;
 if(t==='banco')b=bancoView();
 return head('Financeiro','Contas a receber e a pagar, bancos e conciliação.')+tabs('fi',items,t)+b;
};
function bancoView(){
 const bs=list('bank'),bk=UI.conc.banco&&G('bank',UI.conc.banco)?UI.conc.banco:(bs[0]||{}).id,ym=UI.ym;if(!bk)return '<div class="card"><p class="empty">Sem conta bancária.</p></div>';
 const r=resumoConc(bk,ym),done=G('concils',extId(bk,ym));
 let body='';
 const head1=`<div class="row"><label class="sr" for="bksel">Conta</label><select id="bksel" data-a="bank-sel">${bs.map(x=>`<option value="${x.id}"${x.id===bk?' selected':''}>${esc(x.nome)}</option>`).join('')}</select><span class="muted">Competência no topo: <b>${mesNome(ym)}</b></span></div>`;
 const kp=`<div class="kpis sm">${kpi(money(bancoSaldo(bk)),'Saldo no sistema (hoje)')}${kpi(money(bal('1.1.01')),'Razão 1.1.01 (todas as contas)')}</div>`;
 if(!r)body=`<p class="muted">O extrato de ${mesNome(ym)} ainda não foi importado. Importe um arquivo OFX do banco (ou use o exemplo) ou gere um extrato simulado com tarifa, rendimento e um lançamento que ainda não compensou.</p><div class="row">${btn('ofx-imp','Importar OFX',{k:'primary',perm:'conciliar',d:{b:bk}})}${btn('ex-new','Gerar extrato simulado',{perm:'conciliar',d:{b:bk}})}</div>`;
 else{
  const mvLabel=m=>`${fmtData(m.data)} · ${esc(m.hist)} · ${money(m.valor)}`;
  body=`<div class="kpis sm">${kpi(money(r.ex.saldoFinal),'Saldo final do extrato')}${kpi(money(r.emTransito+r.pendentes),'Em trânsito no razão')}${kpi(money(r.ajust),'Extrato ajustado',r.ok?'good':'')}${kpi(money(r.razao),'Razão do banco',r.ok?'good':'bad')}</div>
  ${done?`<p class="res ok"><b>Conciliação concluída</b> por ${esc(done.por)}. ${btn('cc-reab','Reabrir',{k:'sm',perm:'concluirConc',d:{b:bk}})}</p>`:`<div class="row">${btn('cc-auto','Casar automaticamente',{k:'',perm:'conciliar',d:{b:bk}})}${btn('cc-fim','Concluir conciliação',{k:'primary',perm:'concluirConc',d:{b:bk}})}</div>`}
  ${table([{h:'Data',f:l=>fmtData(l.data)},{h:'Histórico no extrato',f:l=>`<span class="mono small">${esc(l.hist)}</span>`},{h:'Valor',n:1,f:l=>`<span class="${l.valor<0?'neg':''}">${money(l.valor)}</span>`},{h:'Situação',f:l=>{if(l.match){const m=G('bankmoves',l.match);return pill('conciliado','ok')+(m?`<br><span class="muted small">${esc(m.hist)}</span>`:'')}
   if(done)return pill('em aberto','err');
   const c=list('bankmoves').filter(m=>m.banco===bk&&!m.conc&&Math.abs(m.valor-l.valor)<0.004);
   if(l.kind!=='normal')return pill('sem lançamento','warn')+' '+btn('cc-lanca','Lançar no razão',{k:'sm',perm:'conciliar',d:{b:bk,l:l.id}});
   return pill('sem par','err')+c.map(m=>' '+btn('cc-casa','Casar: '+m.hist.slice(0,28),{k:'sm',perm:'conciliar',d:{b:bk,l:l.id,m:m.id}})).join('')+' '+btn('cc-conta','Lançar em conta…',{k:'sm',perm:'conciliar',d:{b:bk,l:l.id}})}}],r.ex.linhas)}
  ${r.pend.length?`<h3>No razão, mas ainda não no extrato (${r.pend.length})</h3>${table([{h:'Data',f:m=>fmtData(m.data)},{h:'Histórico',f:m=>esc(m.hist)},{h:'Valor',n:1,f:m=>money(m.valor)}],r.pend)}${note('Cheque ou pagamento que ainda não compensou. Fica "em trânsito" e entra no extrato ajustado.')}`:''}
  ${note('O banco só fecha quando extrato ajustado = razão. Diferença que sobra é lançamento faltando (tarifa, rendimento) ou erro de digitação.')}`;
 }
 return `<div class="card stack">${head1}${kp}${body}</div>`;
}
VIEWS.financeiro_after=()=>{};
A['bank-sel']=el=>{UI.conc.banco=el.value;render()};
A.baixa=el=>{const t=G('titles',el.dataset.id);const bs=list('bank');openModal((t.tipo==='receber'?'Receber: ':'Pagar: ')+t.desc,`<p class="muted">Valor do título: <b>${money(t.valor)}</b>. Vencimento ${fmtData(t.venc)}.</p><div class="grid">${sel('Conta bancária','banco',bs.map(b=>[b.id,b.nome]),bs[0].id)}${fld('Data da baixa','data',today<=addDays(t.venc,0)&&t.venc<=today?t.venc:today,{type:'date'})}${fld('Juros e multa (R$)','juros','0',{m:1,im:'decimal'})}${fld('Desconto (R$)','desc','0',{m:1,im:'decimal'})}</div>`,v=>pagarTitulo(t.id,v),{ok:t.tipo==='receber'?'Registrar recebimento':'Registrar pagamento',msg:'Baixa registrada no financeiro, no banco e no razão.'})};
A['baixa-est']=el=>confirmar('Estornar a baixa','O título volta a ficar em aberto e o lançamento do banco é estornado.',()=>estornarBaixa(el.dataset.id),'Estornar');
A['ex-new']=el=>act(async()=>{await gerarExtrato(el.dataset.b,UI.ym)},'Extrato importado (simulação).');
A['cc-auto']=el=>act(async()=>{const n=await autoCasar(el.dataset.b,UI.ym);return{msg:n+' linha(s) casada(s) automaticamente (mesmo valor, até 3 dias de diferença).'}});
A['cc-casa']=el=>act(()=>casarLinha(el.dataset.b,UI.ym,el.dataset.l,el.dataset.m),'Linha casada.');
A['cc-lanca']=el=>act(()=>lancarLinhaExtrato(el.dataset.b,UI.ym,el.dataset.l),'Lançamento criado e conciliado.');
A['cc-fim']=el=>act(()=>concluirConc(el.dataset.b,UI.ym),'Conciliação concluída.');
A['cc-reab']=el=>act(()=>reabrirConc(el.dataset.b,UI.ym),'Conciliação reaberta.');

/* ---------- contabilidade ---------- */
function acctOpts(sel0){return [['','Conta']].concat(ACC.map(a=>[a.c,a.c+' '+a.n]))}
VIEWS.contabil=function(){
 const cfg=CFG();if(!cfg)return head('Contabilidade')+noCo();
 const items=[['diario','Diário'],['razao','Razão'],['bal','Balancete'],['dre','DRE'],['bp','Balanço'],['imob','Imobilizado'],['fech','Fechamento'],['plano','Plano de contas']];const t=curTab('ct','diario',items);let b='';
 const from=UI.ym+'-01',to=endOfMonth(UI.ym);
 if(t==='diario'){const es=entriesSorted().filter(e=>e.data>=from&&e.data<=to);
  b=diarioKpis(es)+`<div class="dsplit"><div class="card stack"><div class="head"><p class="muted">${es.length} lançamento(s) em ${mesNome(UI.ym)}. Lançamento não se apaga: estorna-se.</p>${btn('lanc-new','Lançamento manual <i class="kb">F2</i>',{k:'primary',perm:'lancManual'})}</div>${es.map(e=>`<div class="entry ${e.origem&&e.origem.tipo==='estorno'?'est':''}"><div class="row between"><b>${fmtData(e.data)} · ${esc(e.hist)}</b><span class="row">${pill(e.origem?e.origem.tipo:'manual')}${e.estornadoPor?pill('estornado','err'):''}${!e.estornadoPor&&!(e.origem&&e.origem.tipo==='estorno')?btn('lanc-est','Estornar',{k:'sm ghost',perm:'estornar',d:{id:e.id}}):''}</span></div>${table([{h:'Conta',f:l=>esc(l.c+' '+(accBy2(l.c)||{n:'?'}).n)},{h:'Débito',n:1,f:l=>l.l==='D'?money(l.v):''},{h:'Crédito',n:1,f:l=>l.l==='C'?money(l.v):''}],e.linhas)}</div>`).join('')||'<p class="empty">Sem lançamentos neste mês.</p>'}</div>${diarioSide()}</div>`}
 if(t==='razao'){const code=ACC.some(a=>a.c===UI.razao.code)?UI.razao.code:'1.1.01';const r=razaoConta(code,UI.razao.all?'2000-01-01':from,UI.razao.all?to:to);
  b=`<div class="card stack"><div class="row"><label class="sr" for="rzc">Conta</label><select id="rzc" data-a="rz-conta">${ACC.map(a=>`<option value="${a.c}"${a.c===code?' selected':''}>${a.c} ${esc(a.n)}</option>`).join('')}</select><label class="chk"><input type="checkbox" data-a="rz-all" ${UI.razao.all?'checked':''}> Desde o início</label></div>${table([{h:'Data',f:l=>fmtData(l.data)},{h:'Histórico',f:l=>esc(l.hist)},{h:'Débito',n:1,f:l=>l.d?money(l.d):''},{h:'Crédito',n:1,f:l=>l.c?money(l.c):''},{h:'Saldo',n:1,f:l=>money(l.s)}],r.rows,{empty:'Sem movimento.',foot:`<tr><th colspan="4">Saldo anterior ${money(r.ini)} · Saldo final</th><th class="n">${money(r.fim)}</th></tr>`})}</div>`}
 if(t==='bal'){const B=balancete(from,to);b=`<div class="card stack"><div class="head"><p class="muted">Movimento de ${mesNome(UI.ym)}. Débitos totais = créditos totais.</p>${btn('csv','Exportar CSV',{k:'sm',d:{w:'balancete'}})}</div>${table([{h:'Conta',f:r=>esc(r.a.c+' '+r.a.n)},{h:'Débitos',n:1,f:r=>money(r.d)},{h:'Créditos',n:1,f:r=>money(r.c)}],B.rows,{foot:`<tr><th>Total</th><th class="n">${money(B.td)}</th><th class="n">${money(B.tc)}</th></tr>`})}<p class="res ${Math.abs(B.td-B.tc)<0.005?'ok':'err'}">${Math.abs(B.td-B.tc)<0.005?'Balancete fechando: débitos iguais aos créditos.':'Diferença de '+money(B.td-B.tc)+'. Há lançamento desequilibrado.'}</p></div>`}
 if(t==='dre'){const D=dre(from,to),L=(n,v,k)=>`<tr class="${k||''}"><td>${n}</td><td class="n">${money(v)}</td></tr>`;
  b=`<div class="card stack"><div class="scroll"><table><tbody>${L('Receita bruta',D.rb)}${L('(−) Deduções e impostos sobre vendas',-D.ded)}${L('Receita líquida',D.rl,'sub')}${L('(−) Custo das mercadorias vendidas',-D.cmv)}${L('Lucro bruto',D.lb,'sub')}${L('(−) Despesas operacionais',-D.desp)}${L('(+) Resultado financeiro',D.fin)}${L('(−) IRPJ e CSLL',-D.ir)}${L('Resultado do período',D.res,'tot')}</tbody></table></div><p class="muted">Margem líquida: ${pct(D.margem,1)} sobre a receita líquida.</p></div>`}
 if(t==='bp'){const P=balanco(to),R=r=>`<tr><td>${esc(r.a.c+' '+r.a.n)}</td><td class="n">${money(r.s)}</td></tr>`;
  b=`<div class="card stack"><div class="cols"><div class="scroll"><table><thead><tr><th>Ativo</th><th class="n">${money(P.sa)}</th></tr></thead><tbody>${P.A.map(R).join('')}</tbody></table></div><div class="scroll"><table><thead><tr><th>Passivo e Patrimônio Líquido</th><th class="n">${money(r2(P.sp+P.spl))}</th></tr></thead><tbody>${P.P.map(R).join('')}${P.PL.map(R).join('')}<tr><td>Resultado acumulado do exercício</td><td class="n">${money(P.resultado)}</td></tr></tbody></table></div></div><p class="res ${P.ok?'ok':'err'}">${P.ok?'Ativo = Passivo + Patrimônio Líquido.':'O balanço não fecha: confira os lançamentos.'}</p></div>`}
 if(t==='imob'){const as=list('assets'),pv=previaDepr(UI.ym),d=G('depr',UI.ym);
  b=`<div class="card stack"><div class="head"><p class="muted">Depreciação linear mensal: valor ÷ vida útil. Referência fiscal: 10 anos para móveis, 5 para computadores.</p>${btn('ativo-new','Adquirir bem',{k:'primary',perm:'ativo'})}</div>${table([{h:'Bem',f:a=>esc(a.desc)},{h:'Aquisição',f:a=>fmtData(a.inicio)},{h:'Valor',n:1,f:a=>money(a.valor)},{h:'Vida útil',n:1,f:a=>a.vida+' m'},{h:'Depr. acumulada',n:1,f:a=>money(a.deprAcum)},{h:'Valor contábil',n:1,f:a=>money(r2(a.valor-a.deprAcum))}],as,{empty:'Nenhum bem.'})}<div class="row">${d?`${pill('depreciação lançada: '+money(d.total),'ok')}${btn('depr-des','Desfazer',{k:'sm',perm:'deprec'})}`:pv.length?`${btn('depr-do','Lançar depreciação de '+mesCurto(UI.ym)+' ('+money(r2(pv.reduce((s,i)=>s+i.mensal,0)))+')',{k:'primary',perm:'deprec'})}`:'<span class="muted">Nada a depreciar neste mês.</span>'}</div></div>`}
 if(t==='fech'){const ck=closeChecks(UI.ym),fechado=isClosed(UI.ym),ok=ck.every(c=>c.ok),cl=G('closes',UI.ym);
  b=`<div class="card stack"><div class="head"><div><h2>Fechamento de ${mesNome(UI.ym)}</h2><p class="muted">${fechado?pill('fechado','ok')+' por '+esc(cl.por):cl&&cl.status==='reaberto'?pill('reaberto','warn')+' Motivo: '+esc(cl.motivo):'Aberto'}</p></div><div class="row">${fechado?btn('per-reab','Reabrir',{perm:'reabrir'}):btn('per-fecha','Fechar período',{k:'primary',perm:'fechar',dis:!ok})}</div></div>${ck.map(c=>`<div class="ck ${c.ok?'ok':'err'}"><span class="ckm">${c.ok?'✓':'!'}</span><div><b>${esc(c.t)}</b><br><span class="muted small">${esc(c.det)}</span></div>${!c.ok&&c.go?btn('goto','Ir',{k:'sm',d:{m:c.go}}):''}</div>`).join('')}${note('Fechar trava lançamentos, baixas e notas daquele mês. É sequencial: só se fecha um mês com o anterior fechado. Reabrir exige justificativa e fica na auditoria.')}</div>`}
 if(t==='plano')b=`<div class="card stack">${table([{h:'Código',f:a=>`<span class="mono">${a.c}</span>`},{h:'Conta',f:a=>esc(a.n)},{h:'Grupo',f:a=>esc(a.g)},{h:'Natureza',f:a=>a.nat==='D'?'Devedora':'Credora'}],ACC)}</div>`;
 return head('Contabilidade','Diário, razão, demonstrativos e fechamento. Todos os módulos lançam aqui.')+tabs('ct',items,t)+b;
};
A['rz-conta']=el=>{UI.razao.code=el.value;render()};
A['rz-all']=el=>{UI.razao.all=el.checked;render()};
function linhasForm(){const row=()=>`<div class="irow lrow"><div class="f"><label>Conta</label><select name="lc[]">${acctOpts().map(o=>`<option value="${o[0]}">${esc(o[1])}</option>`).join('')}</select></div><div class="f"><label>D/C</label><select name="ll[]"><option value="D">Débito</option><option value="C">Crédito</option></select></div><div class="f"><label>Valor (R$)</label><input name="lv[]" class="mono" inputmode="decimal"></div><div class="f"><label>Banco</label><select name="lb[]"><option value="">–</option>${list('bank').map(b=>`<option value="${b.id}">${esc(b.nome.slice(0,18))}</option>`).join('')}</select></div></div>`;return row()}
A['lanc-new']=()=>openModal('Lançamento manual',`<div class="grid">${fld('Data','data',today,{type:'date'})}${fld('Histórico','hist','',{cls:'span2'})}</div><div id="rows" class="stack">${linhasForm()}${linhasForm()}</div><button type="button" class="btn sm" data-a="lrow-add">Adicionar linha</button>${note('Débitos precisam ser iguais aos créditos. Linhas na conta 1.1.01 exigem o banco.')}`,v=>{const L=(v.lc||[]).map((c,i)=>({c,l:v.ll[i],v:num(v.lv[i]),b:v.lb[i]||undefined})).filter(x=>x.c||x.v);return lancManual({data:v.data,hist:v.hist,linhas:L.map(x=>x.b?x:{c:x.c,l:x.l,v:x.v})})},{ok:'Lançar',wide:1,msg:'Lançamento registrado.'});
A['lrow-add']=()=>$('#rows').insertAdjacentHTML('beforeend',linhasForm());
A['lanc-est']=el=>openModal('Estornar lançamento',fld('Motivo (mínimo 10 caracteres)','motivo','',{cls:'span2'})+note('O estorno cria um lançamento inverso com a mesma data de competência, se o mês estiver aberto. O original continua visível.'),v=>estornarLanc(el.dataset.id,v.motivo),{ok:'Estornar',msg:'Estorno lançado.'});
A['ativo-new']=()=>{const fs=list('partners').filter(p=>p.papel!=='cliente'),bs=list('bank');openModal('Adquirir bem do imobilizado',`<div class="grid">${fld('Descrição','desc','',{cls:'span2'})}${fld('Valor (R$)','valor','',{m:1,im:'decimal'})}${fld('Vida útil (meses)','vida','60',{m:1,im:'numeric'})}${fld('Data','data',today,{type:'date'})}${sel('Forma','forma',[['vista','À vista (banco)'],['prazo','A prazo (fornecedor)']],'vista')}${sel('Conta bancária','banco',bs.map(b=>[b.id,b.nome]),(bs[0]||{}).id)}${sel('Fornecedor (a prazo)','fornecedorId',fs.map(f=>[f.id,f.nome]),(fs[0]||{}).id)}</div>`,v=>adquirirAtivo(v),{ok:'Registrar',msg:'Bem registrado no imobilizado.'})};
A['depr-do']=()=>act(()=>lancarDepr(UI.ym),'Depreciação lançada.');
A['depr-des']=()=>confirmar('Desfazer a depreciação','Estorna o lançamento e devolve a depreciação acumulada de cada bem.',()=>desfazerDepr(UI.ym),'Desfazer');
A['per-fecha']=()=>confirmar('Fechar '+mesNome(UI.ym),'Depois de fechado, ninguém lança, baixa ou emite nota com data neste mês, até o diretor reabrir com justificativa.',()=>fecharPeriodo(UI.ym),'Fechar');
A['per-reab']=()=>openModal('Reabrir '+mesNome(UI.ym),fld('Justificativa (mínimo 15 caracteres)','motivo','',{cls:'span2'}),v=>reabrirPeriodo(UI.ym,v.motivo),{ok:'Reabrir',msg:'Período reaberto.'});
