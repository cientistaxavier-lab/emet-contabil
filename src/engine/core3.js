/* ===== Emet · núcleo 3: fiscal, folha, depreciação, fechamento, auditoria e dados de exemplo ===== */

/* ---------- apuração de impostos ---------- */
async function apurar(ym){
 need('apurar');if(isClosed(ym))E('O período '+mesNome(ym)+' está fechado.');
 if(G('apur',ym))E('A apuração de '+mesNome(ym)+' já existe. Desfaça-a para refazer.');
 const cfg=CFG(),from=ym+'-01',to=endOfMonth(ym),nxt=addMonths(ym,1);
 if(!entriesSorted().some(e=>ymOf(e.data)===ym))E('Não há lançamentos em '+mesNome(ym)+'.');
 const recM=recC('4.1.01',from,to),recS=recC('4.1.02',from,to);
 const itens=[],ops=[],titleIds=[],entryIds=[];
 const venc=d=>diaUtil(nxt+'-'+pad(d,2));
 const guia=(desc,valor,vt,conta)=>{if(!(valor>0))return;const t=titulo({tipo:'pagar',conta,desc:desc+' · '+mesCurto(ym),valor,venc:vt,emissao:to,origem:{tipo:'apur',ref:ym}});ops.push(['put','titles',t.id,t]);titleIds.push(t.id)};
 const lanca=(hist,linhas)=>{const en=entryOps({data:to,hist,linhas,origem:{tipo:'apuracao',ref:ym}});ops.push(...en.ops);entryIds.push(en.e.id)};
 if(cfg.regime==='simples'){
  const hist12=recC('4.1.',addMonths(ym,-12)+'-01',endOfMonth(addMonths(ym,-1)),true);
  let rbt=r2(num(cfg.rbt12ini)+hist12);const anualizada=rbt<=0;if(anualizada)rbt=r2((recM+recS)*12);
  if(rbt>4800000)E('A receita bruta de 12 meses ('+brl(rbt)+') passa do limite do Simples Nacional (R$ 4,8 milhões). A empresa seria excluída do regime.');
  const calc=(anexo,rb)=>{const tb=SN[anexo].f;const fx=tb.findIndex(x=>rbt<=x[0]);const[lim,nom,pd]=tb[fx];const ef=(rbt*nom/100-pd)/rbt*100;return{anexo,faixa:fx+1,nom,pd,ef:r4(ef),base:rb,valor:r2(rb*ef/100)}};
  const partes=[];if(recM>0)partes.push(calc('I',recM));if(recS>0)partes.push(calc('III',recS));
  const das=r2(partes.reduce((t,p)=>t+p.valor,0));
  itens.push({tipo:'DAS',desc:'DAS do Simples Nacional',rbt12:rbt,anualizada,partes,valor:das});
  if(das>0){lanca('Apuração do DAS de '+mesNome(ym),[{c:'4.2.02',l:'D',v:das},{c:'2.1.04',l:'C',v:das}]);guia('DAS Simples Nacional',das,venc(20),'2.1.04')}
 }else{
  const nfs=list('nfs').filter(n=>n.tipo!=='nfse'&&n.status==='autorizada'&&ymOf(n.h.data)===ym);
  const deb=r2(nfs.reduce((t,n)=>t+(n.tot.icms||0),0)),st=r2(nfs.reduce((t,n)=>t+(n.tot.st||0),0));
  const disp=Math.max(0,bal('1.1.04',{to})),comp=r2(Math.min(deb,disp)),rec=r2(deb-comp);
  itens.push({tipo:'ICMS',desc:'ICMS próprio',debitos:deb,creditos:r2(disp),compensado:comp,valor:rec,saldoCredor:r2(disp-comp)});
  if(comp>0)lanca('Compensação de ICMS de '+mesNome(ym),[{c:'2.1.03',l:'D',v:comp},{c:'1.1.04',l:'C',v:comp}]);
  guia('ICMS',rec,venc(20),'2.1.03');
  if(st>0){itens.push({tipo:'ICMS-ST',desc:'ICMS-ST retido nas vendas',valor:st});guia('ICMS-ST',st,venc(20),'2.1.09')}
  const base=r2(recM+recS),pis=r2(base*0.0065),cof=r2(base*0.03);
  itens.push({tipo:'PIS',desc:'PIS cumulativo (0,65%)',base,aliq:0.65,valor:pis},{tipo:'COFINS',desc:'COFINS cumulativa (3%)',base,aliq:3,valor:cof});
  if(pis+cof>0){lanca('Apuração de PIS e COFINS de '+mesNome(ym),[{c:'4.2.04',l:'D',v:pis},{c:'4.2.05',l:'D',v:cof},{c:'2.1.10',l:'C',v:pis},{c:'2.1.11',l:'C',v:cof}]);guia('PIS',pis,venc(25),'2.1.10');guia('COFINS',cof,venc(25),'2.1.11')}
  const iss=r2(list('nfs').filter(n=>n.tipo==='nfse'&&n.status==='autorizada'&&ymOf(n.h.data)===ym&&n.s.ret!=='1').reduce((t,n)=>t+n.tot.imp,0));
  if(iss>0||recS>0){itens.push({tipo:'ISS',desc:'ISS das NFS-e (já provisionado na emissão)',valor:iss});guia('ISS',iss,venc(10),'2.1.08')}
  const mm=+ym.slice(5);
  if(mm%3===0){
   const qf=addMonths(ym,-2)+'-01',rM=recC('4.1.01',qf,to),rS=recC('4.1.02',qf,to),fin=recC('4.3.',qf,to,true);
   const bi=r2(rM*0.08+rS*0.32+fin),bc=r2(rM*0.12+rS*0.32+fin);
   const ir=r2(bi*0.15),ad=r2(Math.max(0,bi-60000)*0.10),cs=r2(bc*0.09);
   itens.push({tipo:'IRPJ',desc:'IRPJ do trimestre (15% + adicional de 10% acima de R$ 60.000)',base:bi,valor:r2(ir+ad),adicional:ad},{tipo:'CSLL',desc:'CSLL do trimestre (9%)',base:bc,valor:cs});
   if(ir+ad+cs>0){lanca('Provisão de IRPJ e CSLL do trimestre',[{c:'5.3.01',l:'D',v:r2(ir+ad+cs)},{c:'2.1.12',l:'C',v:r2(ir+ad)},{c:'2.1.13',l:'C',v:cs}]);const vt=diaUtil(endOfMonth(nxt),-1);guia('IRPJ',r2(ir+ad),vt,'2.1.12');guia('CSLL',cs,vt,'2.1.13')}
  }
 }
 const doc={id:ym,ym,regime:cfg.regime,itens,titleIds,entryIds,recM,recS,por:Me.nome,ts:Date.now()};
 await Store.apply([['put','apur',ym,doc],...ops,aud('Apurou impostos',ym,mesNome(ym))]);Prog.mark('apuracao');return doc;
}
async function desfazerApuracao(ym){
 need('apurar');if(isClosed(ym))E('Período fechado: reabra-o antes.');const a=clone(G('apur',ym));if(!a)E('Não há apuração neste mês.');
 const ts=a.titleIds.map(i=>G('titles',i)).filter(Boolean);if(ts.some(t=>t.status==='pago'))E('Há guia desta apuração já paga. Estorne o pagamento antes.');
 const ops=[];a.entryIds.forEach(id=>{ops.push(...estornoOps(G('entries',id),'apuração desfeita').ops)});
 ts.forEach(t=>{const c=clone(t);c.status='cancelado';ops.push(['put','titles',c.id,c])});ops.push(['del','apur',ym],aud('Desfez apuração',ym,mesNome(ym)));
 await Store.apply(ops);
}
function obrigDefsC(regime,temFolha,ym){
 const n=addMonths(ym,1),n2=addMonths(ym,2);const d=(m,dia)=>diaUtil(m+'-'+pad(dia,2));const L=[];
 if(regime==='simples')L.push({cod:'PGDASD',nome:'PGDAS-D (declaração do Simples) e DAS',venc:d(n,20),resp:'Contabilidade',dep:'Fiscal'});
 else{L.push({cod:'EFDICMS',nome:'EFD ICMS/IPI (SPED Fiscal)',venc:d(n,20),resp:'Contabilidade',dep:'Fiscal'},{cod:'EFDCONTRIB',nome:'EFD-Contribuições (PIS e COFINS)',venc:d(n2,10),resp:'Contabilidade',dep:'Fiscal'});}
 if(regime!=='simples')L.push({cod:'REINF',nome:'EFD-Reinf (retenções e serviços)',venc:d(n,15),resp:'Contabilidade',dep:'Fiscal'});
 if(regime!=='simples'&&ym.slice(5)==='12'){const y=+ym.slice(0,4)+1;L.push({cod:'ECD',nome:'ECD (escrituração contábil digital)',venc:diaUtil(y+'-05-31'),resp:'Contabilidade',dep:'Contábil'},{cod:'ECF',nome:'ECF (escrituração contábil fiscal)',venc:diaUtil(y+'-07-31'),resp:'Contabilidade',dep:'Fiscal'})}
 if(temFolha)L.push({cod:'ESOCIAL',nome:'eSocial (folha) e fechamento',venc:d(n,15),resp:'Analista',dep:'Pessoal'},{cod:'DCTFWEB',nome:'DCTFWeb (contribuições previdenciárias)',venc:d(n,15),resp:'Contabilidade',dep:'Pessoal'},{cod:'FGTSD',nome:'FGTS Digital (guia)',venc:d(n,20),resp:'Analista',dep:'Pessoal'});
 return L;
}
function obrigDefs(ym){const cfg=CFG()||{regime:'presumido'},cl=G('clients',Store.co)||{};return obrigDefsC(cfg.regime,list('emps').length>0||!!cl.temFolha,ym)}
function obrigStatus(cid,ym,defs){return defs.map(o=>{const id=cid+'_'+ym+'_'+o.cod,d=G('obr',id);return{...o,ym,cid,id,status:d?'entregue':'pendente',proto:d&&d.proto,por:d&&d.por,atraso:!d&&o.venc<today?daysBetween(o.venc,today):0}})}
function obrigacoes(ym){return obrigStatus(Store.co,ym,obrigDefs(ym))}
async function entregarObrig(ym,cod,proto,cid){
 need('obrig');cid=cid||Store.co;const cl=G('clients',cid);let o;
 if(cid===Store.co)o=obrigDefs(ym).find(x=>x.cod===cod);else o=obrigDefsC((cl||{}).regime||'presumido',!!(cl||{}).temFolha,ym).find(x=>x.cod===cod);
 if(!o)E('Obrigação não encontrada.');
 if(cid===Store.co&&!G('apur',ym)&&!['ESOCIAL','FGTSD','DCTFWEB','REINF'].includes(cod))E('Apure os impostos de '+mesNome(ym)+' antes de entregar a obrigação.');
 if(String(proto||'').trim().length<6)E('Informe o número do recibo/protocolo da entrega (mínimo 6 caracteres).');
 const id=cid+'_'+ym+'_'+cod;
 await Store.apply([['put','obr',id,{id,cid,ym,cod,proto:String(proto).trim(),por:Me.nome,ts:Date.now()}],aud('Entregou obrigação '+o.nome+(cl?' · '+cl.nome:''),id,proto)]);
}

