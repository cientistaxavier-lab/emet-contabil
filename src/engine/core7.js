/* ===== Emet · núcleo 7: ECD, ECF, EFD-Contribuições, EFD-Reinf e DIRF (simulados) =====
   Arquivos de estudo: seguem a lógica dos leiautes, não o leiaute oficial completo. */
function periodoAno(ym){const y=ym.slice(0,4);return{y,from:y+'-01-01',to:endOfMonth(ym),meses:Array.from({length:+ym.slice(5)},(_,i)=>y+'-'+pad(i+1,2))}}
const mesesFechados=ms=>ms.filter(m=>isClosed(m)).length;

function ecdGerar(ym){
 const cfg=CFG(),P=periodoAno(ym),C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 const b=balancete(P.from,P.to),bl=balanco(P.to),L=[];
 L.push(ln(['0000','LECD',d8(P.from),d8(P.to),cfg.nome,digits(cfg.cnpj),'SP']));
 L.push(ln(['I010','G','9.00']));
 ACC.forEach(a=>L.push(ln(['I050',d8(P.from),a.c.split('.').length>2?'05':'01',a.c.split('.').length>2?'A':'S',String(a.c.split('.').length),a.c,'',a.n])));
 const es=entriesSorted().filter(e=>e.data>=P.from&&e.data<=P.to);
 es.forEach((e,i)=>{L.push(ln(['I200',String(i+1),d8(e.data),mny(e.linhas.reduce((t,l)=>t+(l.l==='D'?l.v:0),0)),'N']));e.linhas.forEach(l=>L.push(ln(['I250',l.c,'',mny(l.v),l.l,'',e.hist])))});
 b.rows.forEach(r=>L.push(ln(['I155',r.a.c,'',mny(r.d),mny(r.c),mny(Math.abs(r.s)),r.s>=0?(r.a.nat==='D'?'D':'C'):(r.a.nat==='D'?'C':'D')])));
 L.push(ln(['J005',d8(P.from),d8(P.to),'1']));
 L.push(ln(['9999',String(L.length+2)]));
 add(es.length>0,'erro','Há lançamentos no período','Sem partidas no razão não há o que escriturar.');
 add(Math.abs(b.td-b.tc)<0.01,'erro','Balancete fecha (débitos = créditos)','Débitos '+brl(b.td)+' · créditos '+brl(b.tc)+'.');
 add(bl.ok,'erro','Balanço fecha (Ativo = Passivo + PL)','Ativo '+brl(bl.sa)+' · Passivo+PL '+brl(r2(bl.sp+bl.spl))+'.');
 add(es.every(e=>Math.abs(e.linhas.reduce((t,l)=>t+(l.l==='D'?l.v:-l.v),0))<0.005),'erro','Todo lançamento tem partidas dobradas','Um lançamento desbalanceado invalida o Livro Diário.');
 add(cnpjOk(cfg.cnpj),'erro','CNPJ da escrituração válido','Confira o cadastro da empresa.');
 add(mesesFechados(P.meses)===P.meses.length,'aviso','Todos os meses do período estão fechados','Fechados: '+mesesFechados(P.meses)+' de '+P.meses.length+'. Feche antes de assinar o livro.');
 const linhas=[['Lançamentos do Livro Diário',es.length],['Contas com movimento no balancete',b.rows.length],['Total dos débitos',b.td],['Total dos créditos',b.tc],['Ativo',bl.sa],['Passivo + Patrimônio Líquido',r2(bl.sp+bl.spl)]];
 return{linhas,checks:C,texto:L.join('\r\n')};
}

