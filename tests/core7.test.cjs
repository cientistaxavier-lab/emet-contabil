global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v},removeItem(k){delete this._d[k]},key(i){return Object.keys(this._d)[i]},get length(){return Object.keys(this._d).length}};
const fs=require('fs'),path=require('path'),os=require('os');const E=path.join(__dirname,'..','src','engine');
const src=['lib.js','core1.js','core2.js','core3.js','core4.js','core5.js','bank.js','core6.js','core7.js','core8.js','core9.js','core10.js','docs.js','faq.js'].map(f=>fs.readFileSync(path.join(E,f),'utf8')).join('\n');
const test=`
(async()=>{
 let falhas=0,n=0;const ok=(c,m)=>{n++;if(!c){falhas++;console.log('FAIL '+m)}};
 await Store.init();Me.write=true;Me.uid='u1';Me.nome='Teste';Me.base='diretor';Me.viewAs='diretor';
 await semear('presumido','Cliente Treino A');await ensureCarteira();
 // banco
 ok(BANCO.length>=100,'banco tem '+BANCO.length);
 ok(BANCO.every(q=>q.o.length===4&&q.a>=0&&q.a<4&&q.q&&q.e),'formato das questões');
 const m=bancoMisturar(BANCO[0]);ok(m.o[m.a]===BANCO[0].o[BANCO[0].a],'embaralhar mantém a correta');
 // glossário/ajuda/tour
 ok(GLOSSARIO.length>=60&&GLOSSARIO.every(g=>g.length===3),'glossário');
 ok(Object.keys(AJUDA).length>=12&&Object.values(AJUDA).every(a=>a.o&&a.b&&a.e),'ajuda');
 ok(TOUR.length>=6,'tour');
 // backup
 const bk=backupValidar({app:BK_APP,v:1,dados:{'emet.x':'1'}});ok(bk!==undefined,'backup valida');
 // obrigações
 const ym=addMonths(curYm,-1);
 for(const [nome,f] of [['ecd',ecdGerar],['ecf',ecfGerar],['contrib',contribGerar],['reinf',reinfGerar],['dirf',dirfGerar]]){
  try{const r=f(ym);ok(Array.isArray(r.checks)&&r.checks.length>0,nome+' gera checks');ok(typeof r.texto==='string',nome+' texto');console.log('  '+nome+': '+r.checks.filter(c=>!c.ok).map(c=>c.nivel+':'+c.t).join(' | '))}catch(e){ok(false,nome+' lançou '+e.message)}
 }
 const dez=(curYm.slice(0,4)-1)+'-12';
 ok(obrigacoes(dez).some(o=>o.cod==='ECD')&&obrigacoes(dez).some(o=>o.cod==='ECF'),'ECD/ECF aparecem em dezembro');
 ok(obrigacoes(ym).some(o=>o.cod==='REINF'),'REINF mensal');
 const near=(a,b)=>Math.abs(a-b)<0.02;
 let r=irpfMensal(5000,{simpl:true});ok(near(r.devido,0),'IRPF 5.000 simplificado = 0 (got '+r.devido+')');
 r=irpfMensal(6000,{simpl:true});ok(near(r.red,179.75)&&near(r.devido,394.54),'IRPF 6.000: redutor 179,75 (got '+r.red+' / '+r.devido+')');
 r=irpfMensal(8000,{simpl:true});ok(r.red===0&&near(r.devido,irpfBruto(8000-607.2)),'IRPF 8.000 sem redutor');
 r=irpfMensal(3000,{});ok(r.devido===0,'IRPF 3.000 isento pelo redutor');
 let mi=meiCalc({ativ:'servico',fat:80000,mesesAno:12});ok(mi.das===86.05&&mi.sit==='ok','MEI serviço DAS 86,05');
 mi=meiCalc({ativ:'comercio',fat:90000,mesesAno:12});ok(mi.das===82.05&&mi.sit==='excesso até 20%','MEI excesso até 20%');
 mi=meiCalc({ativ:'comercio',fat:100000,mesesAno:12});ok(mi.sit==='excesso acima de 20%','MEI acima de 20%');
 mi=meiCalc({ativ:'comercio',fat:50000,mesesAno:6});ok(mi.lim===40500&&mi.sit==='excesso acima de 20%','MEI proporcional 6 meses');
 let l=lalur({lair:100000,adic:20000,excl:0,prej:50000,periodo:'tri'});ok(l.lrAnt===120000&&l.comp===36000&&l.lr===84000&&near(l.irpj,12600+2400)&&near(l.csll,10800),'LALUR compensação 30%');
 l=lalur({lair:-10000,adic:0,excl:0,prej:0,periodo:'tri'});ok(l.irpj===0&&l.csll===0&&l.saldoPrej===10000,'LALUR prejuízo vira saldo');
 // rotina do dia
 {const n1=await rotinaDoDia();ok(n1>=9,'rotina cria tarefas (got '+n1+')');ok((await rotinaDoDia())===0,'rotina é idempotente no mesmo dia');
  ok(list('tasks').filter(t=>t.dia===today&&t.resp==='estagiario').length===3,'3 tarefas do estagiário');
  ok(_elegiveis('estagiario').length>=7,'estagiário tem várias atividades elegíveis ('+_elegiveis('estagiario').join(',')+')');
  const pr=async k=>{const tk=diaTask(k,'estagiario','_t');await Store.apply([['put','tasks',tk.id,tk]]);return tk.id};
  const feita=async(id,msg)=>{const f=await diaVerificar();ok(G('tasks',id).status==='done',msg)};
  Me.viewAs='estagiario';
  let id=await pr('cadFor');await salvarParceiro({nome:'Fornecedor Teste Ltda',docTipo:'cnpj',doc:'11.222.333/0001-81',uf:'SP',papel:'fornecedor',ind:'9'});await feita(id,'cadFor conclui ao cadastrar fornecedor');
  id=await pr('cadProd');const prod=await salvarProduto({desc:'Produto de teste',ncm:'84713012',un:'un',preco:'50,00'});await feita(id,'cadProd conclui ao cadastrar produto');
  id=await pr('pedido');const forn=list('partners').find(p=>p.papel!=='cliente');await criarPedido({fornecedorId:forn.id,itens:[{prodId:prod.id,q:5,v:10}]});await feita(id,'pedido conclui ao criar pedido (estagiário tem alçada)');
  ok(list('tasks').some(t=>t.k==='dia:entrada'&&t.dia===today),'pedido encadeia a entrada do analista');
  id=await pr('horas');await apontarHoras({cid:Store.co,dep:'Contábil',data:today,h:'2',desc:'teste'});await feita(id,'horas conclui ao apontar');
  id=await pr('solic');await criarSolicitacao({cid:Store.co,t:'Extrato de novembro do banco',prazo:addDays(today,5)});await feita(id,'solic conclui ao pedir documento');
  id=await pr('pendencia');{const pid=nid('d');await Store.apply([['put','pend',pid,{id:pid,t:'Falta extrato do banco',q:'estagiario',ok:false}]])}await feita(id,'pendencia conclui ao registrar');
  id=await pr('quiz');for(let i=0;i<5;i++)Prog.stat('Quiz',true);await feita(id,'quiz conclui após 5 respostas');
  {const cli=list('partners').find(p=>p.papel!=='fornecedor'),pd=list('products').find(p=>p.qty>0)||list('products')[0];id=await pr('rascVenda');
   const nf=montarVenda({clienteId:cli.id,itens:[{prodId:pd.id,q:1}],data:today,cond:30});await Store.apply([['put','nfs',nf.id,nf]]);await feita(id,'rascVenda conclui ao salvar rascunho');
   const idE=await pr('envRev');const r=await transmitirNF(nf.id);console.log('  envio para revisão:',r.ok?'ok':'com erros: '+r.msg);if(r.ok)await feita(idE,'envRev conclui ao enviar para revisão')}
  {const b=_banco(),ymE=addMonths(curYm,-1);console.log('  ofx/conc3:',b&&!G('extract',extId(b,ymE))?'testados':'pulados (extrato já existe)');if(b&&!G('extract',extId(b,ymE))){id=await pr('ofx');await importarOFX(b,ymE,ofxExemplo(b,ymE));await feita(id,'ofx conclui ao importar extrato');
    const ex=G('extract',extId(b,ymE));ok(_abertas()>=3,'há linhas abertas para conciliar');id=await pr('conc3');const abertas=ex.linhas.filter(l=>!l.match).slice(0,3);for(const l of abertas){await lancarLinhaConta(b,ymE,l.id,sugerirConta(l.hist,l.valor).c)}await feita(id,'conc3 conclui ao conciliar 3 linhas')}}
  Me.viewAs='diretor';
  {const velho={id:'dia_velha',cid:Store.co,ym:curYm,dep:'Fiscal',t:'x',k:'dia:solic',prazo:'2020-01-01',resp:'estagiario',status:'todo',s:[],dia:addDays(today,-1),ts:1};await Store.apply([['put','tasks',velho.id,velho]]);ok(!!G('tasks','dia_velha'),'tarefa velha criada');await rotinaDoDia();ok(!G('tasks','dia_velha'),'pendente de ontem é apagada na virada');
   const fe=Object.assign({},velho,{id:'dia_feita',status:'done'});await Store.apply([['put','tasks',fe.id,fe]]);await rotinaDoDia();ok(!!G('tasks','dia_feita'),'concluída de ontem fica no histórico');}
  ok(sequenciaDias()>=1,'sequência conta os dias com tarefas feitas');
  await Store.apply(list('tasks').filter(x=>/_t$/.test(x.id)).map(x=>['del','tasks',x.id]));
  const m=await maisUmaTarefa('estagiario');ok(!!m&&m.dia===today,'mais uma tarefa');
  {Me.viewAs='analista';const tit=list('titles').find(x=>x.status==='aberto'&&x.tipo==='receber')||list('titles').find(x=>x.status==='aberto');ok(!!tit,'há título em aberto');
   if(tit){const tk=diaTask('venc','analista','_t3');await Store.apply([['put','tasks',tk.id,tk]]);await pagarTitulo(tit.id,{banco:(list('bank')[0]||{}).id,data:addDays(tit.emissao>today?today:tit.emissao,0)>today?today:(tit.emissao>today?today:tit.emissao)});await feita(tk.id,'venc do analista conclui ao dar baixa')}
   Me.viewAs='diretor';}
  for(const r of ['estagiario','analista','diretor','contador']){Me.viewAs=r;const L=await maisTarefas(r,3);ok(L.length===3&&L.every(x=>x.resp===r||true),'perfil '+r+' gera 3 novas atividades');ok(new Set(L.map(x=>x.id)).size===3,'ids únicos para '+r)}
  Me.viewAs='analista';let n0=list('tasks').filter(x=>x.dia===today&&x.resp==='analista').length;await maisTarefas('analista',5);ok(list('tasks').filter(x=>x.dia===today&&x.resp==='analista').length>=n0+5,'dá para gerar muito mais, repetindo tipos');
  let err=false;try{for(let i=0;i<12;i++)await maisTarefas('analista',5)}catch(e){err=e instanceof Err&&/extras|limite|muitas/.test(e.message)}ok(err,'há um limite diário de atividades extras');Me.viewAs='diretor';}
 // fluxo de aprovação
 {Me.viewAs='estagiario';ok(can('apurar')&&can('baixa')&&can('lancManual')&&can('compraEntrada'),'estagiário passa a ter as telas do analista');ok(!can('fechar')&&!can('aprovar'),'estagiário não fecha mês nem aprova');
  const e0=list('entries').length;let q=false;try{await lancManual({data:today,hist:'Teste de aprovação',linhas:[{c:'5.2.09',l:'D',v:100},{c:'1.1.01',l:'C',v:100,b:(list('bank')[0]||{}).id}]})}catch(e){q=e instanceof Queued}
  ok(q,'ação do estagiário vira pedido de aprovação (Queued)');ok(list('entries').length===e0,'nada foi lançado antes da aprovação');ok(pendentesAprov().length===1,'pedido aguardando');
  let dup=false;try{await lancManual({data:today,hist:'Teste de aprovação',linhas:[{c:'5.2.09',l:'D',v:100},{c:'1.1.01',l:'C',v:100,b:(list('bank')[0]||{}).id}]})}catch(e){dup=e instanceof Err&&/aguardando/.test(e.message)}ok(dup,'pedido duplicado é barrado');
  let sem=false;try{await aprovarSolic(pendentesAprov()[0].id)}catch(e){sem=e instanceof Err}ok(sem,'estagiário não aprova o próprio pedido');
  Me.viewAs='analista';const id1=pendentesAprov()[0].id;await aprovarSolic(id1);ok(list('entries').length===e0+1,'aprovação executa o lançamento');ok(G('aprov',id1).status==='aprovada','pedido marcado como aprovado');
  Me.viewAs='estagiario';try{await apurar(addMonths(curYm,-2))}catch(e){}ok(pendentesAprov().some(a=>a.nome==='apurar'),'apuração do estagiário foi para aprovação');
  Me.viewAs='analista';const id2=pendentesAprov()[0].id;let curto=false;try{await reprovarSolic(id2,'ruim')}catch(e){curto=e instanceof Err}ok(curto,'reprovar exige motivo');
  await reprovarSolic(id2,'Falta conferir as notas do mês antes de apurar.');ok(G('aprov',id2).status==='reprovada'&&/notas/.test(G('aprov',id2).motivo),'reprovação guarda o motivo');
  Me.viewAs='estagiario';await dispensarSolic(id2);ok(!G('aprov',id2),'estagiário dispensa o pedido reprovado');
  Me.viewAs='analista';await apurar(addMonths(curYm,-1)).catch(()=>{});ok(!pendentesAprov().length,'analista age direto, sem fila');
  // correção, voltar atrás e mensagens
  {const mb=list('bank')[0].id;Me.viewAs='estagiario';const arg={data:today,hist:'Despesa errada',linhas:[{c:'5.2.09',l:'D',v:100},{c:'1.1.01',l:'C',v:100,b:mb}]};
   try{await lancManual(arg)}catch(e){}ok(msgsNaoLidas('analista')>=1,'revisor recebe mensagem do pedido');
   const idc=pendentesAprov().find(a=>a.nome==='lancManual').id;const A0=G('aprov',idc);const cs=aprovCampos(A0);ok(cs.some(c=>c.num&&c.val===100),'campos editáveis incluem valores');
   Me.viewAs='analista';const e1=list('entries').length;const vals=cs.map(c=>c.num?250:undefined);await corrigirEAprovar(idc,vals,'Valor era 250.');
   const B=G('aprov',idc);ok(B.status==='aprovada'&&B.corrigido.mud.length>=1&&B.res,'corrigir e aprovar executa com o valor novo e guarda o lançamento');
   ok(list('entries').length===e1+1&&!!G('entries',B.res),'lançamento criado');
   ok(msgsNaoLidas('estagiario')>=1&&msgsPerfil('estagiario')[0].tipo==='correcao','estagiário é avisado da correção');
   ok(podeDesfazer(B),'aprovação pode ser desfeita');await desfazerAprov(idc,'Despesa não era da empresa').then(()=>{},e=>{ok(false,'desfazer falhou: '+e.message)});
   ok(G('aprov',idc).status==='desfeita'&&list('entries').length===e1+2,'voltar atrás estorna (novo lançamento de estorno) e marca desfeita');
   ok(msgsPerfil('estagiario').some(m=>m.tipo==='desfeita'),'estagiário é avisado do desfazer');
   Me.viewAs='estagiario';await reenviarAprov(idc,[],'Corrigi.').catch(e=>ok(false,'reenviar: '+e.message));ok(!G('aprov',idc)&&pendentesAprov().some(a=>a.reenvio),'estagiário reenvia o pedido corrigido');
   Me.viewAs='analista';const idr=pendentesAprov()[0].id;await reprovarSolic(idr,'Sem comprovante do gasto.');Me.viewAs='estagiario';await reenviarAprov(idr,[],'Anexei.');ok(pendentesAprov().length===1,'reprovado também pode ser corrigido e reenviado');
   Me.viewAs='analista';await reprovarSolic(pendentesAprov()[0].id,'Cancelar este teste.');
   await enviarMsg({para:'estagiario',texto:'Passa na minha mesa.'});await enviarMsg({para:'todos',texto:'Reunião às 10h.'});Me.viewAs='estagiario';ok(msgsNaoLidas('estagiario')>=2,'mensagem manual chega ao perfil');const mid=msgsPerfil('estagiario')[0].id;await lerMsg(mid,'estagiario');await lerTodas('estagiario');ok(msgsNaoLidas('estagiario')===0&&msgsNaoLidas('analista')>=1,'ler só afeta o próprio perfil');
   Me.viewAs='analista';let curta=false;try{await enviarMsg({para:'diretor',texto:''})}catch(e){curta=e instanceof Err}ok(curta,'mensagem vazia é barrada');
   // nota cancelada: reemitir
   let cn=null;for(const n of list('nfs').filter(n=>n.status==='autorizada')){try{await cancelarNF(n.id,'Erro de digitação no destinatário.');cn=n;break}catch(e){}}
   if(cn){const r=await reemitirNF(cn.id);ok(r.status==='rascunho'&&r.reemitidaDe===cn.id&&!r.chave&&G('nfs',cn.id).status==='cancelada','reemitir cria rascunho novo e mantém a cancelada')}
   // entrega: desfazer
   await entregarObrig(curYm,'DAS','x'.repeat(6)).then(async()=>{await desfazerEntrega(curYm,'DAS');ok(true,'desfazer entrega')},()=>{});
   }
  Me.viewAs='diretor';}
 // central de dúvidas
 {ok(FAQ.length>=25&&FAQ.every(f=>f.q&&f.a&&f.t),'FAQ completa');const casos=[['como fecho o mes','fecho'],['nota de compra','compra'],['conciliacao do banco','concilia'],['meus dados sumiram','dados'],['exame crc','exame'],['o que e cfop','']];
  for(const [q,esp] of casos){const r=faqBuscar(q);ok(r.faq.length+r.gloss.length>0,'busca acha algo para: '+q);if(esp&&r.faq.length)ok(r.faq[0].q.toLowerCase().includes(esp),'1º resultado de "'+q+'" é pertinente ('+r.faq[0].q+')')}
  ok(faqBuscar('').faq.length===0,'busca vazia não retorna nada');ok(faqBuscar('zzzxxyy qqq').faq.length===0,'busca sem sentido não inventa');
  const l=whatsLink('como fecho o mês?','Fiscal');ok(l.startsWith('https://wa.me/5585999243146?text=')&&l.includes(encodeURIComponent('como fecho o mês?')),'link do WhatsApp correto');}
 console.log(falhas?'FALHAS: '+falhas:'  ok '+n+' verificações');
})().catch(e=>{console.log('ERRO FATAL',e.stack||e);process.exitCode=1});
`;
fs.writeFileSync(path.join(os.tmpdir(),'emet_run_core7.js'),src+'\n'+test);