/* ---------- folha ---------- */
async function salvarFuncionario(o){
 need('cadastro');if(String(o.nome||'').trim().length<3)E('Informe o nome.');if(!cpfOk(o.cpf))E('CPF inválido: os dígitos verificadores não conferem.');
 const sal=r2(num(o.salario));if(!(sal>=1621))E('O salário não pode ser menor que o mínimo nacional de 2026 (R$ 1.621,00).');
 const dup=list('emps').find(e=>e.id!==o.id&&digits(e.cpf)===digits(o.cpf));if(dup)E('CPF já cadastrado: '+dup.nome+'.');
 const id=o.id||nid('m');const e={id,nome:String(o.nome).trim(),cpf:String(o.cpf).trim(),cargo:String(o.cargo||'').trim(),salario:sal,dep:Math.max(0,Math.floor(num(o.dep))),adm:o.adm||today};
 await Store.apply([['put','emps',id,e],aud(o.id?'Alterou funcionário':'Admitiu funcionário',id,e.nome)]);
}
function calcEmp(e,he,cfg,desc){
 desc=r2(desc||0);const sal=num(e.salario),b=r2(Math.max(0,sal-desc)+num(he)),inss=inssCalc(b),ir=irrfCalc(b,inss,e.dep||0),liq=r2(b-inss-ir.irrf),fgts=r2(b*0.08);
 const ptx=cfg.regime==='simples'?0:20+num(cfg.rat)+num(cfg.ter),pat=r2(b*ptx/100),p13=r2(b/12),pfe=r2(b/12*4/3),ep=r2((p13+pfe)*(ptx+8)/100);
 return{empId:e.id,nome:e.nome,sal,desc,he:r2(num(he)),b,inss,irrf:ir.irrf,irDet:ir,liq,fgts,pat,ptx,p13,pfe,ep,prov:r2(p13+pfe+ep)};
}
function diasAfast(e,ym){const from=ym+'-01',to=endOfMonth(ym);let d=0;
 list('afast').filter(a=>a.empId===e.id).forEach(a=>{const fim=a.fim||a.ini;for(let x=a.ini;x<=fim;x=addDays(x,1)){if(x<from||x>to)continue;const n=daysBetween(a.ini,x)+1;
  if(a.tipo==='falta'||a.tipo==='licenca')d++;else if((a.tipo==='inss'||a.tipo==='atestado')&&n>15)d++}});return Math.min(30,d)}