function ecfGerar(ym){
 const cfg=CFG(),P=periodoAno(ym),C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 if(cfg.regime==='simples'){add(false,'erro','Empresa fora do Simples','Optante do Simples não entrega ECF (usa o PGDAS-D e a DEFIS).');return{linhas:[],checks:C,texto:''}}
 const d=dre(P.from,P.to);const apur=P.meses.map(m=>G('apur',m)).filter(Boolean);
 const trims=[3,6,9,12].filter(m=>m<=+ym.slice(5)),ap=m=>G('apur',P.y+'-'+pad(m,2));
 const irpj=r2(apur.reduce((t,a)=>t+a.itens.filter(i=>i.tipo==='IRPJ').reduce((s,i)=>s+i.valor,0),0)),csll=r2(apur.reduce((t,a)=>t+a.itens.filter(i=>i.tipo==='CSLL').reduce((s,i)=>s+i.valor,0),0));
 const linhas=[['Receita bruta do período (DRE)',d.rb],['Receita líquida',d.rl],['Resultado contábil antes do IR',r2(d.res+d.ir)],['IRPJ apurado no período',irpj],['CSLL apurada no período',csll],['Despesa de IR/CSLL no razão',d.ir]];
 add(cnpjOk(cfg.cnpj),'erro','CNPJ válido','Confira o cadastro.');
 add(trims.every(m=>!!ap(m)),'erro','Apuração feita em todos os fechamentos de trimestre','Faltam trimestres: '+(trims.filter(m=>!ap(m)).map(m=>mesCurto(P.y+'-'+pad(m,2))).join(', ')||'nenhum')+'.');
 add(Math.abs(d.ir-r2(irpj+csll))<0.05,'erro','IRPJ + CSLL apurados batem com a despesa no razão','Apurado '+brl(r2(irpj+csll))+' · razão '+brl(d.ir)+'.');
 add(d.rb>0,'aviso','Há receita no período','Sem receita bruta, confira se as notas foram lançadas.');
 add(mesesFechados(P.meses)===P.meses.length,'aviso','Período contábil fechado','A ECF parte da ECD: feche os meses antes.');
 add(G('obr',Store.co+'_'+P.y+'-12_ECD')!==undefined||ym.slice(5)!=='12','aviso','ECD entregue antes da ECF','A ECF é validada contra a ECD.');
 const t=['ECF (SIMULADA) · '+P.y,'Empresa: '+cfg.nome+' · CNPJ '+cfg.cnpj,'',...linhas.map(l=>String(l[0]).padEnd(60)+brl(l[1])),'','Prazo legal: último dia útil de julho do ano seguinte.','','Arquivo de estudo. A ECF real é montada no programa da Receita, importa a ECD e é transmitida com certificado digital.'];
 return{linhas,checks:C,texto:t.join('\r\n')};
}

function contribGerar(ym){
 const cfg=CFG(),C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 if(cfg.regime==='simples'){add(false,'erro','Empresa fora do Simples','No Simples, PIS e COFINS vão dentro do DAS.');return{linhas:[],checks:C,texto:''}}
 const ap=G('apur',ym);add(!!ap,'erro','Apuração do mês feita','Apure em Fiscal, Apuração.');if(!ap)return{linhas:[],checks:C,texto:''};
 const pis=ap.itens.find(i=>i.tipo==='PIS'),cof=ap.itens.find(i=>i.tipo==='COFINS');
 const from=ym+'-01',to=endOfMonth(ym);
 const rb=r2(list('nfs').filter(n=>n.status==='autorizada'&&n.h.data>=from&&n.h.data<=to).reduce((s,n)=>s+num(n.tot&&n.tot.total),0));
 const L=[ln(['0000','006',d8(from),d8(to),cfg.nome,digits(cfg.cnpj)]),ln(['0110','2','1','','']),ln(['M200',mny(pis?pis.valor:0)]),ln(['M210','01',mny(pis?pis.base:0),'0,65',mny(pis?pis.valor:0)]),ln(['M600',mny(cof?cof.valor:0)]),ln(['M610','01',mny(cof?cof.base:0),'3,00',mny(cof?cof.valor:0)])];L.push(ln(['9999',String(L.length+1)]));
 const linhas=[['Base de cálculo (receitas do mês)',pis?pis.base:0],['PIS cumulativo 0,65%',pis?pis.valor:0],['COFINS cumulativa 3%',cof?cof.valor:0],['Receita de notas de saída (conferência)',rb]];
 add(!!pis&&!!cof,'erro','PIS e COFINS apurados','O regime cumulativo (Lucro Presumido) usa 0,65% e 3%.');
 add(!!pis&&Math.abs((pis.base||0)-rb)<0.05,'aviso','Base bate com as notas de saída do mês','Base '+brl(pis?pis.base:0)+' · notas '+brl(rb)+'. Diferença pode ser receita sem nota ou devolução.');
 const tt=ap.titleIds.map(i=>G('titles',i)).filter(Boolean);const tp=tt.find(t=>t.desc&&/PIS/.test(t.desc));
 add(!!tp&&Math.abs(tp.valor-(pis?pis.valor:0))<0.02,'erro','Guia de PIS no financeiro bate com a apuração','Guia: '+(tp?brl(tp.valor):'não encontrada')+'.');
 add(isClosed(ym),'aviso','Mês fechado','Feche o mês antes de transmitir.');
 return{linhas,checks:C,texto:L.join('\r\n')};
}

