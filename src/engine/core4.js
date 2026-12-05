/* ===== Emet · núcleo 4: escritório (carteira, prazos, tarefas, portal, honorários, planejamento, modelos, DP, XML/OFX, treino) ===== */
const DEPS=['Fiscal','Contábil','Pessoal','Legalização'];
const clientesAll=()=>list('clients').filter(c=>c.id&&c.id[0]!=='_').sort((a,b)=>a.nome.localeCompare(b.nome));
const clientesAtivos=()=>clientesAll().filter(c=>c.ativo!==false);
const OFF=()=>Object.assign({id:'_cfg',escritorio:'Escritório Contábil',contador:'',crc:'',custoHora:60},G('clients','_cfg')||{});
const cliNome=id=>{const c=G('clients',id);return c?c.nome:'(cliente removido)'};
const maskCnpj=d=>{d=digits(d);return d.length===14?d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'):d};
const maskCpf=d=>{d=digits(d);return d.length===11?d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'):d};

/* ---------- carteira ---------- */
async function ensureCarteira(){
 const cfg=CFG();if(!cfg||Store.co!=='c0'||G('clients','c0')||!Me.write||Me.uid==='anon')return;
 try{await Store.apply([['put','clients','c0',{id:'c0',nome:cfg.nome,cnpj:cfg.cnpj,uf:cfg.uf,mun:cfg.mun,regime:cfg.regime,porte:'ME',resp:Me.nome,temFolha:list('emps').length>0,honorario:0,diaVenc:10,ativo:true,ts:Date.now()}]])}catch(e){}
}
async function salvarCliente(o){
 need('carteira');const nome=String(o.nome||'').trim();if(nome.length<3)E('Informe o nome ou razão social.');
 if(!cnpjOk(o.cnpj))E('CNPJ inválido: os dígitos verificadores não conferem.');
 if(!UFS[o.uf])E('Escolha a UF.');if(!['simples','presumido'].includes(o.regime))E('Escolha o regime tributário.');
 const hon=Math.max(0,r2(num(o.honorario)));const dia=Math.min(28,Math.max(1,Math.round(num(o.diaVenc))||10));
 const dup=clientesAll().find(c=>c.id!==o.id&&digits(c.cnpj)===digits(o.cnpj));if(dup)E('Já existe cliente com este CNPJ: '+dup.nome+'.');
 const id=o.id||nid('k');const old=G('clients',id)||{};
 const c={...old,id,nome,cnpj:maskCnpj(o.cnpj),uf:o.uf,mun:String(o.mun||'').trim(),regime:o.regime,porte:o.porte||'ME',resp:String(o.resp||'').trim()||Me.nome,temFolha:!!o.temFolha,honorario:hon,diaVenc:dia,ativo:o.ativo!==false,obs:String(o.obs||'').trim(),ts:old.ts||Date.now()};
 await Store.apply([['put','clients',id,c],aud(o.id?'Alterou cliente':'Cadastrou cliente',id,nome)]);
 if(!o.id){await Store.switchCo(id);
  await Store.apply([['put','cfg','empresa',{id:'empresa',nome,cnpj:c.cnpj,uf:c.uf,ie:String(o.ie||'').trim(),im:String(o.im||'').trim(),mun:c.mun,regime:c.regime,rbt12ini:Math.max(0,r2(num(o.rbt12ini))),rat:2,ter:5.8,alcadaNF:10000,alcadaPag:5000,criada:today}],['put','bank','b1',{id:'b1',nome:'Banco Principal'}]])}
 else if(Store.co===id&&CFG()){const cf=clone(CFG());Object.assign(cf,{nome,cnpj:c.cnpj,uf:c.uf,mun:c.mun,regime:c.regime});await Store.apply([['put','cfg','empresa',cf]])}
 return c;
}
async function salvarOffice(o){need('honorarios');const c={...OFF(),escritorio:String(o.escritorio||'').trim()||'Escritório Contábil',contador:String(o.contador||'').trim(),crc:String(o.crc||'').trim(),custoHora:Math.max(1,r2(num(o.custoHora)||60))};await Store.apply([['put','clients','_cfg',c]])}

/* ---------- calendário de prazos ---------- */
function calendario(from,to){
 const out=[];clientesAtivos().forEach(c=>{for(let m=from;m<=to;m=addMonths(m,1))out.push(...obrigStatus(c.id,m,obrigDefsC(c.regime,!!c.temFolha,m)).map(o=>({...o,cli:c})))});
 return out.sort((a,b)=>a.venc<b.venc?-1:a.venc>b.venc?1:a.cli.nome.localeCompare(b.cli.nome));
}
const risco=o=>o.status==='entregue'?'ok':o.atraso>0?'atraso':daysBetween(today,o.venc)<=3?'hoje':daysBetween(today,o.venc)<=10?'perto':'ok';

/* ---------- tarefas por departamento ---------- */
const TASKS_TPL=[
 {k:'xml',dep:'Fiscal',t:'Conferir as notas de entrada e saída do mês',dia:5,resp:'estagiario',s:['Compare a lista de XMLs recebidos com o livro de notas.','Procure nota cancelada, duplicada ou sem lançamento.','Anote o que falta em Solicitações ao cliente.']},
 {k:'apur',dep:'Fiscal',t:'Apurar os impostos e emitir as guias',dia:12,resp:'analista',s:['Confira que todas as notas do mês foram lançadas.','Rode a apuração no módulo Fiscal.','Envie as guias ao cliente com o vencimento destacado.']},
 {k:'conc',dep:'Contábil',t:'Conciliação bancária do mês',dia:8,resp:'estagiario',s:['Importe o extrato (OFX) em Financeiro, Bancos e conciliação.','Case as linhas e lance tarifas e rendimentos.','Deixe o analista concluir.']},
 {k:'esc',dep:'Contábil',t:'Escriturar e fechar o balancete',dia:20,resp:'analista',s:['Revise o balancete e as contas de transição.','Lance depreciação e provisões.','Peça ao diretor para fechar o mês.']},
 {k:'folha',dep:'Pessoal',t:'Processar a folha de pagamento',dia:3,resp:'analista',pf:1,s:['Colete faltas, atestados e horas extras.','Registre afastamentos antes de lançar.','Lance a folha e envie os holerites.']},
 {k:'esoc',dep:'Pessoal',t:'Enviar os eventos do eSocial',dia:10,resp:'analista',pf:1,s:['Abra a aba eSocial em Folha e pessoas.','Envie os eventos pendentes e registre o recibo.','Confira o fechamento da folha no portal.']}];
async function gerarTarefas(ym){
 need('tarefas');const ops=[];let n=0;const nx=addMonths(ym,1);
 clientesAtivos().forEach(c=>{TASKS_TPL.forEach(x=>{if(x.pf&&!c.temFolha)return;const id=c.id+'_'+ym+'_'+x.k;if(G('tasks',id))return;n++;
  ops.push(['put','tasks',id,{id,cid:c.id,ym,dep:x.dep,t:x.t,k:x.k,prazo:diaUtil(nx+'-'+pad(x.dia,2)),resp:x.resp,status:'todo',s:x.s,ts:Date.now()}])})});
 if(!n)E('Todas as tarefas de '+mesNome(ym)+' já foram geradas.');
 await Store.apply([...ops,aud('Gerou tarefas dos departamentos',ym,n+' tarefa(s)')]);return n;
}
async function moverTarefa(id,status){need('tarefas');const t=clone(G('tasks',id));if(!t)E('Tarefa não encontrada.');const antes=t.status;t.status=status;if(status==='done'){t.feitoPor=Me.nome;t.feitoEm=today}else{delete t.feitoPor;delete t.feitoEm}
 const ops=[['put','tasks',id,t]];let prox=null;
 if(status==='done'&&antes!=='done'&&typeof proximaDaCadeia==='function'){prox=proximaDaCadeia(t);if(prox&&!G('tasks',prox.id)){t.prox=prox.id;ops.push(['put','tasks',prox.id,prox])}}
 await Store.apply(ops);
 if(typeof diaMarcar==='function'&&/^dia:/.test(t.k||'')){if(status==='done'&&antes!=='done')diaMarcar(1);else if(antes==='done'&&status!=='done')diaMarcar(-1)}
 return prox}
async function novaTarefa(o){need('tarefas');if(String(o.t||'').trim().length<4)E('Descreva a tarefa.');if(!G('clients',o.cid))E('Escolha o cliente.');const id=nid('t');
 await Store.apply([['put','tasks',id,{id,cid:o.cid,ym:ymOf(o.prazo||today),dep:o.dep,t:String(o.t).trim(),k:'manual',prazo:o.prazo||today,resp:o.resp||'analista',status:'todo',s:[],ts:Date.now()}]])}

/* ---------- legalização ---------- */
const LEGAL_TPL={
 abertura:{n:'Abertura de empresa',e:['Consulta de viabilidade (nome e endereço)','Contrato social ou requerimento de empresário','Registro na Junta Comercial','CNPJ e inscrição na Receita Federal','Inscrição estadual, se houver mercadoria','Inscrição municipal e alvará de funcionamento','Enquadramento no Simples Nacional','Certificado digital e licenças específicas']},
 alteracao:{n:'Alteração contratual',e:['Levantar o que muda (endereço, sócios, capital, atividade)','Elaborar a alteração contratual','Registro na Junta Comercial','Atualizar CNPJ, inscrições e alvará','Comunicar o cliente e atualizar a carteira']},
 baixa:{n:'Baixa de empresa',e:['Conferir pendências fiscais e trabalhistas','Distrato na Junta Comercial','Baixa do CNPJ e das inscrições','Entregar as declarações finais','Guardar a documentação por 5 anos']},
 certidao:{n:'Certidões negativas',e:['Certidão federal (Receita e PGFN)','Certidão estadual','Certidão municipal','FGTS e trabalhista','Enviar ao cliente e anotar a validade']},
 alvara:{n:'Alvará e licenças',e:['Levantar exigências do município','Protocolar o pedido','Acompanhar vistorias','Retirar o alvará e conferir a validade']}};
async function criarProcesso(o){need('legal');const tp=LEGAL_TPL[o.tipo];if(!tp)E('Escolha o tipo de processo.');
 const nome=o.cid&&G('clients',o.cid)?cliNome(o.cid):String(o.nome||'').trim();if(nome.length<3)E('Escolha o cliente ou informe o nome do futuro cliente.');
 const id=nid('l');await Store.apply([['put','legal',id,{id,tipo:o.tipo,cid:o.cid||null,nome,prazo:o.prazo||addDays(today,30),etapas:tp.e.map(t=>({t,ok:false})),ts:Date.now()}],aud('Abriu processo de legalização',id,tp.n+' · '+nome)]);return G('legal',id)}
async function toggleEtapa(id,i){need('legal');const p=clone(G('legal',id));p.etapas[i].ok=!p.etapas[i].ok;if(p.etapas[i].ok)p.etapas[i].por=Me.nome;await Store.apply([['put','legal',id,p]])}

/* ---------- portal do cliente: solicitações ---------- */
async function criarSolicitacao(o){need('solicitar');if(!G('clients',o.cid))E('Escolha o cliente.');if(String(o.t||'').trim().length<5)E('Diga o que precisa (mínimo 5 caracteres).');if(!/^\d{4}-\d{2}-\d{2}$/.test(o.prazo||''))E('Informe o prazo.');
 const id=nid('r');await Store.apply([['put','reqs',id,{id,cid:o.cid,t:String(o.t).trim(),prazo:o.prazo,status:'pendente',por:Me.nome,ts:Date.now()}],aud('Pediu documento ao cliente',id,cliNome(o.cid)+' · '+o.t)])}
async function enviarSolicitacao(id,obs,files){need('portalEnviar');const r=clone(G('reqs',id));if(!r||r.status!=='pendente')E('Esta solicitação não está pendente.');files=files||[];if(!files.length&&String(obs||'').trim().length<3)E('Anexe o arquivo ou diga o que foi enviado (forma de envio).');
 r.status='enviado';r.obs=String(obs||'').trim()||files.map(f=>f.name).join(', ');if(files.length)r.files=(r.files||[]).concat(files);r.enviadoEm=today;r.atrasado=r.prazo<today;r.enviadoPor=Me.nome;await Store.apply([['put','reqs',id,r]])}
async function receberSolicitacao(id,ok){need('solicitar');const r=clone(G('reqs',id));if(!r)E('Solicitação não encontrada.');
 if(ok){r.status='recebido';r.recebidoEm=today}else{r.status='pendente';delete r.enviadoEm;delete r.obs;r.devolvida=true;r.filesOld=(r.filesOld||[]).concat(r.files||[]);delete r.files}
 await Store.apply([['put','reqs',id,r]])}
const reqSit=r=>r.status==='pendente'&&r.prazo<today?'atrasado':r.status;
function lembrete(r){const c=G('clients',r.cid)||{nome:'cliente'};const o=OFF();const at=r.prazo<today;
 return 'Olá, '+c.nome+'.\n\n'+(at?'Estamos aguardando desde '+fmtData(r.prazo)+' o seguinte item:\n':'Para fecharmos a competência no prazo, precisamos do seguinte item até '+fmtData(r.prazo)+':\n')+'• '+r.t+'\n\n'+(at?'O atraso pode gerar multa e impede a entrega das obrigações. Pode nos enviar hoje?':'Pode nos enviar pelo portal? Se houver qualquer dificuldade, é só avisar.')+'\n\nAtenciosamente,\n'+o.escritorio+(o.contador?'\n'+o.contador+(o.crc?' · CRC '+o.crc:''):'');}

/* ---------- honorários e horas ---------- */
async function gerarHonorarios(ym){need('honorarios');const ops=[];let n=0;
 clientesAtivos().filter(c=>c.honorario>0).forEach(c=>{const id=c.id+'_'+ym;if(G('hon',id))return;n++;ops.push(['put','hon',id,{id,cid:c.id,ym,valor:c.honorario,venc:diaUtil(addMonths(ym,1)+'-'+pad(c.diaVenc||10,2)),status:'aberto',ts:Date.now()}])});
 if(!n)E('Nada a gerar: os honorários de '+mesNome(ym)+' já existem, ou nenhum cliente tem honorário cadastrado.');
 await Store.apply([...ops,aud('Gerou honorários',ym,n+' cobrança(s)')]);return n}
async function baixarHonorario(id,data){need('honorarios');const h=clone(G('hon',id));if(!h||h.status!=='aberto')E('Cobrança não está em aberto.');if(!/^\d{4}-\d{2}-\d{2}$/.test(data||'')||data>today)E('Informe a data do recebimento (não pode ser futura).');h.status='pago';h.pagoEm=data;await Store.apply([['put','hon',id,h],aud('Recebeu honorário',id,cliNome(h.cid)+' · '+brl(h.valor))])}
async function estornarHonorario(id){need('honorarios');const h=clone(G('hon',id));if(!h||h.status!=='pago')E('Cobrança não está paga.');h.status='aberto';delete h.pagoEm;await Store.apply([['put','hon',id,h]])}
async function apontarHoras(o){need('horas');const h=num(o.h);if(!(h>0&&h<=16))E('Horas entre 0,1 e 16 por apontamento.');if(!G('clients',o.cid))E('Escolha o cliente.');if(!/^\d{4}-\d{2}-\d{2}$/.test(o.data||'')||o.data>today)E('Data inválida (não pode ser futura).');
 const id=nid('h');await Store.apply([['put','horas',id,{id,cid:o.cid,dep:o.dep||'Contábil',uid:Me.uid,nome:Me.nome,data:o.data,h:r2(h),desc:String(o.desc||'').trim(),ts:Date.now()}]])}
function rentabilidade(ym){
 const cu=OFF().custoHora;return clientesAtivos().map(c=>{const hs=list('horas').filter(x=>x.cid===c.id&&ymOf(x.data)===ym),h=r2(hs.reduce((s,x)=>s+x.h,0)),custo=r2(h*cu),rec=c.honorario||0;
  return{c,h,custo,rec,margem:r2(rec-custo),rh:h>0?r2(rec/h):0}}).sort((a,b)=>a.margem-b.margem)}
function produtividade(ym){
 const m={};list('horas').filter(x=>ymOf(x.data)===ym).forEach(x=>{const o=m[x.uid]||(m[x.uid]={nome:x.nome,h:0,tf:0});o.h=r2(o.h+x.h)});
 list('tasks').filter(t=>t.status==='done'&&t.feitoEm&&ymOf(t.feitoEm)===ym).forEach(t=>{const k=t.feitoPor||'?';const o=Object.values(m).find(z=>z.nome===k)||(m['n_'+k]={nome:k,h:0,tf:0});o.tf++});
 return Object.values(m).sort((a,b)=>b.h-a.h)}

/* ---------- planejamento tributário ---------- */
function planDefaults(){
 const cfg=CFG();const f=endOfMonth(addMonths(curYm,-1)),i=addMonths(curYm,-3)+'-01';let rec=0,rs=0;
 if(cfg){rec=r2(recC('4.1.01',i,f)/3);rs=r2(recC('4.1.02',i,f)/3)}
 if(!(rec+rs>0)){rec=60000;rs=20000}
 const folha=r2(list('emps').reduce((s,e)=>s+num(e.salario),0))||12000;
 return{recM:fmt2(rec),recS:fmt2(rs),cmv:'60',folha:fmt2(folha),desp:fmt2(8000),icms:'8',iss:'5',credDesp:'30',rat:'2',ter:'5,8'};
}
function planTrib(p){
 const recM=num(p.recM),recS=num(p.recS),rec=recM+recS,cmv=r2(recM*num(p.cmv)/100),folha=num(p.folha),desp=num(p.desp),icms=r2(recM*num(p.icms)/100),iss=r2(recS*num(p.iss)/100);
 const pat=r2(folha*(20+num(p.rat)+num(p.ter))/100);const out={};
 if(rec<=0)E('Informe a receita mensal.');
 const rbt=r2(rec*12);
 if(rbt>4800000)out.simples={inel:true,total:null,linhas:[['Receita anual '+brl(rbt),'Acima do limite de R$ 4,8 milhões do Simples Nacional.']]};
 else{const ef=(an,rb)=>{if(rb<=0)return{ef:0,faixa:0};const tb=SN[an].f,fx=tb.findIndex(x=>rbt<=x[0]),[l,nom,pd]=tb[fx];return{ef:(rbt*nom/100-pd)/rbt*100,faixa:fx+1}};
  const a1=ef('I',recM),a3=ef('III',recS),das=r2(recM*a1.ef/100+recS*a3.ef/100);
  out.simples={total:das,linhas:[['RBT12 estimada',brl(rbt)],recM>0?['Anexo I (comércio), faixa '+a1.faixa,pct(a1.ef,2)+' efetiva sobre '+brl(recM)]:null,recS>0?['Anexo III (serviços), faixa '+a3.faixa,pct(a3.ef,2)+' efetiva sobre '+brl(recS)]:null,['DAS mensal',brl(das)],['Contribuição patronal','Já incluída no DAS (anexos I e III)']].filter(Boolean)}}
 {const pc=r2(rec*0.0365),bi=recM*0.08+recS*0.32,tri=bi*3,ad=Math.max(0,tri-60000)*0.10,irpj=r2((tri*0.15+ad)/3),csll=r2((recM*0.12+recS*0.32)*0.09),tot=r2(pc+icms+iss+irpj+csll+pat);
  out.presumido={total:tot,linhas:[['PIS e COFINS cumulativos (3,65%)',brl(pc)],['ICMS líquido ('+p.icms+'% das vendas)',brl(icms)],['ISS ('+p.iss+'%)',brl(iss)],['IRPJ (base 8% e 32%, adicional acima de R$ 60 mil/trimestre)',brl(irpj)],['CSLL (base 12% e 32%)',brl(csll)],['Encargos patronais sobre a folha',brl(pat)]]}}
 {const lucro=r2(rec-cmv-desp-folha-pat),ir=lucro>0?r2(lucro*0.15+Math.max(0,lucro-20000)*0.10):0,cs=lucro>0?r2(lucro*0.09):0,cred=r2((cmv+desp*num(p.credDesp)/100)*0.0925),pc=r2(Math.max(0,rec*0.0925-cred)),tot=r2(ir+cs+pc+icms+iss+pat);
  out.real={total:tot,linhas:[['Lucro contábil estimado',brl(lucro)],['IRPJ (15% + 10% acima de R$ 20 mil/mês)',brl(ir)],['CSLL (9%)',brl(cs)],['PIS e COFINS não cumulativos (9,25% menos créditos de '+brl(cred)+')',brl(pc)],['ICMS líquido',brl(icms)],['ISS',brl(iss)],['Encargos patronais sobre a folha',brl(pat)]]}}
 const ok=Object.entries(out).filter(([k,v])=>v.total!=null);const best=ok.sort((a,b)=>a[1].total-b[1].total)[0];
 Object.values(out).forEach(v=>{if(v.total!=null){v.ano=r2(v.total*12);v.carga=v.total/rec*100}});
 return{out,best:best[0],rec};
}

/* ---------- modelos de documentos ---------- */
function fatura12(){const f=endOfMonth(addMonths(curYm,-1)),out=[];for(let m=addMonths(curYm,-12);m<=addMonths(curYm,-1);m=addMonths(m,1)){out.push([m,r2(recC('4.1.',m+'-01',endOfMonth(m),true))])}return out}
const MODELOS=[
 {id:'cobranca',n:'Cobrança de documentos',d:'Carta ao cliente listando o que falta.'},
 {id:'recibo',n:'Recibo de honorários',d:'Recibo simples de pagamento de honorários.'},
 {id:'fatur',n:'Declaração de faturamento',d:'Faturamento dos últimos 12 meses (usa o razão do cliente ativo).'},
 {id:'contrato',n:'Contrato de prestação de serviços contábeis',d:'Modelo com cláusulas básicas.'},
 {id:'pend',n:'Relatório de pendências do mês',d:'Documentos, obrigações e tarefas em aberto.'},
 {id:'gerencial',n:'Relatório gerencial',d:'DRE, caixa, a receber e a pagar do cliente ativo.'}];
function gerarModelo(id,cid,ym){
 const c=G('clients',cid);if(!c)E('Escolha o cliente.');const o=OFF(),ass='\n\n'+o.escritorio+(o.contador?'\n'+o.contador+(o.crc?' · CRC '+o.crc:''):'');const cab='Modelo gerado pela Emet. Revise antes de usar.\n\n';
 const ativo=Store.co===cid&&CFG();
 if(id==='cobranca'){const rs=list('reqs').filter(r=>r.cid===cid&&r.status==='pendente');if(!rs.length)E('Este cliente não tem solicitações pendentes.');
  return cab+'Ao '+c.nome+' (CNPJ '+c.cnpj+')\n'+fmtData(today)+'\n\nAssunto: documentos pendentes de '+mesNome(ym)+'\n\nPara concluirmos a escrituração e entregarmos as obrigações no prazo, ainda precisamos de:\n\n'+rs.map(r=>'• '+r.t+' (até '+fmtData(r.prazo)+(r.prazo<today?', em atraso':'')+')').join('\n')+'\n\nO atraso pode gerar multa e juros por entrega fora do prazo, que ficam por conta do cliente. Pedimos o envio pelo portal ou por e-mail.'+'\n\nAtenciosamente,'+ass}
 if(id==='recibo'){const h=G('hon',cid+'_'+ym);const v=h?h.valor:c.honorario;if(!(v>0))E('Este cliente não tem honorário cadastrado.');
  return cab+'RECIBO\n\nRecebemos de '+c.nome+', CNPJ '+c.cnpj+', a importância de '+brl(v)+', referente aos honorários contábeis da competência '+mesNome(ym)+'.\n\n'+(h&&h.pagoEm?'Pagamento em '+fmtData(h.pagoEm)+'.':'Pagamento pendente de confirmação.')+'\n\n'+(o.mun||'')+fmtData(today)+ass}
 if(id==='fatur'){if(!ativo)E('Esta declaração usa o razão do cliente. Troque para ele no seletor do topo e tente de novo.');const F=fatura12(),tot=r2(F.reduce((s,x)=>s+x[1],0));
  return cab+'DECLARAÇÃO DE FATURAMENTO\n\nDeclaramos, para os fins que se fizerem necessários, que a empresa '+c.nome+', CNPJ '+c.cnpj+', apresentou o seguinte faturamento bruto nos últimos 12 meses, conforme sua escrituração contábil:\n\n'+F.map(x=>mesNome(x[0]).padEnd(24)+brl(x[1])).join('\n')+'\n\nTotal no período: '+brl(tot)+'\n\n'+fmtData(today)+ass}
 if(id==='contrato'){const v=c.honorario;return cab+'CONTRATO DE PRESTAÇÃO DE SERVIÇOS CONTÁBEIS (MODELO)\n\nCONTRATANTE: '+c.nome+', CNPJ '+c.cnpj+', '+c.mun+'/'+c.uf+'.\nCONTRATADA: '+o.escritorio+(o.crc?', CRC '+o.crc:'')+'.\n\nCláusula 1. Objeto. Escrituração contábil e fiscal, apuração de tributos, obrigações acessórias'+(c.temFolha?' e rotinas de departamento pessoal':'')+', conforme o regime '+(c.regime==='simples'?'do Simples Nacional':'do Lucro Presumido')+'.\nCláusula 2. Obrigações do contratante. Entregar os documentos até o dia 5 de cada mês e responder às solicitações no prazo.\nCláusula 3. Honorários. '+(v>0?brl(v)+' mensais, com vencimento no dia '+(c.diaVenc||10)+'.':'A definir.')+' Serviços fora do escopo são orçados à parte.\nCláusula 4. Multas e juros. Penalidades por atraso na entrega de documentos pelo contratante são de sua responsabilidade.\nCláusula 5. Sigilo. As partes guardam sigilo sobre as informações trocadas.\nCláusula 6. Vigência e rescisão. Prazo indeterminado, com rescisão mediante aviso de 30 dias.\n\nEste modelo é simplificado e deve ser revisado por profissional habilitado antes da assinatura.\n\n'+fmtData(today)+'\n\n______________________  ______________________\nContratante             Contratada'+ass}
 if(id==='pend'){const rs=list('reqs').filter(r=>r.cid===cid&&['pendente','enviado'].includes(r.status)),ts=list('tasks').filter(t=>t.cid===cid&&t.status!=='done'),ob=obrigStatus(cid,ym,obrigDefsC(c.regime,!!c.temFolha,ym)).filter(x=>x.status==='pendente');
  return cab+'RELATÓRIO DE PENDÊNCIAS · '+c.nome+' · '+mesNome(ym)+'\n\nDOCUMENTOS\n'+(rs.map(r=>'• '+r.t+' · '+reqSit(r)+' · prazo '+fmtData(r.prazo)).join('\n')||'Nenhum.')+'\n\nOBRIGAÇÕES\n'+(ob.map(x=>'• '+x.nome+' · vence '+fmtData(x.venc)+(x.atraso?' (atrasada '+x.atraso+' dias)':'')).join('\n')||'Nenhuma.')+'\n\nTAREFAS INTERNAS\n'+(ts.map(t=>'• '+t.dep+': '+t.t+' · prazo '+fmtData(t.prazo)).join('\n')||'Nenhuma.')+ass}
 if(id==='gerencial'){if(!ativo)E('Este relatório usa os dados do cliente. Troque para ele no seletor do topo e tente de novo.');const D=dre(ym+'-01',endOfMonth(ym));
  const ar=r2(list('titles').filter(t=>t.tipo==='receber'&&t.status==='aberto').reduce((s,t)=>s+t.valor,0)),ap=r2(list('titles').filter(t=>t.tipo==='pagar'&&t.status==='aberto').reduce((s,t)=>s+t.valor,0));
  return cab+'RELATÓRIO GERENCIAL · '+c.nome+' · '+mesNome(ym)+'\n\nRESULTADO\nReceita bruta: '+brl(D.rb)+'\nReceita líquida: '+brl(D.rl)+'\nCusto das mercadorias: '+brl(D.cmv)+'\nLucro bruto: '+brl(D.lb)+'\nDespesas operacionais: '+brl(D.desp)+'\nResultado do período: '+brl(D.res)+' ('+pct(D.margem,1)+' da receita líquida)\n\nCAIXA\nSaldo em bancos: '+brl(bal('1.1.01'))+'\nA receber: '+brl(ar)+'\nA pagar: '+brl(ap)+'\nEstoque: '+brl(bal('1.1.03'))+'\n\nLeitura: '+(D.res<0?'o mês fechou com prejuízo; vale revisar margem e despesas fixas.':'o mês fechou positivo.')+(ar>bal('1.1.01')?' O valor a receber é maior que o caixa: acompanhe a cobrança.':'')+ass}
 E('Modelo desconhecido.');
}

/* ---------- departamento pessoal: férias, 13º, rescisão, afastamentos ---------- */
function avos(e,ano){const ini=ymOf(e.adm).slice(0,4)==String(ano)?e.adm:ano+'-01-01',fim=e.deslig&&e.deslig.slice(0,4)===String(ano)?e.deslig:ano+'-12-31';let n=0;
 for(let m=1;m<=12;m++){const a=ano+'-'+pad(m,2)+'-01',b=endOfMonth(ano+'-'+pad(m,2));const s=a<ini?ini:a,t=b>fim?fim:b;if(s<=t&&daysBetween(s,t)+1>=15)n++}return n}
function debProv(v){v=r2(v);const p=Math.min(Math.max(0,bal('2.1.14')),v),rest=r2(v-p),L=[];if(p>0)L.push({c:'2.1.14',l:'D',v:p});if(rest>0)L.push({c:'5.2.02',l:'D',v:rest});return L}
function debProvEnc(v){v=r2(v);const p=Math.min(Math.max(0,bal('2.1.14')),v),rest=r2(v-p),L=[];if(p>0)L.push({c:'2.1.14',l:'D',v:p});if(rest>0)L.push({c:'5.2.05',l:'D',v:rest});return L}
const ptx=cfg=>cfg.regime==='simples'?0:20+num(cfg.rat)+num(cfg.ter);
function calcFerias(e,o,cfg){
 const sal=num(e.salario),dias=o.abono?20:30,v=r2(sal/30*dias),terco=r2(v/3),trib=r2(v+terco),abono=o.abono?r2(sal/30*10*4/3):0;
 const inss=inssCalc(trib),ir=irrfCalc(trib,inss,e.dep||0),liq=r2(trib-inss-ir.irrf+abono),fgts=r2(trib*0.08),pat=r2(trib*ptx(cfg)/100);
 return{dias,v,terco,trib,abono,inss,irrf:ir.irrf,liq,fgts,pat,bruto:r2(trib+abono)};
}
function calc13(e,o,cfg){
 const ano=+String(o.ano),sal=num(e.salario),av=avos(e,ano),total=r2(sal/12*av),primeira=r2(total/2);
 const inss=inssCalc(total),ir=irrfCalc(total,inss,e.dep||0),seg=r2(total-primeira-inss-ir.irrf);
 return{ano,av,total,primeira,inss,irrf:ir.irrf,seg,fgts:r2(total*0.08),pat:r2(total*ptx(cfg)/100)};
}
function calcResc(e,o,cfg){
 const sal=num(e.salario),d=o.data,motivo=o.motivo,anos=Math.floor(daysBetween(e.adm,d)/365.25),dia=+d.slice(8);
 const saldo=r2(sal/30*Math.min(30,dia)),semJC=motivo==='semjusta',jc=motivo==='justa';
 const diasAviso=semJC&&o.aviso==='indenizado'?Math.min(90,30+3*anos):0,aviso=r2(sal/30*diasAviso);
 const av=jc?0:avos({...e,deslig:d},+d.slice(0,4)),dec=jc?0:r2(sal/12*av);
 const meses=Math.max(0,Math.floor(daysBetween(e.adm,d)/30.4375));const mProp=jc?0:meses%12;const venc=Math.min(1,Math.max(0,Math.round(num(o.vencidas))));
 const fv=r2(sal*venc*4/3),fp=jc?0:r2(sal/12*mProp*4/3);
 const base1=r2(saldo+aviso),i1=inssCalc(base1),r1=irrfCalc(base1,i1,e.dep||0).irrf,i13=dec>0?inssCalc(dec):0,r13=dec>0?irrfCalc(dec,i13,e.dep||0).irrf:0;
 const bruto=r2(saldo+aviso+dec+fv+fp),inss=r2(i1+i13),irrf=r2(r1+r13),liq=r2(bruto-inss-irrf);
 const fgtsRes=r2((saldo+aviso+dec)*0.08),saldoFgts=num(o.saldoFgts)>0?num(o.saldoFgts):r2(sal*0.08*meses),multa=semJC?r2((saldoFgts+fgtsRes)*0.4):0;
 return{anos,saldo,diasAviso,aviso,av,dec,venc,fv,mProp,fp,bruto,inss,irrf,liq,fgtsRes,saldoFgts,multa,pat:r2((saldo+aviso+dec)*ptx(cfg)/100)};
}
function dpLinhas(deb,liq,inss,irrf){return[...deb,{c:'2.1.02',l:'C',v:liq},{c:'2.1.05',l:'C',v:inss},{c:'2.1.06',l:'C',v:irrf}].filter(x=>x.v>0)}
async function lancarDP(tipo,empId,o){
 need('dp');const e=G('emps',empId);if(!e)E('Escolha o funcionário.');const cfg=CFG(),data=o.data;if(!/^\d{4}-\d{2}-\d{2}$/.test(data||''))E('Informe a data.');
 if(isClosed(ymOf(data)))E('O período '+mesNome(ymOf(data))+' está fechado.');
 const ops=[],eids=[],tids=[];const L=(h,l)=>{const en=entryOps({data,hist:h,linhas:l,origem:{tipo:'dp',ref:empId}});ops.push(...en.ops);eids.push(en.e.id)};
 const T=(d,v,vt,c)=>{if(!(v>0))return;const t=titulo({tipo:'pagar',conta:c,desc:d+' · '+e.nome,valor:v,venc:vt,emissao:data,origem:{tipo:'dp',ref:empId}});ops.push(['put','titles',t.id,t]);tids.push(t.id)};
 let res,desc;const evid=nid('v');
 if(tipo==='ferias'){
  const dup=list('dpev').find(x=>x.empId===empId&&x.tipo==='ferias'&&x.ini===o.ini);if(dup)E('Férias deste período já foram lançadas.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(o.ini||''))E('Informe o início do gozo.');if(o.ini<addDays(data,2)&&o.ini>=data)E('O pagamento das férias deve ocorrer até 2 dias antes do início do gozo.');
  res=calcFerias(e,o,cfg);desc='Férias';
  L('Férias de '+e.nome,dpLinhas(debProv(res.bruto),res.liq,res.inss,res.irrf));
  L('FGTS e encargos sobre férias de '+e.nome,[...debProvEnc(r2(res.fgts+res.pat)),{c:'2.1.07',l:'C',v:res.fgts},...(res.pat>0?[{c:'2.1.05',l:'C',v:res.pat}]:[])]);
  T('Férias líquidas',res.liq,addDays(data,0)>today?data:today,'2.1.02');
 }else if(tipo==='13a'){
  res=calc13(e,o,cfg);const ano=res.ano;if(list('dpev').find(x=>x.empId===empId&&x.tipo==='13a'&&x.ano===ano))E('A 1ª parcela de '+ano+' já foi lançada.');
  if(!(res.primeira>0))E('Sem avos de 13º neste ano.');
  L('13º salário, 1ª parcela, '+e.nome,dpLinhas(debProv(res.primeira),res.primeira,0,0));T('13º, 1ª parcela',res.primeira,data>today?data:today,'2.1.02');desc='13º 1ª parcela';res.ano=ano;
 }else if(tipo==='13b'){
  res=calc13(e,o,cfg);const ano=res.ano;if(!list('dpev').find(x=>x.empId===empId&&x.tipo==='13a'&&x.ano===ano))E('Lance primeiro a 1ª parcela do 13º de '+ano+'.');
  if(list('dpev').find(x=>x.empId===empId&&x.tipo==='13b'&&x.ano===ano))E('A 2ª parcela de '+ano+' já foi lançada.');
  L('13º salário, 2ª parcela, '+e.nome,dpLinhas(debProv(r2(res.total-res.primeira)),res.seg,res.inss,res.irrf));
  L('FGTS e encargos sobre o 13º de '+e.nome,[...debProvEnc(r2(res.fgts+res.pat)),{c:'2.1.07',l:'C',v:res.fgts},...(res.pat>0?[{c:'2.1.05',l:'C',v:res.pat}]:[])]);
  T('13º, 2ª parcela',res.seg,data>today?data:today,'2.1.02');desc='13º 2ª parcela';
 }else if(tipo==='resc'){
  if(e.deslig)E(e.nome+' já está desligado(a).');if(data<e.adm)E('Desligamento antes da admissão.');
  res=calcResc(e,{...o,data},cfg);desc='Rescisão';
  L('Rescisão de '+e.nome,dpLinhas(debProv(res.bruto),res.liq,res.inss,res.irrf));
  L('FGTS, encargos e multa de 40% na rescisão de '+e.nome,[...debProvEnc(r2(res.fgtsRes+res.pat)),...(res.multa>0?[{c:'5.2.05',l:'D',v:res.multa}]:[]),{c:'2.1.07',l:'C',v:r2(res.fgtsRes+res.multa)},...(res.pat>0?[{c:'2.1.05',l:'C',v:res.pat}]:[])]);
  T('Verbas rescisórias',res.liq,addDays(data,10),'2.1.02');
  const e2=clone(e);e2.deslig=data;ops.push(['put','emps',e.id,e2]);
 }else E('Evento desconhecido.');
 ops.push(['put','dpev',evid,{id:evid,empId,tipo,data,ini:o.ini||null,ano:res.ano||null,res:clone(res),entryIds:eids,titleIds:tids,por:Me.nome,ts:Date.now()}],aud('Lançou '+desc,evid,e.nome));
 await Store.apply(ops);return res;
}
async function desfazerDP(id){
 need('dp');const v=clone(G('dpev',id));if(!v)E('Evento não encontrado.');
 const ts=(v.titleIds||[]).map(i=>G('titles',i)).filter(Boolean);if(ts.some(t=>t.status==='pago'))E('Há pagamento deste evento já baixado. Estorne a baixa no Financeiro antes.');
 if(v.entryIds.some(i=>isClosed(ymOf(G('entries',i).data))))E('Período fechado: reabra-o antes.');
 if(v.tipo==='13a'&&list('dpev').find(x=>x.empId===v.empId&&x.tipo==='13b'&&x.ano===v.ano))E('Desfaça antes a 2ª parcela do 13º.');
 const ops=[];v.entryIds.forEach(i=>ops.push(...estornoOps(G('entries',i),'evento de DP desfeito').ops));ts.forEach(t=>{const c=clone(t);c.status='cancelado';ops.push(['put','titles',c.id,c])});
 if(v.tipo==='resc'){const e=clone(G('emps',v.empId));if(e){delete e.deslig;ops.push(['put','emps',e.id,e])}}
 ops.push(['del','dpev',id],aud('Desfez evento de DP',id,v.tipo));await Store.apply(ops);
}
async function registrarAfast(o){
 need('dp');const e=G('emps',o.empId);if(!e)E('Escolha o funcionário.');if(!/^\d{4}-\d{2}-\d{2}$/.test(o.ini||''))E('Informe o início.');const fim=o.fim||o.ini;if(fim<o.ini)E('O fim não pode ser antes do início.');
 if(!['atestado','inss','falta','licenca'].includes(o.tipo))E('Escolha o tipo.');
 if(isClosed(ymOf(o.ini)))E('O período do início está fechado.');
 if(G('payroll',ymOf(o.ini)))E('A folha de '+mesNome(ymOf(o.ini))+' já foi lançada. Desfaça-a, registre o afastamento e lance de novo.');
 const id=nid('f');await Store.apply([['put','afast',id,{id,empId:o.empId,tipo:o.tipo,ini:o.ini,fim,obs:String(o.obs||'').trim(),por:Me.nome,ts:Date.now()}],aud('Registrou afastamento',id,e.nome+' · '+o.tipo)])}
async function excluirAfast(id){need('dp');const a=G('afast',id);if(!a)return;if(G('payroll',ymOf(a.ini)))E('A folha deste mês já foi lançada. Desfaça-a antes.');await Store.apply([['del','afast',id]])}
const AFAST_N={atestado:'Atestado médico (até 15 dias, pago pela empresa)',inss:'Afastamento previdenciário (INSS a partir do 16º dia)',falta:'Falta injustificada (desconto do dia)',licenca:'Licença não remunerada'};
function eventosESocial(){
 const ev=[],cid=Store.co,def=(k,nome,e,ref,prazo)=>{const id=cid+'_ES_'+k,d=G('obr',id);ev.push({id,k,nome,e,ref,prazo,status:d?'enviado':'pendente',proto:d&&d.proto,atraso:!d&&prazo<today?daysBetween(prazo,today):0})};
 list('emps').forEach(e=>{def('2200_'+e.id,'S-2200 Admissão',e.nome,fmtData(e.adm),addDays(e.adm,-1));if(e.deslig)def('2299_'+e.id,'S-2299 Desligamento',e.nome,fmtData(e.deslig),addDays(e.deslig,10))});
 list('afast').forEach(a=>def('2230_'+a.id,'S-2230 Afastamento temporário',(G('emps',a.empId)||{}).nome||'?',fmtData(a.ini)+(a.fim&&a.fim!==a.ini?' a '+fmtData(a.fim):''),diaUtil(addMonths(ymOf(a.ini),1)+'-15')));
 list('payroll').forEach(p=>{def('1200_'+p.ym,'S-1200 Remuneração do trabalhador','Todos',mesCurto(p.ym),diaUtil(addMonths(p.ym,1)+'-15'));def('1299_'+p.ym,'S-1299 Fechamento dos eventos periódicos','Todos',mesCurto(p.ym),diaUtil(addMonths(p.ym,1)+'-15'))});
 return ev.sort((a,b)=>a.prazo<b.prazo?-1:1);
}
async function enviarESocial(k,proto){need('dp');if(String(proto||'').trim().length<6)E('Informe o recibo do evento (mínimo 6 caracteres).');const id=Store.co+'_ES_'+k;await Store.apply([['put','obr',id,{id,cid:Store.co,k,proto:String(proto).trim(),por:Me.nome,ts:Date.now()}],aud('Enviou evento eSocial',id,proto)])}

/* ---------- importação de XML (NF-e) e OFX ---------- */
function xmlTxt(doc,tag,ctx){const el=(ctx||doc).getElementsByTagName(tag)[0];return el?String(el.textContent||'').trim():''}
function parseNFeXML(txt){
 const doc=new DOMParser().parseFromString(txt,'application/xml');if(doc.getElementsByTagName('parsererror').length)E('O arquivo não é um XML válido.');
 const inf=doc.getElementsByTagName('infNFe')[0];if(!inf)E('Não encontrei uma NF-e neste XML (faltou o grupo infNFe).');
 const g=(t,c)=>xmlTxt(doc,t,c||inf);const emit=inf.getElementsByTagName('emit')[0],dest=inf.getElementsByTagName('dest')[0];if(!emit)E('XML sem o emitente.');
 const chave=digits(inf.getAttribute('Id')||'');const dh=g('dhEmi',inf.getElementsByTagName('ide')[0])||g('dEmi');
 const crt=g('CRT',emit);const eUF=g('UF',emit.getElementsByTagName('enderEmit')[0]||emit);
 const dcnpj=dest?g('CNPJ',dest):'',dcpf=dest?g('CPF',dest):'';
 const itens=Array.from(inf.getElementsByTagName('det')).map(d=>{const p=d.getElementsByTagName('prod')[0],im=d.getElementsByTagName('imposto')[0];const ic=im?im.getElementsByTagName('ICMS')[0]:null;const ig=ic&&ic.children[0]?ic.children[0]:null;const t=x=>ig?xmlTxt(doc,x,ig):'';
  const q=xmlTxt(doc,'qCom',p),v=xmlTxt(doc,'vUnCom',p),vd=xmlTxt(doc,'vDesc',p);
  return{d:xmlTxt(doc,'xProd',p),ncm:xmlTxt(doc,'NCM',p),cfop:xmlTxt(doc,'CFOP',p),cst:t('CST')||t('CSOSN'),q:fmt2(num(q)).replace(/,00$/,''),v:fmt2(num(v)),dsc:fmt2(num(vd)),bc:fmt2(num(t('vBC'))),al:String(num(t('pICMS'))||0).replace('.',','),ic:fmt2(num(t('vICMS'))),mva:String(num(t('pMVAST'))||0).replace('.',','),ai:String(num(t('pICMSST'))||0).replace('.',','),bst:fmt2(num(t('vBCST'))),ist:fmt2(num(t('vICMSST')))}});
 if(!itens.length)E('XML sem itens (det).');
 return{tipo:'nfe',id:'lab',chave,h:{natureza:g('natOp'),data:(dh||'').slice(0,10),serie:g('serie'),numero:g('nNF')},
  e:{nome:g('xNome',emit),cnpj:maskCnpj(g('CNPJ',emit)),uf:eUF,ie:g('IE',emit),regime:(crt==='1'||crt==='2')?'simples':'presumido'},
  d:{nome:dest?g('xNome',dest):'',tipo:dcpf&&!dcnpj?'cpf':'cnpj',doc:dcpf&&!dcnpj?maskCpf(dcpf):maskCnpj(dcnpj),uf:dest?g('UF',dest):'',ind:dest?(g('indIEDest',dest)||'9'):'9',ie:dest?g('IE',dest):''},
  itens,t:{frete:fmt2(num(g('vFrete'))),total:fmt2(num(xmlTxt(doc,'vNF',inf.getElementsByTagName('total')[0]||inf)))}};
}
function xmlExemplo(erro){
 const cfg=CFG()||{nome:'Aurora Tecnologia Comercial Ltda',cnpj:'11.222.333/0001-81',uf:'SP'};const forn=mkCnpj('555666770001');
 const n={e:{uf:'SP',cnpj:forn},h:{data:today,serie:'1',numero:'4821'}};let ch=gerarChave(n);if(erro)ch=ch.slice(0,43)+String((+ch[43]+3)%10);
 const cnpj=erro?trocaDV(forn):forn;
 return `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe${ch}" versao="4.00"><ide><natOp>Venda de mercadoria adquirida de terceiros</natOp><serie>1</serie><nNF>4821</nNF><dhEmi>${today}T10:00:00-03:00</dhEmi></ide><emit><CNPJ>${digits(cnpj)}</CNPJ><xNome>Tecno Importadora Ltda</xNome><enderEmit><UF>SP</UF></enderEmit><IE>244555666777</IE><CRT>3</CRT></emit><dest><CNPJ>${digits(cfg.cnpj)}</CNPJ><xNome>${cfg.nome}</xNome><enderDest><UF>${cfg.uf}</UF></enderDest><indIEDest>1</indIEDest><IE>110042490114</IE></dest><det nItem="1"><prod><xProd>Cabo HDMI 2 m</xProd><NCM>85444200</NCM><CFOP>5102</CFOP><qCom>100</qCom><vUnCom>14.00</vUnCom><vProd>1400.00</vProd></prod><imposto><ICMS><ICMS00><CST>00</CST><vBC>1400.00</vBC><pICMS>18.00</pICMS><vICMS>252.00</vICMS></ICMS00></ICMS></imposto></det><det nItem="2"><prod><xProd>Mouse óptico USB</xProd><NCM>84716053</NCM><CFOP>5102</CFOP><qCom>50</qCom><vUnCom>22.00</vUnCom><vProd>1100.00</vProd></prod><imposto><ICMS><ICMS00><CST>00</CST><vBC>1100.00</vBC><pICMS>18.00</pICMS><vICMS>198.00</vICMS></ICMS00></ICMS></imposto></det><total><ICMSTot><vNF>2500.00</vNF></ICMSTot></total></infNFe></NFe></nfeProc>`;
}
async function importarXMLCompra(txt){
 need('compraCriar');const n=parseNFeXML(txt),cfg=CFG();if(!cfg)E('Cadastre a empresa primeiro.');
 if(digits(n.d.doc)!==digits(cfg.cnpj))E('O destinatário da nota ('+n.d.doc+') não é esta empresa ('+cfg.cnpj+'). Troque de cliente no seletor do topo.');
 if(list('purchases').some(p=>p.nota&&digits(p.nota.chave)===n.chave))E('Esta nota já foi importada (mesma chave de acesso).');
 let f=list('partners').find(p=>digits(p.doc)===digits(n.e.cnpj));
 if(!f){f=await salvarParceiro({papel:'fornecedor',nome:n.e.nome||'Fornecedor '+n.e.cnpj,docTipo:'cnpj',doc:n.e.cnpj,uf:n.e.uf,mun:'',ind:n.e.ie?'1':'9',ie:n.e.ie})}
 const itens=[];for(const it of n.itens){let p=list('products').find(x=>digits(x.ncm)===digits(it.ncm)&&x.desc.toLowerCase()===it.d.toLowerCase())||list('products').find(x=>x.desc.toLowerCase()===it.d.toLowerCase());
  if(!p){p=await salvarProduto({cod:'XML-'+pad(list('products').length+1,3),desc:it.d,ncm:it.ncm,preco:fmt2(num(it.v)*1.35),min:0,un:'un'})}
  itens.push({prodId:p.id,q:num(it.q),v:r2(num(it.v))})}
 const pc=await criarPedido({fornecedorId:f.id,data:n.h.data||today,cond:30,itens});
 const total=r2(itens.reduce((s,i)=>s+i.q*i.v,0)),icms=r2(n.itens.reduce((s,i)=>s+num(i.ic),0)),al=num(n.itens[0].al);
 const c=clone(G('purchases',pc.id));c.nota={numero:n.h.numero,serie:n.h.serie||'1',chave:n.chave,data:n.h.data||today,cnpj:n.e.cnpj,itens,al,icms,total,treino:null,xml:true};c.status='nota';
 await Store.apply([['put','purchases',c.id,c],aud('Importou XML de compra',c.id,f.nome+' · NF '+n.h.numero)]);return c;
}
function parseOFX(txt){
 const tr=[];const re=/<STMTTRN>([\s\S]*?)(?:<\/STMTTRN>|(?=<STMTTRN>)|(?=<\/BANKTRANLIST>))/gi;let m;const tag=(s,t)=>{const r=new RegExp('<'+t+'>\\s*([^<\\r\\n]*)','i').exec(s);return r?r[1].trim():''};
 while((m=re.exec(txt))){const s=m[1],d=tag(s,'DTPOSTED');if(!/^\d{8}/.test(d))continue;const v=Number(tag(s,'TRNAMT').replace(',','.'));if(!isFinite(v))continue;
  tr.push({fit:tag(s,'FITID'),data:d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8),valor:r2(v),hist:(tag(s,'MEMO')||tag(s,'NAME')||'SEM HISTORICO').toUpperCase().slice(0,40)})}
 if(!tr.length)E('Não encontrei transações neste arquivo OFX.');
 const lb=/<LEDGERBAL>[\s\S]*?<BALAMT>\s*([-\d.,]+)/i.exec(txt);return{tr,saldo:lb?r2(Number(lb[1].replace(',','.'))):null};
}
async function importarOFX(b,ym,txt){
 need('conciliar');if(!G('bank',b))E('Escolha a conta bancária.');if(G('extract',extId(b,ym)))E('O extrato de '+mesNome(ym)+' já foi importado.');
 const o=parseOFX(txt),from=ym+'-01',to=endOfMonth(ym),tr=o.tr.filter(t=>t.data>=from&&t.data<=to);if(!tr.length)E('O arquivo não tem transações de '+mesNome(ym)+'. Ele traz '+[...new Set(o.tr.map(t=>ymOf(t.data)))].map(mesCurto).join(', ')+'. Ajuste a competência no topo.');
 const ini=bancoSaldo(b,addDays(from,-1));const linhas=tr.sort((x,y)=>x.data<y.data?-1:1).map(t=>({id:nid('x'),data:t.data,hist:t.hist,valor:t.valor,kind:/TARIFA|TAR\s|PACOTE/.test(t.hist)?'tarifa':/RENDIMENTO|RENDE|APLIC/.test(t.hist)?'rend':'normal',match:null,fit:t.fit}));
 const doc={id:extId(b,ym),banco:b,ym,linhas,saldoInicial:ini,saldoFinal:o.saldo!=null?o.saldo:r2(ini+linhas.reduce((s,l)=>s+l.valor,0)),origem:'ofx'};
 await Store.apply([['put','extract',doc.id,doc],aud('Importou extrato OFX',doc.id,linhas.length+' linha(s)')]);return doc;
}
function ofxExemplo(b,ym){
 const mv=list('bankmoves').filter(m=>m.banco===b&&m.data>=ym+'-01'&&m.data<=endOfMonth(ym)).sort((x,y)=>x.data<y.data?-1:1);const to=endOfMonth(ym);
 const extra=[{data:diaUtil(to,-1),valor:-29.9,hist:'TARIFA PACOTE DE SERVICOS'},{data:diaUtil(to,-2),valor:1250,hist:'PIX RECEBIDO CLIENTE VIDA PLENA'},{data:diaUtil(to,-3),valor:-180,hist:'PAGAMENTO CONTA ENERGIA ELETRICA'}];
 const L=mv.map(m=>({data:m.data,valor:m.valor,hist:m.hist})).concat(extra);const fim=r2(bancoSaldo(b,addDays(ym+'-01',-1))+L.reduce((s,l)=>s+l.valor,0));const d=x=>x.replace(/-/g,'');
 return 'OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>\n'+L.map((l,i)=>'<STMTTRN>\n<TRNTYPE>'+(l.valor<0?'DEBIT':'CREDIT')+'\n<DTPOSTED>'+d(l.data)+'\n<TRNAMT>'+l.valor.toFixed(2)+'\n<FITID>'+(i+1)+'\n<MEMO>'+l.hist+'\n</STMTTRN>').join('\n')+'\n</BANKTRANLIST>\n<LEDGERBAL><BALAMT>'+fim.toFixed(2)+'\n<DTASOF>'+d(to)+'\n</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>';
}
const kwOf=h=>{const w=String(h).toUpperCase().replace(/[^A-Z\s]/g,' ').split(/\s+/).filter(x=>x.length>=4&&!['PAGAMENTO','RECEBIDO','PIX','TED','DOC','COMPRA'].includes(x));return w[0]||null};
function sugerirConta(h,valor){const H=String(h).toUpperCase();const r=list('rules').find(x=>H.includes(x.kw));if(r)return{c:r.conta,aprendida:true};
 if(/ENERGIA|LUZ|AGUA|INTERNET|TELEFON/.test(H))return{c:'5.2.09'};if(/ALUGUEL/.test(H))return{c:'5.2.01'};if(/TARIFA/.test(H))return{c:'5.2.06'};if(/RENDIMENTO|APLIC/.test(H))return{c:'4.3.01'};
 return valor>0?{c:'1.1.02'}:{c:'2.1.01'}}
async function lancarLinhaConta(b,ym,lineId,conta){
 need('conciliar');const ex=clone(G('extract',extId(b,ym)));const ln=ex.linhas.find(l=>l.id===lineId);if(!ln||ln.match)E('Linha já conciliada.');if(!accBy2(conta))E('Escolha a conta contábil.');if(conta==='1.1.01')E('A contrapartida não pode ser o próprio banco.');
 const v=Math.abs(ln.valor),linhas=ln.valor<0?[{c:conta,l:'D',v},{c:'1.1.01',l:'C',v,b}]:[{c:'1.1.01',l:'D',v,b},{c:conta,l:'C',v}];
 const en=entryOps({data:ln.data,hist:'Conforme extrato: '+ln.hist,linhas,origem:{tipo:'concil',ref:ex.id}});const idx=en.e.linhas.findIndex(l=>l.c==='1.1.01'),mvId=en.e.id+'_'+idx;ln.match=mvId;
 const ops=[['put','extract',ex.id,ex],...en.ops];const bm=ops.find(o=>o[1]==='bankmoves'&&o[2]===mvId);if(bm)bm[3].conc=true;
 const kw=kwOf(ln.hist);if(kw&&!list('rules').find(r=>r.kw===kw)){const id=nid('u');ops.push(['put','rules',id,{id,kw,conta}])}
 await Store.apply(ops);
}

/* ---------- caça ao erro: cenários que o sistema planta ---------- */
const CENARIOS=[
 {id:'nf',t:'Nota fiscal com erros no rascunho',d:'O sistema cria um rascunho de NF-e com 3 defeitos. Ache, corrija e autorize (ou envie para revisão se for estagiário).',n:3},
 {id:'compra',t:'Nota de fornecedor com divergência',d:'Uma nota chega com um erro escondido. Faça a conferência de 3 vias e recuse a nota.',n:1},
 {id:'venc',t:'Títulos vencidos',d:'Uma duplicata de cliente e uma guia de imposto vencidas. Dê baixa nas duas pelo Financeiro.',n:2},
 {id:'lanc',t:'Lançamento na conta errada',d:'Um pagamento a fornecedor foi lançado direto em despesa. Estorne o lançamento e refaça corretamente.',n:1},
 {id:'ie',t:'Cliente sem inscrição estadual',d:'Um cliente contribuinte sem IE faz toda nota para ele ser reprovada. Corrija o cadastro.',n:1},
 {id:'cnpj',t:'Cliente com CNPJ inválido',d:'Um cadastro foi digitado com um dígito errado no CNPJ. Nenhuma nota emitida para ele passaria. Corrija em Cadastros.',n:1},
 {id:'dupl',t:'Lançamento em duplicidade',d:'Um mesmo pagamento foi lançado duas vezes. O balancete fecha, mas a despesa está dobrada. Estorne só a cópia e deixe um lançamento válido.',n:1}];
async function plantarCenario(id){
 need('treino');const cfg=CFG();if(!cfg)E('Escolha um cliente com dados (use um cliente de treino).');if(!list('products').length||!list('partners').length)E('Este cliente não tem produtos e parceiros. Carregue os dados de exemplo antes.');
 const S=(Prog.d.scen=Prog.d.scen||{});if(S[id]&&!S[id].fim)E('Este cenário já está plantado. Resolva e verifique, ou desista.');
 const rec={co:Store.co,ts:Date.now(),fim:false};
 if(id==='nf'){const cli=list('partners').find(p=>p.papel!=='fornecedor'&&p.uf!==cfg.uf)||list('partners').find(p=>p.papel!=='fornecedor');const p=list('products')[0];
  const nf=montarVenda({clienteId:cli.id,itens:[{prodId:p.id,q:5}],data:today,cond:30});nf.itens[0].ncm=nf.itens[0].ncm.slice(0,7);nf.itens[0].cfop=nf.d.uf===nf.e.uf?'6102':'5102';nf.t.total=fmt2(num(nf.t.total)+10);
  await Store.apply([['put','nfs',nf.id,nf],aud('Plantou cenário de treino','nf',nf.id)]);rec.ref=nf.id}
 if(id==='compra'){const f=list('partners').find(p=>p.papel!=='cliente'),p=list('products')[0];const pc=await criarPedido({fornecedorId:f.id,data:today,cond:30,itens:[{prodId:p.id,q:50,v:p.custo>0?p.custo:10}]});await simularNota(pc.id,true);rec.ref=pc.id}
 if(id==='venc'){const c=list('partners').find(p=>p.papel!=='fornecedor');const t1=titulo({tipo:'receber',conta:'1.1.02',parceiroId:c.id,desc:'Duplicata de treino (vencida)',valor:1800,venc:addDays(today,-40),emissao:addDays(today,-70),origem:{tipo:'treino'}});
  const t2=titulo({tipo:'pagar',conta:'2.1.03',desc:'Guia de ICMS de treino (vencida)',valor:950,venc:addDays(today,-12),emissao:addDays(today,-30),origem:{tipo:'treino'}});
  const en1=entryOps({data:t1.emissao,hist:'Venda a prazo (cenário de treino)',linhas:[{c:'1.1.02',l:'D',v:1800},{c:'4.1.01',l:'C',v:1800}],origem:{tipo:'treino'}}),en2=entryOps({data:t2.emissao,hist:'ICMS apurado (cenário de treino)',linhas:[{c:'4.2.01',l:'D',v:950},{c:'2.1.03',l:'C',v:950}],origem:{tipo:'treino'}});
  t1.entryId=en1.e.id;t2.entryId=en2.e.id;await Store.apply([...en1.ops,...en2.ops,['put','titles',t1.id,t1],['put','titles',t2.id,t2],aud('Plantou cenário de treino','venc','')]);rec.ref=[t1.id,t2.id]}
 if(id==='lanc'){const en=await lancManual({data:today,hist:'Pagamento ao fornecedor Tecno (lançado errado, cenário de treino)',linhas:[{c:'5.2.09',l:'D',v:2400},{c:'1.1.01',l:'C',v:2400,b:(list('bank')[0]||{}).id}]});rec.ref=en.id}
 if(id==='ie'){const b=clone(list('partners').find(p=>p.papel!=='fornecedor'));const pid=nid('p');Object.assign(b,{id:pid,nome:'Comercial Sem IE Ltda (treino)',doc:mkCnpj('876543210001'),docTipo:'cnpj',ind:'1',ie:'',papel:'cliente'});await Store.apply([['put','partners',pid,b],aud('Plantou cenário de treino','ie',pid)]);rec.ref=pid}
 if(id==='cnpj'){const b=clone(list('partners').find(p=>p.papel!=='fornecedor'));const pid=nid('p');const bom=mkCnpj('765432100001');const ruim=bom.slice(0,-1)+(bom.slice(-1)==='7'?'3':'7');Object.assign(b,{id:pid,nome:'Distribuidora Digitou Errado Ltda (treino)',doc:ruim,docTipo:'cnpj',papel:'cliente'});await Store.apply([['put','partners',pid,b],aud('Plantou cenário de treino','cnpj',pid)]);rec.ref=pid}
 if(id==='dupl'){const L=()=>({data:today,hist:'Pagamento de material de escritório (lançado duas vezes, cenário de treino)',linhas:[{c:'5.2.09',l:'D',v:380},{c:'1.1.01',l:'C',v:380,b:(list('bank')[0]||{}).id}]});const a=await lancManual(L()),b2=await lancManual(L());rec.ref=[a.id,b2.id]}
 S[id]=rec;Prog.save();
}
function verificarCenario(id){
 const r=(Prog.d.scen||{})[id];if(!r)return{ok:false,msg:'Plante o cenário primeiro.'};if(r.co!==Store.co)return{ok:false,msg:'Este cenário foi plantado em outro cliente.'};
 if(id==='nf'){const n=G('nfs',r.ref);if(!n)return{ok:false,msg:'O rascunho foi excluído. Corrija a nota em vez de apagar.'};const e=validarGeral2(n).filter(x=>!x.ok&&x.nivel==='erro');
  if(['autorizada','aguardando'].includes(n.status)&&!e.length)return{ok:true,msg:'Nota corrigida e '+(n.status==='autorizada'?'autorizada':'enviada para aprovação')+'.'};return{ok:false,msg:e.length?'Ainda há '+e.length+' erro(s): '+e.slice(0,3).map(x=>x.t).join('; ')+'.':'A nota está correta, mas ainda não foi enviada ou transmitida.'}}
 if(id==='compra'){const p=G('purchases',r.ref);if(!p)return{ok:false,msg:'O pedido sumiu.'};if(p.status==='pedido'&&!p.nota)return{ok:true,msg:'Nota recusada. Você barrou a divergência antes de entrar no estoque.'};if(p.status==='entrada')return{ok:false,msg:'A nota entrou no estoque com a divergência. Estorne a entrada e recuse a nota.'};return{ok:false,msg:'A nota ainda está esperando conferência.'}}
 if(id==='venc'){const ts=r.ref.map(i=>G('titles',i));const ok=ts.every(t=>t&&t.status==='pago');return ok?{ok:true,msg:'Os dois títulos foram baixados.'}:{ok:false,msg:ts.filter(t=>t&&t.status==='aberto').length+' título(s) ainda em aberto.'}}
 if(id==='lanc'){const e=G('entries',r.ref);if(!e)return{ok:false,msg:'Lançamento não encontrado.'};return e.estornadoPor?{ok:true,msg:'Lançamento estornado. Refaça com D Fornecedores / C Caixa se o título existir.'}:{ok:false,msg:'O lançamento errado ainda está valendo. Estorne-o em Contabilidade, Diário.'}}
 if(id==='cnpj'){const c=G('partners',r.ref);if(!c)return{ok:false,msg:'O cadastro foi apagado. Corrija o CNPJ em vez de excluir.'};return cnpjOk(c.doc)?{ok:true,msg:'CNPJ corrigido e válido pelos dígitos verificadores.'}:{ok:false,msg:'O CNPJ ainda não passa na validação dos dígitos verificadores.'}}
 if(id==='dupl'){const es=r.ref.map(i=>G('entries',i));if(es.some(e=>!e))return{ok:false,msg:'Lançamento não encontrado.'};const vivos=es.filter(e=>!e.estornadoPor);return vivos.length===1?{ok:true,msg:'Sobrou um lançamento válido e a duplicidade foi estornada.'}:vivos.length===2?{ok:false,msg:'Os dois lançamentos ainda valem: a despesa está dobrada.'}:{ok:false,msg:'Você estornou os dois: o pagamento real deixou de estar registrado.'}}
 if(id==='ie'){const c=G('partners',r.ref);if(!c)return{ok:false,msg:'O cadastro foi apagado.'};return(c.ind!=='1'||String(c.ie||'').trim())?{ok:true,msg:'Cadastro corrigido.'}:{ok:false,msg:'O cliente é contribuinte (indicador 1) mas está sem inscrição estadual.'}}
}
const validarGeral2=n=>n.tipo==='nfse'?validarServico(n):validarVenda(n);
async function fecharCenario(id,ok){const S=Prog.d.scen||{};if(S[id]){S[id].fim=true;S[id].ok=!!ok;S[id].fimTs=Date.now();Prog.save()}if(ok)Prog.mark('cenario_'+id)}