function descAfast(e,ym){return r2(num(e.salario)/30*diasAfast(e,ym))}
function previaFolha(ym,vars){const cfg=CFG();vars=vars||{};const ls=list('emps').filter(e=>ymOf(e.adm)<=ym&&(!e.deslig||ym<ymOf(e.deslig))).map(e=>calcEmp(e,vars[e.id]||0,cfg,descAfast(e,ym)));const s=k=>r2(ls.reduce((t,l)=>t+l[k],0));return{ls,tot:{b:s('b'),inss:s('inss'),irrf:s('irrf'),liq:s('liq'),fgts:s('fgts'),pat:s('pat'),prov:s('prov')}}}
async function lancarFolha(ym,vars){
 need('folha');if(isClosed(ym))E('Período fechado.');if(G('payroll',ym))E('A folha de '+mesNome(ym)+' já foi lançada.');
 const cfg=CFG(),p=previaFolha(ym,vars);if(!p.ls.length)E('Não há funcionários ativos em '+mesNome(ym)+'.');
 const to=endOfMonth(ym),nxt=addMonths(ym,1),T=p.tot,ops=[],titleIds=[],entryIds=[];
 const lanca=(h,l)=>{const en=entryOps({data:to,hist:h,linhas:l,origem:{tipo:'folha',ref:ym}});ops.push(...en.ops);entryIds.push(en.e.id)};
 lanca('Folha de '+mesNome(ym)+': apropriação dos salários',[{c:'5.2.02',l:'D',v:T.b},{c:'2.1.02',l:'C',v:T.liq},{c:'2.1.05',l:'C',v:T.inss},{c:'2.1.06',l:'C',v:T.irrf}]);
 lanca('Folha de '+mesNome(ym)+': FGTS e encargos patronais',[{c:'5.2.05',l:'D',v:r2(T.fgts+T.pat)},{c:'2.1.07',l:'C',v:T.fgts},{c:'2.1.05',l:'C',v:T.pat}]);
 lanca('Folha de '+mesNome(ym)+': provisão de férias e 13º',[{c:'5.2.07',l:'D',v:T.prov},{c:'2.1.14',l:'C',v:T.prov}]);
 const g=(d,v,vt,c)=>{if(!(v>0))return;const t=titulo({tipo:'pagar',conta:c,desc:d+' · '+mesCurto(ym),valor:v,venc:vt,emissao:to,origem:{tipo:'folha',ref:ym}});ops.push(['put','titles',t.id,t]);titleIds.push(t.id)};
 g('Salários líquidos',T.liq,diaUtil(nxt+'-07'),'2.1.02');g('INSS (empregados + patronal)',r2(T.inss+T.pat),diaUtil(nxt+'-20'),'2.1.05');g('IRRF sobre salários',T.irrf,diaUtil(nxt+'-20'),'2.1.06');g('FGTS',T.fgts,diaUtil(nxt+'-20'),'2.1.07');
 await Store.apply([['put','payroll',ym,{id:ym,ym,linhas:p.ls.map(l=>({...l,irDet:undefined})),tot:T,titleIds,entryIds,por:Me.nome,ts:Date.now()}],...ops,aud('Lançou a folha',ym,mesNome(ym)+' · '+brl(T.b))]);Prog.mark('folha');
}
async function desfazerFolha(ym){
 need('folha');if(isClosed(ym))E('Período fechado: reabra-o antes.');const pr=clone(G('payroll',ym));if(!pr)E('Não há folha lançada.');
 const ts=pr.titleIds.map(i=>G('titles',i)).filter(Boolean);if(ts.some(t=>t.status==='pago'))E('Há guia desta folha já paga. Estorne o pagamento antes.');
 const ops=[];pr.entryIds.forEach(id=>ops.push(...estornoOps(G('entries',id),'folha desfeita').ops));ts.forEach(t=>{const c=clone(t);c.status='cancelado';ops.push(['put','titles',c.id,c])});
 ops.push(['del','payroll',ym],aud('Desfez a folha',ym,mesNome(ym)));await Store.apply(ops);
}