function reinfGerar(ym){
 const cfg=CFG(),C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 const from=ym+'-01',to=endOfMonth(ym);
 const nfs=list('nfs').filter(n=>n.status==='autorizada'&&n.tipo==='nfse'&&n.h.data>=from&&n.h.data<=to);
 const ret=nfs.filter(n=>n.s&&n.s.ret==='1'),rb=r2(nfs.reduce((s,n)=>s+num(n.tot&&n.tot.total),0));
 const L=[ln(['R-1000',digits(cfg.cnpj),cfg.nome]),...nfs.map(n=>ln(['R-2010',String(n.h.num||n.id),d8(n.h.data),mny(num(n.tot&&n.tot.total))])),ln(['R-2099',ym]),ln(['R-4099',ym])];
 const linhas=[['NFS-e de serviço emitidas no mês',nfs.length],['Valor bruto dos serviços',rb],['NFS-e com retenção na fonte',ret.length]];
 add(cnpjOk(cfg.cnpj),'erro','Contribuinte (R-1000) com CNPJ válido','Confira o cadastro.');
 add(!!G('apur',ym),'aviso','Apuração do mês feita','A EFD-Reinf alimenta a DCTFWeb: apure antes.');
 add(nfs.every(n=>n.h.data&&n.tot),'erro','Toda NFS-e tem data e valor','Nota incompleta gera rejeição no evento R-2010/R-2020.');
 add(isClosed(ym),'aviso','Mês fechado (R-2099 e R-4099 de fechamento)','Sem o fechamento a DCTFWeb não consolida as retenções.');
 return{linhas,checks:C,texto:L.join('\r\n')+'\r\n\r\nArquivo de estudo. Os eventos reais são enviados ao ambiente da EFD-Reinf com certificado digital.'};
}

function dirfGerar(ym){
 const cfg=CFG(),P=periodoAno(ym),C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 const fs=P.meses.map(m=>G('payroll',m)).filter(Boolean);
 const irrf=r2(fs.reduce((t,f)=>t+f.tot.irrf,0)),bruto=r2(fs.reduce((t,f)=>t+(f.tot.bruto||f.tot.proventos||0),0));
 const linhas=[['Meses com folha lançada',fs.length],['Rendimentos do trabalho (bruto)',bruto],['IRRF retido no ano',irrf]];
 add(false,'aviso','DIRF foi extinta','A DIRF deixou de existir a partir dos fatos geradores de 2025: as retenções passam a ir pela EFD-Reinf (série R-4000) e pelo eSocial (S-1210). Este módulo é histórico, para estudar o raciocínio.');
 add(fs.length>0,'erro','Há folha lançada no ano','Sem folha não há rendimento do trabalho a informar.');
 add(fs.length===P.meses.length,'aviso','Todos os meses do ano têm folha','Lançados: '+fs.length+' de '+P.meses.length+'.');
 add(cnpjOk(cfg.cnpj),'erro','CNPJ da fonte pagadora válido','Confira o cadastro.');
 const L=[ln(['DIRF','2025','2024','N','',digits(cfg.cnpj),cfg.nome]),ln(['RTRT','0561',mny(bruto),mny(irrf)]),ln(['FIMDIRF'])];
 return{linhas,checks:C,texto:L.join('\r\n')};
}
