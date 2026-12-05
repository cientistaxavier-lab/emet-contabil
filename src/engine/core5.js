/* ===== Emet · núcleo 5: arquivos do portal, SPED (EFD ICMS/IPI), DCTFWeb e PGDAS-D simulados ===== */
const EXT_TIPO={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',csv:'text/csv',md:'text/markdown',json:'application/json',txt:'text/plain',xml:'text/plain',ofx:'text/plain'};
function tipoArquivo(f){const m=/\.([a-z0-9]+)$/i.exec(f.name||'');const ext=m?m[1].toLowerCase():'';const t=EXT_TIPO[ext];if(!t)E('"'+f.name+'": formato não aceito. Envie PDF, imagem (PNG, JPG), CSV, XML, OFX ou TXT. Planilhas e documentos do Office podem ser salvos como PDF ou CSV.');
 if(f.size<=0)E('"'+f.name+'" está vazio.');if(f.size>15*1024*1024)E('"'+f.name+'" passa de 15 MB.');return t}
async function subirArquivos(ast,files){
 const out=[];for(const f of files){const type=tipoArquivo(f);
  try{const r=await ast.upload(f,{type});out.push({id:r.id,name:String(f.name).slice(0,80),size:r.sizeBytes||f.size,type:r.contentType||type})}
  catch(e){const c=e&&e.code;E(c==='too_large'?'"'+f.name+'" é grande demais.':c==='invalid_request'&&type==='text/plain'?'"'+f.name+'" não está em UTF-8. Abra no editor, salve como UTF-8 ou envie em PDF.':c==='quota_or_state'?'O espaço de arquivos deste portal acabou. Avise o escritório.':c==='rate_limited'?'Muitos envios seguidos. Espere um instante.':c==='not_granted'?'Sem permissão para enviar arquivos.':'Não consegui enviar "'+f.name+'". Tente de novo.')}}
 return out}
const tamArq=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
const arqUrl=id=>'/_blob/'+id;

/* ---------- EFD ICMS/IPI (simulada) ---------- */
const d8=d=>d.slice(8,10)+d.slice(5,7)+d.slice(0,4);
const mny=v=>(Math.round(v*100)/100).toFixed(2).replace('.',',');
const qty=v=>(Math.round(v*100000)/100000).toFixed(5).replace('.',',');
const IBGE={'São Paulo':'3550308','Rio de Janeiro':'3304557','Belo Horizonte':'3106200','Curitiba':'4106902','Campinas':'3509502','Santos':'3548500','Uberlândia':'3170206'};
const ibge=m=>IBGE[m]||'';
const ln=a=>'|'+a.join('|')+'|';
function efdIcms(ym){
 const cfg=CFG(),from=ym+'-01',to=endOfMonth(ym);if(!cfg)E('Sem empresa.');
 const sa=list('nfs').filter(n=>n.tipo!=='nfse'&&['autorizada','cancelada'].includes(n.status)&&n.h.data>=from&&n.h.data<=to).sort((a,b)=>a.h.data<b.h.data?-1:1);
 const en=list('purchases').filter(p=>p.status==='entrada'&&p.nota&&p.entrada.data>=from&&p.entrada.data<=to);
 const part=new Map(),prods=new Map();const addP=(id,nome,doc,uf,ie,mun)=>{if(!part.has(id))part.set(id,{id,nome,doc,uf,ie,mun})};
 const L0=[],C=[];let totDeb=0,totCred=0;
 sa.forEach(n=>{const pid='P'+digits(n.d.doc);addP(pid,n.d.nome,n.d.doc,n.d.uf,n.d.ie,'');
  if(n.status==='cancelada'){C.push(ln(['C100','1','0',pid,'55','02',n.h.serie,n.h.numero,n.chave||'',d8(n.h.data),d8(n.h.data),'','','','','','','','','','','','','','','','','']));return}
  const itens=n.itens,vmerc=r2(itens.reduce((s,i)=>s+num(i.q)*num(i.v),0)),vdesc=r2(itens.reduce((s,i)=>s+num(i.dsc),0)),bc=r2(itens.reduce((s,i)=>s+num(i.bc),0)),ic=r2(itens.reduce((s,i)=>s+num(i.ic),0)),bst=r2(itens.reduce((s,i)=>s+num(i.bst),0)),ist=r2(itens.reduce((s,i)=>s+num(i.ist),0)),fr=num(n.t.frete);
  totDeb=r2(totDeb+ic);
  C.push(ln(['C100','1','0',pid,'55','00',n.h.serie,n.h.numero,n.chave||'',d8(n.h.data),d8(n.h.data),mny(num(n.t.total)),'1',mny(vdesc),'0,00',mny(vmerc),'1',mny(fr),'0,00','0,00',mny(bc),mny(ic),mny(bst),mny(ist),'0,00','0,00','0,00','0,00','0,00']));
  const g={};itens.forEach((i,k)=>{const key=i.cst+'|'+i.cfop+'|'+num(i.al);const o=g[key]||(g[key]={cst:i.cst,cfop:i.cfop,al:num(i.al),op:0,bc:0,ic:0,bst:0,ist:0});o.op=r2(o.op+num(i.q)*num(i.v)-num(i.dsc));o.bc=r2(o.bc+num(i.bc));o.ic=r2(o.ic+num(i.ic));o.bst=r2(o.bst+num(i.bst));o.ist=r2(o.ist+num(i.ist));
   const pr=list('products').find(p=>p.desc===i.d)||{id:'X'+k,desc:i.d,ncm:i.ncm,un:'un'};prods.set(pr.id,pr)});
  const gs=Object.values(g);gs[0].op=r2(gs[0].op+fr+ist);
  gs.forEach(o=>C.push(ln(['C190',o.cst,o.cfop,mny(o.al),mny(o.op),mny(o.bc),mny(o.ic),mny(o.bst),mny(o.ist),'0,00','0,00',''])))});
 en.forEach(p=>{const f=G('partners',p.fornecedorId),pid='P'+digits(f.doc);addP(pid,f.nome,f.doc,f.uf,f.ie,f.mun);const n=p.nota;
  const cr=cfg.regime==='simples'?0:n.icms;totCred=r2(totCred+cr);const bc=n.al>0?n.total:0;
  C.push(ln(['C100','0','1',pid,'55','00',n.serie||'1',n.numero,n.chave,d8(n.data),d8(p.entrada.data),mny(n.total),'1','0,00','0,00',mny(n.total),'1','0,00','0,00','0,00',mny(bc),mny(n.icms),'0,00','0,00','0,00','0,00','0,00','0,00','0,00']));
  C.push(ln(['C190',n.al>0?'000':'090','1102',mny(n.al),mny(n.total),mny(bc),mny(n.icms),'0,00','0,00','0,00','']))});
 // bloco 0
 const mun=ibge(cfg.mun);
 L0.push(ln(['0000','017','0',d8(from),d8(to),cfg.nome,digits(cfg.cnpj),'',cfg.uf,digits(cfg.ie),mun,digits(cfg.im),'','A','1']));
 L0.push(ln(['0001','0']));L0.push(ln(['0005',cfg.nome,'','','','','','','','']));
 part.forEach(p=>L0.push(ln(['0150',p.id,p.nome,'1058',p.doc&&digits(p.doc).length===14?digits(p.doc):'',p.doc&&digits(p.doc).length===11?digits(p.doc):'',digits(p.ie||''),ibge(p.mun||''),'','','','',''])));
 L0.push(ln(['0190','un','Unidade']));
 prods.forEach(p=>L0.push(ln(['0200',p.id,p.desc,'','','un','00',digits(p.ncm),'','','',''])));
 const E0=[];const sld=r2(totDeb-totCred);
 E0.push(ln(['E001','0']),ln(['E100',d8(from),d8(to)]),ln(['E110',mny(totDeb),'0,00','0,00','0,00',mny(totCred),'0,00','0,00','0,00','0,00',mny(Math.max(0,sld)),'0,00',mny(Math.max(0,sld)),mny(Math.max(0,-sld)),'0,00']));
 const cnt=a=>a.length+1;
 const b0=[...L0,ln(['0990',String(cnt(L0))])],blkC=[ln(['C001',C.length?'0':'1']),...C],bcF=[...blkC,ln(['C990',String(cnt(blkC))])],be=[...E0,ln(['E990',String(cnt(E0))])];
 const regs={};[...b0,...bcF,...be].forEach(l=>{const r=l.split('|')[1];regs[r]=(regs[r]||0)+1});
 const b9r=[ln(['9001','0'])];Object.keys(regs).concat(['9001','9900','9990','9999']).filter((v,i,a)=>a.indexOf(v)===i).sort().forEach(r=>{b9r.push(ln(['9900',r,String(r==='9900'?Object.keys(regs).length+4:r==='9001'||r==='9990'||r==='9999'?1:regs[r])]))});
 const b9=[...b9r,ln(['9990',String(b9r.length+2)])];const total=b0.length+bcF.length+be.length+b9.length+1;b9.push(ln(['9999',String(total)]));
 return[...b0,...bcF,...be,...b9].join('\r\n');
}
function validarEfd(txt,ym){
 const R=[],add=(ok,nivel,t,m)=>R.push({ok,nivel,t,m}),cfg=CFG(),L=txt.split(/\r?\n/).filter(Boolean).map(l=>l.split('|').slice(1,-1));
 const reg=r=>L.filter(x=>x[0]===r);
 const z=reg('0000')[0];add(!!z,'erro','Registro 0000 presente','O arquivo precisa começar pelo registro de abertura 0000.');if(!z)return R;
 add(z[3]===d8(ym+'-01')&&z[4]===d8(endOfMonth(ym)),'erro','Período do arquivo igual à competência','O arquivo cobre de '+z[3]+' a '+z[4]+'. A competência escolhida é '+mesNome(ym)+'.');
 add(cnpjOk(z[6]),'erro','CNPJ do declarante válido','CNPJ '+z[6]+' reprovado no dígito verificador.');
 add(!!digits(z[9]),'erro','Inscrição estadual do declarante informada','Sem IE o arquivo é rejeitado pelo PVA.');
 add(!!z[10],'aviso','Código IBGE do município','O município "'+(cfg||{}).mun+'" não está na tabela do sistema. No arquivo real o código IBGE é obrigatório.');
 const parts=new Set(reg('0150').map(x=>x[1]));const c100=reg('C100');
 const faltaP=c100.filter(x=>!parts.has(x[3]));add(!faltaP.length,'erro','Todo participante do C100 existe no 0150','Documento(s) '+faltaP.map(x=>x[7]).join(', ')+' citam participante não cadastrado.');
 const semP=reg('0150').filter(x=>x[4]&&!cnpjOk(x[4]));add(!semP.length,'erro','CNPJ dos participantes válidos',semP.map(x=>x[2]+' ('+x[4]+')').join('; ')+' com dígito inválido.');
 const chv=c100.filter(x=>x[5]==='00'&&(digits(x[8]).length!==44||dvChave(digits(x[8]).slice(0,43))!==digits(x[8])[43]));add(!chv.length,'erro','Chave de acesso das notas válida (44 dígitos, módulo 11)','Nota(s) '+chv.map(x=>x[7]).join(', ')+' com chave inválida.');
 // C100 x C190
 let bad=[],i=0;const flat=L;let cur=null,somas={};flat.forEach(x=>{if(x[0]==='C100'){cur=x;somas[x[7]+'/'+x[1]]=0}else if(x[0]==='C190'&&cur){somas[cur[7]+'/'+cur[1]]+=Number(x[4].replace(',','.'))}});
 c100.filter(x=>x[5]==='00').forEach(x=>{const vd=Number(x[11].replace(',','.')),sm=r2(somas[x[7]+'/'+x[1]]||0);if(Math.abs(vd-sm)>0.02)bad.push(x[7]+' (doc '+mny(vd)+' × C190 '+mny(sm)+')')});
 add(!bad.length,'erro','Valor do documento igual à soma do C190','Divergência em: '+bad.join('; ')+'.');
 // E110
 const e=reg('E110')[0],n2=s=>Number(String(s).replace(',','.'))||0;const deb=r2(c100.filter(x=>x[1]==='1'&&x[5]==='00').reduce((s,x)=>s+n2(x[21]),0)),cr=r2(c100.filter(x=>x[1]==='0').reduce((s,x)=>s+n2(x[21]),0));
 add(!!e&&Math.abs(n2(e[1])-deb)<0.02,'erro','Débitos do E110 = ICMS das saídas','E110 traz '+(e?e[1]:'?')+'; as notas somam '+mny(deb)+'.');
 add(!!e&&Math.abs(n2(e[5])-cr)<0.02,'erro','Créditos do E110 = ICMS das entradas','E110 traz '+(e?e[5]:'?')+'; as notas somam '+mny(cr)+'.');
 const ap=G('apur',ym);const ai=ap&&ap.itens.find(x=>x.tipo==='ICMS');if(ai)add(Math.abs(n2(e[1])-ai.debitos)<0.02,'aviso','E110 bate com a apuração do sistema','Apuração da Emet: débitos '+brl(ai.debitos)+'; arquivo: '+brl(n2(e[1]))+'.');else add(false,'aviso','Apuração do mês feita','Apure os impostos no módulo Fiscal antes de transmitir a EFD.');
 // contagens
 const real={};L.forEach(x=>{real[x[0]]=(real[x[0]]||0)+1});const cont=reg('9900');const dif=cont.filter(x=>x[1]!=='9900'&&(real[x[1]]||0)!==+x[2]);add(!dif.length,'erro','Contagem por registro (9900) correta',dif.map(x=>x[1]+': declarado '+x[2]+', real '+(real[x[1]]||0)).join('; ')+'.');
 const f9=reg('9999')[0];add(!!f9&&+f9[1]===L.length,'erro','Total de linhas (9999) correto','Declarado '+(f9?f9[1]:'?')+', arquivo tem '+L.length+'.');
 add(isClosed(ym),'aviso','Mês fechado antes de gerar','A escrituração deve estar concluída. Feche o mês em Contabilidade, Fechamento.');
 return R;
}

/* ---------- DCTFWeb (simulada) ---------- */
function dctfWeb(ym){
 const cfg=CFG(),f=G('payroll',ym);const C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 if(!f){add(false,'erro','Folha do mês lançada','Lance a folha de '+mesNome(ym)+' antes: a DCTFWeb nasce dos eventos do eSocial.');return{linhas:[],checks:C,texto:''}}
 const T=f.tot,cp=r2(T.inss+T.pat),irrf=T.irrf,total=r2(cp+irrf);
 const linhas=[['Contribuição previdenciária dos segurados (INSS retido)',T.inss],['Contribuição patronal, RAT e terceiros'+(cfg.regime==='simples'?' (Simples: dentro do DAS)':''),T.pat],['Total da contribuição previdenciária',cp],['IRRF sobre rendimentos do trabalho',irrf],['Total a pagar em DARF',total]];
 const es=n=>!!G('obr',Store.co+'_ES_'+n+'_'+ym);
 add(true,'erro','Folha lançada','Folha de '+mesNome(ym)+' no razão.');
 add(es('1200'),'erro','Evento S-1200 (remuneração) enviado no eSocial','A DCTFWeb só tem base se o S-1200 foi enviado. Registre em Folha e pessoas, eSocial.');
 add(es('1299'),'erro','Evento S-1299 (fechamento) enviado','Sem o fechamento dos eventos periódicos a DCTFWeb não é gerada.');
 const tt=f.titleIds.map(i=>G('titles',i)).filter(Boolean),tinss=tt.find(t=>/INSS/.test(t.desc)),tir=tt.find(t=>/IRRF/.test(t.desc));
 add(!!tinss&&Math.abs(tinss.valor-cp)<0.02,'erro','Contribuição bate com o título de INSS do financeiro','DCTFWeb: '+brl(cp)+'; título: '+(tinss?brl(tinss.valor):'não encontrado')+'.');
 add(irrf===0?!tir:(!!tir&&Math.abs(tir.valor-irrf)<0.02),'erro','IRRF bate com o título do financeiro','DCTFWeb: '+brl(irrf)+'; título: '+(tir?brl(tir.valor):'não encontrado')+'.');
 add(tt.every(t=>t.status!=='cancelado'),'aviso','Nenhuma guia cancelada','Há guia cancelada: confirme se a folha foi refeita.');
 const prazo=diaUtil(addMonths(ym,1)+'-15');add(today<=prazo||es('1299'),'aviso','Dentro do prazo de transmissão','Prazo: '+fmtData(prazo)+'.');
 const texto=['DCTFWEB (SIMULADA) · '+mesNome(ym),'Declarante: '+cfg.nome+' · CNPJ '+cfg.cnpj,'',...linhas.map(l=>l[0].padEnd(70)+brl(l[1])),'','Vencimento do DARF: '+fmtData(diaUtil(addMonths(ym,1)+'-20')),'','Arquivo de estudo. A DCTFWeb real é gerada no portal e-CAC a partir do eSocial e do EFD-Reinf.'].join('\n');
 return{linhas,checks:C,texto};
}

/* ---------- PGDAS-D (simulada) ---------- */
function pgdasD(ym){
 const cfg=CFG(),ap=G('apur',ym),C=[],add=(ok,nivel,t,m)=>C.push({ok,nivel,t,m});
 if(cfg.regime!=='simples'){add(false,'erro','Empresa no Simples Nacional','Este cliente está no Lucro Presumido. Use a EFD e a DCTFWeb.');return{linhas:[],checks:C,texto:''}}
 add(!!ap,'erro','Apuração do mês feita','Apure em Fiscal, Apuração antes de gerar a declaração.');if(!ap)return{linhas:[],checks:C,texto:''};
 const das=ap.itens.find(x=>x.tipo==='DAS');const from=ym+'-01',to=endOfMonth(ym);
 const rb=r2(list('nfs').filter(n=>n.status==='autorizada'&&n.h.data>=from&&n.h.data<=to).reduce((s,n)=>s+num(n.tot&&n.tot.total),0));
 add(!!das,'erro','DAS calculado','Sem item DAS na apuração.');
 add(Math.abs(rb-r2((das.partes||[]).reduce((s,p)=>s+p.base,0)))<0.05,'erro','Receita declarada bate com as notas do mês','Notas autorizadas: '+brl(rb)+'. Apuração: '+brl(r2((das.partes||[]).reduce((s,p)=>s+p.base,0)))+'.');
 add(isClosed(ym),'aviso','Mês fechado','Feche o mês antes de transmitir, para a receita não mudar.');
 const linhas=[['Receita bruta do mês (PA '+mesCurto(ym)+')',rb],['RBT12 (receita dos últimos 12 meses)',das.rbt12],...(das.partes||[]).map(p=>['Anexo '+p.anexo+', faixa '+p.faixa+': '+pct(p.ef,4)+' sobre '+brl(p.base),r2(p.base*p.ef/100)]),['DAS a pagar',das.valor]];
 const texto=['PGDAS-D (SIMULADO) · '+mesNome(ym),'Contribuinte: '+cfg.nome+' · CNPJ '+cfg.cnpj,'',...linhas.map(l=>String(l[0]).padEnd(70)+brl(l[1])),'','Vencimento do DAS: '+fmtData(diaUtil(addMonths(ym,1)+'-20')),'','Arquivo de estudo. A declaração real é feita no portal do Simples Nacional.'].join('\n');
 return{linhas,checks:C,texto};
}