/* ---------- depreciação ---------- */
function previaDepr(ym){const to=endOfMonth(ym);return list('assets').filter(a=>ymOf(a.inicio)<=ym&&a.deprAcum<a.valor-0.004).map(a=>({id:a.id,desc:a.desc,mensal:r2(Math.min(a.valor/a.vida,a.valor-a.deprAcum))}))}
async function lancarDepr(ym){
 need('deprec');if(isClosed(ym))E('Período fechado.');if(G('depr',ym))E('A depreciação de '+mesNome(ym)+' já foi lançada.');
 const itens=previaDepr(ym);const total=r2(itens.reduce((t,i)=>t+i.mensal,0));if(!(total>0))E('Não há bens a depreciar em '+mesNome(ym)+'.');
 const en=entryOps({data:endOfMonth(ym),hist:'Depreciação de '+mesNome(ym),linhas:[{c:'5.2.03',l:'D',v:total},{c:'1.2.02',l:'C',v:total}],origem:{tipo:'deprec',ref:ym}});
 const ops=[...en.ops];itens.forEach(i=>{const a=clone(G('assets',i.id));a.deprAcum=r2(a.deprAcum+i.mensal);ops.push(['put','assets',a.id,a])});
 ops.push(['put','depr',ym,{id:ym,ym,itens,total,entryId:en.e.id,por:Me.nome,ts:Date.now()}],aud('Lançou depreciação',ym,brl(total)));await Store.apply(ops);Prog.mark('depreciacao');
}
async function desfazerDepr(ym){
 need('deprec');if(isClosed(ym))E('Período fechado.');const d=clone(G('depr',ym));if(!d)E('Não há depreciação lançada.');
 const ops=[...estornoOps(G('entries',d.entryId),'depreciação desfeita').ops];d.itens.forEach(i=>{const a=clone(G('assets',i.id));if(a){a.deprAcum=r2(a.deprAcum-i.mensal);ops.push(['put','assets',a.id,a])}});
 ops.push(['del','depr',ym],aud('Desfez depreciação',ym,mesNome(ym)));await Store.apply(ops);
}

