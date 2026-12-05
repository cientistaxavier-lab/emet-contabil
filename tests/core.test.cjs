global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}};
const fs=require('fs'),path=require('path'),os=require('os');const E=path.join(__dirname,'..','src','engine');
const src=['lib.js','core1.js','core2.js','core3.js'].map(f=>fs.readFileSync(path.join(E,f),'utf8')).join('\n');
const test=`
(async()=>{
 await Store.init();
 const ok=(c,m)=>console.log((c?'  ok ':'FAIL ')+m);
 const t0=Date.now();
 await semear(process.argv[2]||'presumido');
 console.log('seed ms',Date.now()-t0,'entries',list('entries').length,'nfs',list('nfs').length,'titles',list('titles').length);
 const bl=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl.td-bl.tc)<0.005,'balancete fecha '+bl.td+' = '+bl.tc);
 const bp=balanco('2999-12-31');ok(bp.ok,'balanço fecha A='+bp.sa+' P+PL='+(r2(bp.sp+bp.spl)));
 const bk=bancoSaldo('b1');ok(Math.abs(bk-bal('1.1.01'))<0.005,'saldo banco '+bk+' = razão 1.1.01 '+bal('1.1.01'));
 const est=list('products').reduce((t,p)=>t+p.qty*p.custo,0);ok(Math.abs(est-bal('1.1.03'))<1,'estoque físico '+r2(est)+' ~ razão '+bal('1.1.03'));
 const cr=list('titles').filter(t=>t.tipo==='receber'&&t.status==='aberto').reduce((t,x)=>t+x.valor,0);ok(Math.abs(cr-bal('1.1.02'))<0.005,'a receber '+r2(cr)+' = clientes '+bal('1.1.02'));
 const cp=list('titles').filter(t=>t.conta==='2.1.01'&&t.status==='aberto').reduce((t,x)=>t+x.valor,0);ok(Math.abs(cp-bal('2.1.01'))<0.005,'a pagar fornecedores '+r2(cp)+' = '+bal('2.1.01'));
 console.log('produtos',list('products').map(p=>p.cod+':'+p.qty+'@'+p.custo).join(' '));
 console.log('nfs',list('nfs').map(n=>(n.tipo||'nfe')+n.h.numero+':'+n.status).join(' '));
 const M0=addMonths(curYm,-1);
 console.log('closeChecks M0',closeChecks(M0).map(c=>(c.ok?'v ':'x ')+c.t).join(' | '));
 Me.viewAs='analista';
 await apurar(M0);ok(!!G('apur',M0),'apurou '+M0+' '+JSON.stringify(G('apur',M0).itens.map(i=>i.tipo+':'+i.valor)));
 await lancarFolha(M0,{});ok(!!G('payroll',M0),'folha lançada tot '+JSON.stringify(G('payroll',M0).tot));
 await lancarDepr(M0);ok(!!G('depr',M0),'depreciação '+G('depr',M0).total);
 await gerarExtrato('b1',M0);let r=resumoConc('b1',M0);console.log('extrato linhas',r.ex.linhas.map(l=>l.kind+':'+l.valor).join(' '),'pend',r.pend.map(m=>m.valor).join(','));
 console.log('auto casadas',await autoCasar('b1',M0));
 for(const l of G('extract','b1_'+M0).linhas.filter(l=>!l.match))await lancarLinhaExtrato('b1',M0,l.id);
 r=resumoConc('b1',M0);console.log('resumo conc: abertas',r.abertas.length,'ajust',r.ajust,'razão',r.razao,'ok',r.ok);
 await concluirConc('b1',M0);ok(!!G('concils','b1_'+M0),'conciliação concluída');
 let ck=closeChecks(M0).filter(c=>!c.ok);console.log('pendentes p/ fechar:',ck.map(c=>c.t));
 // aprovar nota na fila como diretor
 Me.viewAs='diretor';const q=list('nfs').find(n=>n.status==='aguardando');console.log('fila',q&&q.h.numero,q&&q.motivoFila);
 const rr=await transmitirNF(q.id);console.log('aprovação',rr.ok,rr.msg);
 // reapurar porque nova nota entrou no mês
 console.log('apurar já feita; nota nova no mês -> desfaz e refaz');
 await desfazerApuracao(M0);await apurar(M0);
 ck=closeChecks(M0).filter(c=>!c.ok);console.log('pendentes p/ fechar:',ck.map(c=>c.t));
 await fecharPeriodo(M0);ok(isClosed(M0),'mês fechado');
 try{await lancManual({data:M0+'-15',hist:'teste em período fechado',linhas:[{c:'5.2.09',l:'D',v:10},{c:'1.1.01',l:'C',v:10,b:'b1'}]});ok(false,'deveria bloquear')}catch(e){ok(e instanceof Err,'bloqueou período fechado: '+e.message.slice(0,60))}
 try{await reabrirPeriodo(M0,'curto');ok(false,'x')}catch(e){ok(e instanceof Err,'reabrir exige motivo')}
 const bl2=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl2.td-bl2.tc)<0.005,'balancete final fecha');
 const d=dre(M0+'-01',endOfMonth(M0));console.log('DRE M0',JSON.stringify(d));
 // compra: fluxo com erro
 Me.viewAs='analista';const pend=list('purchases').find(p=>p.status==='pedido');await simularNota(pend.id,true);const pc=G('purchases',pend.id);console.log('nota com erro treino=',pc.nota.treino);
 const rc=Object.fromEntries(pc.nota.itens.map(i=>[i.prodId,i.q]));const cf=conferirCompra(pc,rc).filter(x=>!x.ok);console.log('divergências',cf.map(x=>x.t));
 try{await darEntrada(pend.id,rc);console.log(pc.nota.treino==='cnpj'||1?'entrada bloqueada? NÃO':'');}catch(e){ok(e instanceof Err,'entrada bloqueada: '+e.message.slice(0,70))}
 // cancelamento
 const nfA=list('nfs').find(n=>n.status==='autorizada'&&ymOf(n.h.data)===curYm);
 Me.viewAs='analista';await cancelarNF(nfA.id,'Cliente desistiu da compra antes da entrega');ok(G('nfs',nfA.id).status==='cancelada','NF cancelada '+nfA.h.numero);
 console.log('produtos pós-cancel',list('products').map(p=>p.cod+':'+p.qty+'@'+p.custo).join(' '));
 const bl3=balancete('2000-01-01','2999-12-31');ok(Math.abs(bl3.td-bl3.tc)<0.005,'balancete fecha após cancelamento');
 const est2=list('products').reduce((t,p)=>t+p.qty*p.custo,0);ok(Math.abs(est2-bal('1.1.03'))<1,'estoque físico = razão após cancelamento '+r2(est2)+' / '+bal('1.1.03'));
 console.log('AUDITORIA',auditoria().map(a=>a.sev+': '+a.t).join('\\n  '));
 console.log('obrig',obrigacoes(M0).map(o=>o.cod+':'+o.status+(o.atraso?'(atraso '+o.atraso+')':'')).join(' '));
 Store.flush();
})().catch(e=>{console.error('ERRO',e.message,e.stack&&e.stack.split('\\n')[1]);process.exit(1)});
`;
fs.writeFileSync(path.join(os.tmpdir(),'emet_run_core.js'),src+'\n'+test);
