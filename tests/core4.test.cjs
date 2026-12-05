global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}};
const fs=require('fs'),path=require('path'),os=require('os');const E=path.join(__dirname,'..','src','engine');
const src=['lib.js','core1.js','core2.js','core3.js','core4.js','core5.js'].map(f=>fs.readFileSync(path.join(E,f),'utf8')).join('\n');
const test=`
(async()=>{
 await Store.init();Me.write=true;Me.uid='u1';Me.nome='Teste';Me.base='diretor';Me.viewAs='diretor';
 const ok=(c,m)=>console.log((c?'  ok ':'FAIL ')+m);const tw=async(f,m)=>{try{await f();console.log('FAIL '+m+' (deveria falhar)')}catch(e){console.log('  ok bloqueou: '+m+' -> '+e.message.slice(0,70))}};
 await semear('presumido','Cliente Treino A');await ensureCarteira();
 ok(!!G('clients','c0'),'c0 registrado na carteira');
 const c1=await salvarCliente({nome:'Padaria Pão Quente Ltda',cnpj:mkCnpj('456789010001'),uf:'SP',mun:'Santos',regime:'simples',porte:'ME',resp:'Ana',temFolha:true,honorario:'650,00',diaVenc:10,rbt12ini:'300000'});
 ok(Store.co===c1.id&&CFG()&&CFG().nome.startsWith('Padaria'),'workspace novo criado e ativo');
 ok(list('entries').length===0,'workspace novo isolado do c0');
 await tw(()=>salvarCliente({nome:'Outra',cnpj:c1.cnpj,uf:'SP',regime:'simples'}),'CNPJ duplicado');
 await tw(()=>salvarCliente({nome:'Ruim',cnpj:'11.111.111/1111-11',uf:'SP',regime:'simples'}),'CNPJ inválido');
 await Store.switchCo('c0');ok(list('entries').length>=5,'volta ao c0 com dados');
 const ym=addMonths(curYm,-1);const cal=calendario(ym,curYm);ok(cal.length>=8,'calendário '+cal.length+' prazos');ok(cal.some(o=>o.cli.id===c1.id&&o.cod==='PGDASD'),'Simples tem PGDAS-D');
 await entregarObrig(ym,'PGDASD','REC12345678',c1.id);ok(G('obr',c1.id+'_'+ym+'_PGDASD'),'entrega de obrigação de outro cliente');
 const n=await gerarTarefas(ym);ok(n>=8,'tarefas geradas '+n);await tw(()=>gerarTarefas(ym),'gerar tarefas duas vezes');
 const t=list('tasks')[0];await moverTarefa(t.id,'done');ok(G('tasks',t.id).status==='done','mover tarefa');
 const pr=await criarProcesso({tipo:'abertura',nome:'Futura Cliente Ltda'});await toggleEtapa(pr.id||list('legal')[0].id,0);ok(list('legal')[0].etapas[0].ok,'legalização etapa');
 await criarSolicitacao({cid:c1.id,t:'Extrato bancário de outubro',prazo:addDays(today,-3)});const rq=list('reqs')[0];ok(reqSit(rq)==='atrasado','solicitação atrasada');ok(/aguardando desde/.test(lembrete(rq)),'lembrete');
 Me.viewAs='cliente';await enviarSolicitacao(rq.id,'extrato-out.ofx');Me.viewAs='diretor';ok(G('reqs',rq.id).atrasado===true,'cliente envia, marca atraso');await receberSolicitacao(rq.id,true);ok(G('reqs',rq.id).status==='recebido','recebido');
 await gerarHonorarios(ym);ok(G('hon',c1.id+'_'+ym),'honorário gerado');await baixarHonorario(c1.id+'_'+ym,today);ok(G('hon',c1.id+'_'+ym).status==='pago','honorário pago');
 await apontarHoras({cid:c1.id,dep:'Fiscal',data:today,h:'3,5',desc:'x'});const rt=rentabilidade(curYm);ok(rt.find(x=>x.c.id===c1.id).h===3.5,'horas apontadas');
 const pl=planTrib(Object.assign(planDefaults(),{}));ok(pl.out.simples&&pl.out.presumido&&pl.out.real,'planejamento tributário: melhor='+pl.best+' '+Object.entries(pl.out).map(([k,v])=>k+':'+v.total).join(' '));
 Me.viewAs='diretor';
 for(const m of MODELOS){try{const tx=gerarModelo(m.id,'c0',ym);ok(tx.length>100,'modelo '+m.id)}catch(e){console.log('  modelo '+m.id+': '+e.message.slice(0,60))}}
 // DP
 const emp=list('emps')[0];const cf=CFG();
 const fe=calcFerias(emp,{abono:false},cf);ok(fe.liq>0&&Math.abs(fe.bruto-(fe.v+fe.terco))<0.01,'férias calc líquido '+fe.liq);
 const b0=bal('2.1.14');
 await lancarDP('ferias',emp.id,{data:today,ini:addDays(today,10),abono:false});const bl1=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl1.td-bl1.tc)<0.005,'balancete fecha após férias');
 await tw(()=>lancarDP('ferias',emp.id,{data:today,ini:addDays(today,10)}),'férias duplicadas');
 await lancarDP('13a',emp.id,{data:today,ano:String(curYm.slice(0,4))});await lancarDP('13b',emp.id,{data:today,ano:String(curYm.slice(0,4))});
 const bl2=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl2.td-bl2.tc)<0.005,'balancete fecha após 13º');
 const e2=list('emps')[1];const rs=calcResc(e2,{data:today,motivo:'semjusta',aviso:'indenizado',vencidas:0},cf);ok(rs.liq>0&&rs.multa>=0,'rescisão calc liq '+rs.liq+' multa '+rs.multa);
 await lancarDP('resc',e2.id,{data:today,motivo:'semjusta',aviso:'indenizado',vencidas:0});ok(G('emps',e2.id).deslig===today,'desligado');
 const bl3=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl3.td-bl3.tc)<0.005,'balancete fecha após rescisão');
 const ev=list('dpev').find(x=>x.tipo==='resc');await desfazerDP(ev.id);ok(!G('emps',e2.id).deslig,'rescisão desfeita');
 const bl4=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl4.td-bl4.tc)<0.005,'balancete fecha após desfazer');
 const ymf=addMonths(curYm,-1);await registrarAfast({empId:emp.id,tipo:'falta',ini:ymf+'-10',fim:ymf+'-12'});
 const pf=previaFolha(curYm,{});await excluirAfast(list('afast')[0].id);
 const pf0=previaFolha(ymf,{});ok(pf0.ls.length>0,'prévia folha ok');
 ok(eventosESocial().length>=2,'eSocial eventos '+eventosESocial().length);
 // OFX
 const bk=list('bank')[0].id;const oft=ofxExemplo(bk,ym);const po=parseOFX(oft);ok(po.tr.length>=3&&po.saldo!=null,'OFX parse '+po.tr.length+' saldo '+po.saldo);
 const ex=await importarOFX(bk,ym,oft);ok(ex.linhas.length===po.tr.length,'OFX importado');
 const au=await autoCasar(bk,ym);ok(au>0,'auto-casou '+au);
 const sem=G('extract',extId(bk,ym)).linhas.filter(l=>!l.match);ok(sem.length>=1,'sobraram linhas sem par '+sem.length);
 for(const l of sem){await lancarLinhaConta(bk,ym,l.id,sugerirConta(l.hist,l.valor).c==='1.1.02'?'4.1.01':sugerirConta(l.hist,l.valor).c)}
 ok(list('rules').length>=1,'regra aprendida '+list('rules').map(r=>r.kw));
 const rc=resumoConc(bk,ym);ok(rc&&rc.ex,'resumo conc');
 // cenários
 for(const c of CENARIOS){try{await plantarCenario(c.id);const v=verificarCenario(c.id);ok(v&&!v.ok,'cenário '+c.id+' plantado, não resolvido: '+v.msg.slice(0,50))}catch(e){console.log('FAIL cenário '+c.id+': '+e.message)}}
 const bl5=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl5.td-bl5.tc)<0.005,'balancete fecha após cenários');
 const v1=G('purchases',Prog.d.scen.compra.ref);await recusarNota(v1.id);ok(verificarCenario('compra').ok,'cenário compra resolvido');
 await pagarTitulo(Prog.d.scen.venc.ref[0],{banco:bk,data:today,juros:0,desc:0});await pagarTitulo(Prog.d.scen.venc.ref[1],{banco:bk,data:today,juros:0,desc:0});ok(verificarCenario('venc').ok,'cenário venc resolvido');
 await estornarLanc(Prog.d.scen.lanc.ref,'lançamento na conta errada');ok(verificarCenario('lanc').ok,'cenário lanc resolvido');
 const pe=clone(G('partners',Prog.d.scen.ie.ref));pe.ie='123456789012';await Store.apply([['put','partners',pe.id,pe]]);ok(verificarCenario('ie').ok,'cenário ie resolvido');
 
 // --- core5 ---
 await Store.switchCo('c0');
 {const ym=addMonths(curYm,-1);const fx=list('nfs').filter(n=>n.status==='autorizada').length;console.log('  nfs autorizadas c0:',fx,'apur:',!!G('apur',ym),'payroll:',!!G('payroll',ym));
  const txt=efdIcms(ym);const R=validarEfd(txt,ym);console.log(txt.split('\\r\\n').slice(0,6).join('\\n'));R.forEach(r=>console.log((r.ok?'  ok ':'  '+r.nivel.toUpperCase()+' ')+r.t+(r.ok?'':' -> '+r.m)));
  const cur=efdIcms(curYm);validarEfd(cur,curYm).filter(r=>!r.ok).forEach(r=>console.log('  [cur] '+r.nivel+' '+r.t+' -> '+r.m));
  const bad=txt.split('\\r\\n').map(l=>l.startsWith('|9999|')?'|9999|1|':l).join('\\r\\n');ok(validarEfd(bad,ym).some(r=>!r.ok&&/9999/.test(r.t)),'EFD adulterada é pega');
  let done=false;const bad2=txt.split('\\r\\n').map(l=>{if(!done&&l.startsWith('|C190|')){done=true;const a=l.split('|');a[5]='99999,99';return a.join('|')}return l}).join('\\r\\n');ok(validarEfd(bad2,ym).some(r=>!r.ok&&/C190/.test(r.t)),'C190 adulterado é pego');
  await apurar(ym);await lancarFolha(ym);await enviarESocial('1200_'+ym,'REC123456');await enviarESocial('1299_'+ym,'REC654321');const d=dctfWeb(ym);d.checks.forEach(r=>console.log('  dctf '+(r.ok?'ok ':r.nivel+' ')+r.t));console.log(d.texto.slice(0,400));const ef2=efdIcms(ym);validarEfd(ef2,ym).filter(r=>!r.ok).forEach(r=>console.log('  [apur] '+r.nivel+' '+r.t+' -> '+r.m));const pg=pgdasD(ym);console.log('  pgdas',pg.checks.map(c=>c.t+':'+c.ok).join('; '));d.checks.forEach(r=>console.log('  dctf '+(r.ok?'ok ':r.nivel+' ')+r.t));
  console.log('  tipo arq',tipoArquivo({name:'a.xml',size:10}),tamArq(2500000));
  await tw(async()=>tipoArquivo({name:'x.xlsx',size:10}),'xlsx recusado');}
 {
  const sc=Prog.d.scen;const cp=G('partners',sc.cnpj.ref);ok(!cnpjOk(cp.doc),'CNPJ plantado é inválido');const cc=clone(cp);cc.doc=mkCnpj('765432100001');await Store.apply([['put','partners',cc.id,cc]]);ok(verificarCenario('cnpj').ok,'cenário cnpj resolve ao corrigir');
  await estornarLanc(sc.dupl.ref[0],'duplicidade');ok(verificarCenario('dupl').ok,'cenário dupl resolve estornando uma cópia');}
 console.log('FIM');
})().catch(e=>{console.log('ERRO FATAL',e.stack||e)});
`;
fs.writeFileSync(path.join(os.tmpdir(),'emet_run_core4.js'),"global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}};\n"+src+'\n'+test);