/* ---------- fechamento ---------- */
function closeChecks(ym){
 const out=[],from=ym+'-01',to=endOfMonth(ym),c=(ok,t,det,go)=>out.push({ok,t,det,go});
 const prev=addMonths(ym,-1),fm=firstMonth();
 if(fm&&prev>=fm)c(isClosed(prev),'Mês anterior fechado ('+mesCurto(prev)+')','O fechamento é sequencial: o saldo de abertura vem do mês anterior.','contabil');
 const pend=list('nfs').filter(n=>ymOf(n.h.data)===ym&&['rascunho','aguardando','rejeitada'].includes(n.status));
 c(pend.length===0,'Notas fiscais sem pendência',pend.length?pend.length+' nota(s) em rascunho, fila de aprovação ou rejeitada.':'Todas as notas do mês foram autorizadas ou canceladas.','vendas');
 const cp=list('purchases').filter(p=>ymOf(p.data)===ym&&p.status==='nota');
 c(cp.length===0,'Compras com nota recebida foram lançadas',cp.length?cp.length+' nota(s) de fornecedor aguardando entrada.':'Nenhuma nota de compra parada.','compras');
 list('bank').forEach(b=>{const mv=list('bankmoves').filter(m=>m.banco===b.id&&m.data>=from&&m.data<=to);if(mv.length)c(!!G('concils',extId(b.id,ym)),'Conciliação bancária: '+b.nome,G('concils',extId(b.id,ym))?'Concluída.':'Importe o extrato, concilie e conclua.','financeiro')});
 if(list('assets').some(a=>ymOf(a.inicio)<=ym))c(!!G('depr',ym)||previaDepr(ym).length===0,'Depreciação do mês lançada',G('depr',ym)?'Lançada.':'Há bens a depreciar.','contabil');
 if(list('emps').some(e=>ymOf(e.adm)<=ym))c(!!G('payroll',ym),'Folha de pagamento lançada',G('payroll',ym)?'Lançada.':'Calcule e lance a folha.','folha');
 c(!!G('apur',ym),'Impostos apurados',G('apur',ym)?'Apuração gerada.':'Gere a apuração do mês.','fiscal');
 const neg=list('products').filter(p=>p.qty<-1e-9);c(neg.length===0,'Sem estoque negativo',neg.length?neg.length+' produto(s) com saldo negativo.':'Estoque coerente.','cadastros');
 const t=tot('',{prefix:true,to});c(Math.abs(t.d-t.c)<0.005,'Balancete fecha (débitos = créditos)','Débitos '+brl(t.d)+' · créditos '+brl(t.c),'contabil');
 return out;
}
async function fecharPeriodo(ym){
 need('fechar');if(isClosed(ym))E('O período já está fechado.');
 const ck=closeChecks(ym),f=ck.filter(x=>!x.ok);if(f.length)E('Não dá para fechar '+mesNome(ym)+': '+f.length+' item(ns) do checklist pendente(s): '+f.map(x=>x.t).join('; ')+'.');
 await Store.apply([['put','closes',ym,{id:ym,ym,status:'fechado',por:Me.nome,ts:Date.now()}],aud('Fechou o período',ym,mesNome(ym))]);Prog.mark('fechamento');
}
async function reabrirPeriodo(ym,motivo){
 need('reabrir');if(!isClosed(ym))E('O período não está fechado.');
 if(String(motivo||'').trim().length<15)E('Justifique a reabertura (mínimo 15 caracteres). A auditoria vai ler.');
 const later=list('closes').filter(c=>c.status==='fechado'&&c.ym>ym);if(later.length)E('Reabra primeiro os meses posteriores ('+later.map(c=>mesCurto(c.ym)).join(', ')+'): a reabertura vai do mais recente para o mais antigo.');
 await Store.apply([['put','closes',ym,{id:ym,ym,status:'reaberto',motivo:String(motivo).trim(),por:Me.nome,ts:Date.now()}],aud('REABRIU o período',ym,motivo)]);
}

/* ---------- demonstrativos ---------- */
function balancete(from,to){
 const rows=ACC.map(a=>{const t=tot(a.c,{from,to});const s=a.nat==='D'?t.d-t.c:t.c-t.d;return{a,d:t.d,c:t.c,s:r2(s)}}).filter(r=>r.d||r.c);
 const td=r2(rows.reduce((t,r)=>t+r.d,0)),tc=r2(rows.reduce((t,r)=>t+r.c,0));return{rows,td,tc};
}
function dre(from,to){
 const g=(p)=>recC(p,from,to,true);const rb=r2(recC('4.1.01',from,to)+recC('4.1.02',from,to));
 const ded=r2(-g('4.2.'));const rl=r2(rb-ded);const cmv=r2(-g('5.1.'));const lb=r2(rl-cmv);
 const desp=r2(-g('5.2.'));const fin=r2(g('4.3.'));const ir=r2(-g('5.3.'));const res=r2(lb-desp+fin-ir);
 return{rb,ded,rl,cmv,lb,desp,fin,ir,res,margem:rl>0?res/rl*100:0};
}
function balanco(ate){
 const g=code=>bal(code,{to:ate});const grp=gr=>ACC.filter(a=>a.g===gr).map(a=>({a,s:g(a.c)})).filter(r=>Math.abs(r.s)>0.004);
 const resAcum=r2(-(tot('4.',{prefix:true,to:ate}).d-tot('4.',{prefix:true,to:ate}).c)*-1);
 const rc=r2(tot('4.',{prefix:true,to:ate}).c-tot('4.',{prefix:true,to:ate}).d),rd=r2(tot('5.',{prefix:true,to:ate}).d-tot('5.',{prefix:true,to:ate}).c);
 const resultado=r2(rc-rd);const A=grp('Ativo'),P=grp('Passivo'),PL=grp('Patrimônio Líquido');
 const sa=r2(A.reduce((t,r)=>t+r.s,0)),sp=r2(P.reduce((t,r)=>t+r.s,0)),spl=r2(PL.reduce((t,r)=>t+r.s,0)+resultado);
 return{A,P,PL,resultado,sa,sp,spl,ok:Math.abs(sa-(sp+spl))<0.01};
}
function razaoConta(code,from,to){
 const a=accBy2(code);let s=bal(code,{to:addDays(from,-1)});const out=[];
 for(const e of entriesSorted()){if(e.data<from||e.data>to)continue;for(const l of e.linhas){if(l.c!==code)continue;s=r2(s+(a.nat==='D'?(l.l==='D'?l.v:-l.v):(l.l==='C'?l.v:-l.v)));out.push({data:e.data,hist:e.hist,d:l.l==='D'?l.v:0,c:l.l==='C'?l.v:0,s,id:e.id,o:e.origem&&e.origem.tipo})}}
 return{ini:bal(code,{to:addDays(from,-1)}),rows:out,fim:s};
}

/* ---------- auditoria: o sistema lê os livros e aponta o que está errado ---------- */
function auditoria(){
 const A=[],cfg=CFG();if(!cfg)return A;
 const f=(sev,t,det,p,go)=>A.push({sev,t,det,p,go});
 list('nfs').filter(n=>n.status==='autorizada').forEach(n=>{const R=(n.tipo==='nfse'?validarNFSe:validarNF)(n,n.id).filter(x=>!x.ok&&x.nivel==='erro');if(R.length)f('alta','NF '+n.h.numero+' autorizada com inconsistência',R.slice(0,2).map(x=>x.t).join('; ')+(R.length>2?'…':''),'Dados da nota divergem das regras fiscais, o que gera autuação em fiscalização.','vendas')});
 const ar=list('titles').filter(t=>t.tipo==='receber'&&t.status==='aberto'&&t.venc<today);
 if(ar.length){const v=r2(ar.reduce((s,t)=>s+t.valor,0));f(ar.some(t=>daysBetween(t.venc,today)>30)?'alta':'media',ar.length+' título(s) a receber vencido(s)',brl(v)+' em atraso. Maior atraso: '+Math.max(...ar.map(t=>daysBetween(t.venc,today)))+' dias.','Inadimplência consome caixa. Cobrar cedo custa menos.','financeiro')}
 const ap=list('titles').filter(t=>t.tipo==='pagar'&&t.status==='aberto'&&t.venc<today);
 if(ap.length){const v=r2(ap.reduce((s,t)=>s+t.valor,0));const imp=ap.filter(t=>['2.1.03','2.1.04','2.1.05','2.1.06','2.1.07','2.1.08','2.1.09','2.1.10','2.1.11','2.1.12','2.1.13'].includes(t.conta));
  f(imp.length?'alta':'media',ap.length+' título(s) a pagar vencido(s)',brl(v)+' vencidos'+(imp.length?', incluindo '+imp.length+' guia(s) de tributo ou encargo (multa de mora de 0,33% ao dia, limitada a 20%, mais juros Selic).':'.'),'Atraso de pagamento gera multa, juros e perda de credibilidade com fornecedores.','financeiro')}
 const abaixo=list('products').filter(p=>p.custo>0&&p.preco<p.custo);if(abaixo.length)f('alta',abaixo.length+' produto(s) com preço abaixo do custo médio',abaixo.map(p=>p.desc).join(', '),'Cada venda gera prejuízo.','cadastros');
 const rup=list('products').filter(p=>p.min>0&&p.qty<p.min);if(rup.length)f('media',rup.length+' produto(s) abaixo do estoque mínimo',rup.map(p=>p.desc+' ('+p.qty+'/'+p.min+')').join(', '),'Risco de ruptura e venda perdida.','compras');
 const inv=list('partners').filter(p=>!(p.docTipo==='cnpj'?cnpjOk(p.doc):cpfOk(p.doc)));if(inv.length)f('alta',inv.length+' cadastro(s) com documento inválido',inv.map(p=>p.nome).join(', '),'Nota para documento inválido é rejeitada.','cadastros');
 const manual=entriesSorted().filter(e=>e.origem&&e.origem.tipo==='manual'&&e.hist.trim().length<12);if(manual.length)f('baixa',manual.length+' lançamento(s) manual(is) com histórico muito curto','Ex.: "'+manual[0].hist+'"','Histórico vago impede entender o fato na auditoria.','contabil');
 const nums=list('nfs').filter(n=>n.tipo!=='nfse'&&['autorizada','cancelada'].includes(n.status)).map(n=>+n.h.numero).sort((a,b)=>a-b);const gaps=[];for(let i=1;i<nums.length;i++)if(nums[i]-nums[i-1]>1)gaps.push((nums[i-1]+1)+(nums[i]-nums[i-1]>2?'–'+(nums[i]-1):''));
 if(gaps.length)f('media','Salto na numeração das NF-e','Números não utilizados: '+gaps.join(', '),'Salto exige inutilização na SEFAZ.','vendas');
 ACC.forEach(a=>{const s=bal(a.c);if(s<-0.004&&!['1.2.02'].includes(a.c))f('alta','Saldo contrário à natureza em '+a.c+' '+a.n,'Saldo de '+brl(s)+' ('+(a.nat==='D'?'devedora':'credora')+' por natureza).','Conta com saldo invertido costuma indicar lançamento no lado errado.','contabil')});
 const ymAtual=curYm,fm=firstMonth();if(fm){for(let m=fm;m<ymAtual;m=addMonths(m,1))if(!isClosed(m)){f('media','Período '+mesNome(m)+' ainda aberto','Meses encerrados deveriam estar fechados.','Período aberto permite alterar números já divulgados.','contabil');break}}
 let atr=0;for(let m=fm||ymAtual;m<ymAtual;m=addMonths(m,1))atr+=obrigacoes(m).filter(o=>o.atraso>0).length;if(atr)f('alta',atr+' obrigação(ões) acessória(s) em atraso','Veja o módulo Fiscal.','Entrega fora do prazo gera multa por declaração.','fiscal');
 const cr=bal('1.1.04');if(cfg.regime!=='simples'&&cr>0){const deb=bal('2.1.03');if(cr>deb*3&&cr>2000)f('baixa','Crédito de ICMS acumulado alto ('+brl(cr)+')','Débitos recentes são bem menores que o crédito.','Crédito acumulado imobiliza caixa e chama atenção do fisco.','fiscal')}
 if(!Me.local){const seg=list('nfs').filter(n=>n.status==='autorizada'&&n.criadoPor&&n.aprovadoPor&&n.criadoPor.uid===n.aprovadoPor.uid&&n.criadoPor.uid!=='local');if(seg.length)f('media',seg.length+' nota(s) criada(s) e aprovada(s) pela mesma pessoa','NF '+seg.slice(0,3).map(n=>n.h.numero).join(', '),'Quem prepara não aprova: segregação de funções.','gestao')}
 const ex=list('titles').filter(t=>t.status==='aberto'&&t.valor<=0);if(ex.length)f('alta',ex.length+' título(s) com valor zerado','','Título zerado indica erro de origem.','financeiro');
 return A;
}

/* ---------- dados de exemplo ---------- */
const dm=(ym,d)=>{const lim=ym===curYm?+today.slice(8):28;return ym+'-'+pad(Math.min(d,lim),2)};
async function semear(regime,nomeEmp){
 need('seed');if(CFG())E('Já existe uma empresa neste banco. Use "Apagar tudo" para recomeçar.');
 const prev=Me.viewAs;const as=r=>{Me.viewAs=r};const M0=addMonths(curYm,-1),M1=curYm;
 try{
  as('diretor');
  await Store.apply([['put','cfg','empresa',{id:'empresa',nome:nomeEmp||'Aurora Tecnologia Comercial Ltda',cnpj:'11.222.333/0001-81',uf:'SP',ie:'110042490114',im:'123456-7',mun:'São Paulo',regime,rbt12ini:480000,rat:2,ter:5.8,alcadaNF:10000,alcadaPag:5000,criada:today}],
   ['put','bank','b1',{id:'b1',nome:'Banco Principal (ag. 0001, c/c 12345-6)'}]]);
  const P=(papel,nome,docTipo,doc,uf,mun,ind,ie)=>salvarParceiro({papel,nome,docTipo,doc,uf,mun,ind,ie});
  const c1=await P('cliente','Comercial Pinheiro Ltda','cnpj',mkCnpj('457231740001'),'SP','São Paulo','1','111222333444');
  const c2=await P('cliente','Mineração Serra Azul S.A.','cnpj',mkCnpj('123456780001'),'MG','Belo Horizonte','1','0623079040081');
  const c3=await P('cliente','Clínica Vida Plena Ltda','cnpj',mkCnpj('987654320001'),'SP','São Paulo','9','');
  const f1=await P('fornecedor','Tecno Importadora Ltda','cnpj',mkCnpj('555666770001'),'SP','Campinas','1','244555666777');
  const f2=await P('fornecedor','Distribuidora Norte Peças S.A.','cnpj',mkCnpj('333444550001'),'MG','Uberlândia','1','0881122330066');
  const pr=async(cod,desc,ncm,preco,min)=>salvarProduto({cod,desc,ncm,preco:fmt2(preco),min,un:'un'});
  const p1=await pr('HDMI-2M','Cabo HDMI 2 m','85444200',25,100),p2=await pr('MOUSE-USB','Mouse óptico USB','84716053',40,80),p3=await pr('TEC-ABNT2','Teclado ABNT2 USB','84716052',89.9,40),p4=await pr('MON-24','Monitor LED 24 pol','85285200',899,10);
  as('analista');
  await lancManual({data:dm(M0,1),hist:'Integralização de capital social pelos sócios',linhas:[{c:'1.1.01',l:'D',v:300000,b:'b1'},{c:'3.1.01',l:'C',v:300000}]});
  await adquirirAtivo({desc:'Computadores e mobiliário do escritório',valor:24000,vida:60,data:dm(M0,2),forma:'vista',banco:'b1'});
  const pc1=await criarPedido({fornecedorId:f1.id,data:dm(M0,3),cond:30,itens:[{prodId:p1.id,q:400,v:14},{prodId:p2.id,q:300,v:22},{prodId:p3.id,q:150,v:48},{prodId:p4.id,q:40,v:640}]});
  await simularNota(pc1.id,false);const pc1n=G('purchases',pc1.id);
  await darEntrada(pc1.id,Object.fromEntries(pc1n.nota.itens.map(i=>[i.prodId,i.q])),dm(M0,3));
  await lancManual({data:dm(M0,5),hist:'Pagamento do aluguel do escritório',linhas:[{c:'5.2.01',l:'D',v:3500},{c:'1.1.01',l:'C',v:3500,b:'b1'}]});
  await lancManual({data:dm(M0,12),hist:'Energia elétrica e internet do mês',linhas:[{c:'5.2.09',l:'D',v:900},{c:'1.1.01',l:'C',v:900,b:'b1'}]});
  const venda=async(cli,itens,d,role)=>{as(role||'analista');const nf=montarVenda({clienteId:cli.id,itens,data:d,cond:30});await criarNF(nf);return transmitirNF(nf.id)};
  const s1=await venda(c1,[{prodId:p1.id,q:60},{prodId:p2.id,q:40},{prodId:p3.id,q:20}],dm(M0,10));
  await venda(c2,[{prodId:p4.id,q:6}],dm(M0,17));
  as('analista');const sv=montarServico({clienteId:c3.id,desc:'Instalação e configuração de rede e estações de trabalho',item:'1.03',valor:4500,aliq:5,data:dm(M0,24),cond:30});await criarNF(sv);await transmitirNF(sv.id);
  await venda(c1,[{prodId:p4.id,q:14}],dm(M0,26));
  as('analista');const t1=list('titles').find(t=>t.tipo==='receber'&&t.origem.ref===list('nfs').find(n=>n.h.data===dm(M0,10)).id);
  await pagarTitulo(t1.id,{banco:'b1',data:dm(M0,28),juros:0,desc:0});
  await venda(c3,[{prodId:p2.id,q:25},{prodId:p3.id,q:10}],dm(M1,3));
  as('analista');await criarPedido({fornecedorId:f2.id,data:dm(M1,5),cond:30,itens:[{prodId:p1.id,q:200,v:14.5},{prodId:p2.id,q:120,v:22.8}]});
  as('diretor');
  await salvarFuncionario({nome:'Marina Souza',cpf:mkCpf('123456789'),cargo:'Analista fiscal',salario:'4800,00',dep:1,adm:dm(M0,1)});
  await salvarFuncionario({nome:'Pedro Lima',cpf:mkCpf('987654321'),cargo:'Auxiliar administrativo',salario:'2200,00',dep:0,adm:dm(M0,1)});
  const pe=(t,q)=>({id:nid('q'),t,q,ok:false,ts:Date.now(),por:'Sistema'});const pend=[pe('Extrato bancário do mês anterior para a conciliação','estagiario'),pe('Nota de R$ 12.586,00 aguardando aprovação do diretor','diretor'),pe('Confirmar o enquadramento da NFS-e de instalação (item da lista de serviços)','contador')];
  await Store.apply(pend.map(p=>['put','pend',p.id,p]));
  await Store.apply([aud('Carregou os dados de exemplo',regime,regime==='simples'?'Simples Nacional':'Lucro Presumido')]);
 }finally{Me.viewAs=prev}
}
async function apagarTudo(){
 need('seed');const ops=[];COLLS.forEach(c=>{if(c==='team')return;Object.keys(Store.D[c]||{}).forEach(id=>ops.push(['del',c,id]))});await Store.apply(ops);
}
