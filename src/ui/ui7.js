/* ===== Emet · interface 7: backup, glossário, ajuda, tour e extras ===== */
function backupCard(){if(Store.mode==='db')return '';
 return `<div class="card stack"><h2>Backup dos meus dados</h2><p class="muted">Seus dados ficam só neste navegador. Se você limpar o histórico ou trocar de computador, eles somem. Exporte um arquivo para guardar ou levar para outro lugar.</p><div class="row">${btn('bk-exp','Exportar meus dados (.json)',{k:'primary'})}<label class="btn" for="bk-in">Importar backup…</label><input id="bk-in" type="file" accept=".json,application/json" data-a="bk-in" hidden></div>${note('Importar substitui tudo o que existe neste navegador (empresas, clientes e progresso de estudo). Exporte antes, se quiser guardar o estado atual.')}</div>`}
A['bk-exp']=()=>act(async()=>{const o=backupExportar(),dl=await cap('downloads');if(!dl)throw new Err('O download não está disponível nesta visualização.');
 await dl.save({filename:'emet-backup-'+today+'.json',data:JSON.stringify(o)});return{msg:'Backup salvo. Guarde o arquivo em um lugar seguro.'}});
A['bk-in']=el=>{const f=el.files&&el.files[0];if(!f)return;if(f.size>20e6){toast('Arquivo grande demais (máximo 20 MB).','err');el.value='';return}
 const r=new FileReader();r.onload=()=>{el.value='';let o,info;try{o=JSON.parse(String(r.result||''));info=backupValidar(o)}catch(e){toast(e&&e.message&&!(e instanceof SyntaxError)?e.message:'Este arquivo não é um backup válido.','err');return}
  UI._bk=o;openModal('Importar backup',`<p>Backup de <b>${info.quando?new Date(info.quando).toLocaleString('pt-BR'):'data desconhecida'}</b> com ${info.empresas} empresa(s).</p><p class="res err"><b>Atenção:</b> isso substitui todos os dados atuais deste navegador. A página será recarregada.</p>`,async()=>{backupImportar(UI._bk);UI._bk=null;setTimeout(()=>location.reload(),200)},{ok:'Substituir meus dados',noFocus:true,msg:'Backup importado.'})};
 r.onerror=()=>toast('Não consegui ler o arquivo.','err');r.readAsText(f)};

/* ---------- glossário ---------- */
const normT=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function glossView(){const G0=UI.gl||(UI.gl={q:''});const q=normT(G0.q).trim();
 const r=GLOSSARIO.filter(g=>!q||normT(g[0]).includes(q)||normT(g[1]).includes(q)||normT(g[2]).includes(q));
 return `<div class="card stack"><h2>Glossário contábil e fiscal</h2><p class="muted">${GLOSSARIO.length} termos do dia a dia do escritório. Também aparecem na busca rápida (Ctrl K).</p><div class="f"><label for="gl-q">Buscar termo</label><input id="gl-q" data-ui="gl.q" value="${esc(G0.q)}" placeholder="CFOP, DAS, partidas dobradas…" autocomplete="off"></div>
 <div id="gl-list">${glList(r)}</div></div>`}
function glList(r){return `${r.length?`<div class="gl">${r.map(g=>`<div class="glr"><div class="row between"><b>${esc(g[0])}</b>${pill(g[2],'acc')}</div><p>${esc(g[1])}</p></div>`).join('')}</div>`:'<p class="empty">Nenhum termo encontrado.</p>'}`}
function glFiltrar(q){const t=normT(q).trim();return GLOSSARIO.filter(g=>!t||normT(g[0]).includes(t)||normT(g[1]).includes(t)||normT(g[2]).includes(t))}
document.addEventListener('input',ev=>{if(ev.target.id!=='gl-q')return;(UI.gl||(UI.gl={})).q=ev.target.value;const L=document.getElementById('gl-list');if(L)L.innerHTML=glList(glFiltrar(ev.target.value))});

/* ---------- ajuda por tela ---------- */
A['help-open']=()=>{const id=UI.mod,h=AJUDA[id]||AJUDA.painel,nome=(MODS.find(m=>m.id===id)||{n:'Ajuda'}).n;
 openModal('Ajuda: '+nome,`<div class="stack"><div><h3>O que esta tela faz</h3><p>${esc(h.o)}</p></div><div><h3>Base legal ou norma</h3><p>${esc(h.b)}</p></div><div><h3>Erro mais comum</h3><p>${esc(h.e)}</p></div>
 <div class="row">${btn('tour-open','Refazer o tour guiado',{k:'sm'})}${btn('help-gloss','Abrir o glossário',{k:'sm'})}</div>
 <p class="muted small">Atalhos: <kbd>Ctrl K</kbd> busca rápida · <kbd>F2</kbd> lançamento manual · <kbd>Esc</kbd> fecha janelas. Conteúdo didático, sem valor de consultoria: confira a legislação vigente.</p></div>`,null,{onSubmit:false,noFocus:true,wide:false})};
A['help-gloss']=()=>{closeModal();go('academia','gloss','ac')};

/* ---------- tour guiado ---------- */
const tourVisto=()=>{try{return localStorage.getItem('emet.tour')==='1'}catch(e){return false}};
const tourFim=()=>{try{localStorage.setItem('emet.tour','1')}catch(e){}};
function tourShow(){const i=UI.tourI||0,s=TOUR[i],n=TOUR.length;
 openModal(s.t,`<p>${esc(s.x)}</p><div class="bar"><i style="width:${(i+1)/n*100}%"></i></div><p class="muted small">Passo ${i+1} de ${n}</p>
 <div class="row">${i>0?btn('tour-prev','Anterior',{k:'sm'}):''}${s.go?btn('tour-go',esc(s.go[1]),{k:'sm',d:{mod:s.go[0]}}):''}${i<n-1?btn('tour-next','Próximo',{k:'primary sm'}):btn('tour-end','Concluir',{k:'primary sm'})}${i<n-1?btn('tour-end','Pular o tour',{k:'sm ghost'}):''}</div>`,null,{onSubmit:false,noFocus:true})}
A['tour-open']=()=>{UI.tourI=0;closeModal();tourShow()};
A['tour-next']=()=>{UI.tourI=Math.min(TOUR.length-1,(UI.tourI||0)+1);tourShow()};
A['tour-prev']=()=>{UI.tourI=Math.max(0,(UI.tourI||0)-1);tourShow()};
A['tour-go']=el=>{tourFim();closeModal();go(el.dataset.mod)};
A['tour-end']=()=>{tourFim();closeModal()};
function tourAuto(){if(UI._tourChk||Me.role==='cliente'||UI.modal)return;UI._tourChk=true;if(tourVisto())return;setTimeout(()=>{if(!UI.modal&&!tourVisto()){UI.tourI=0;tourShow()}},700)}

/* ---------- acessibilidade ---------- */
const PREF_KEY='emet.pref';
function prefGet(){try{return Object.assign({z:1,hc:false},JSON.parse(localStorage.getItem(PREF_KEY)||'{}'))}catch(e){return{z:1,hc:false}}}
function prefApply(){const p=prefGet();document.body.style.zoom=p.z===1?'':String(p.z);document.documentElement.classList.toggle('hc',!!p.hc)}
function prefSet(patch){const p=Object.assign(prefGet(),patch);try{localStorage.setItem(PREF_KEY,JSON.stringify(p))}catch(e){}prefApply()}
A['a11y-open']=()=>{const p=prefGet();openModal('Acessibilidade',`<div class="stack"><div><h3>Tamanho do texto</h3><div class="row">${[[0.9,'A−'],[1,'A'],[1.15,'A+'],[1.3,'A++']].map(([z,l])=>btn('a11y-z',l,{k:'sm'+(p.z===z?' primary':''),d:{z}})).join('')}</div></div>
 <label class="chk"><input type="checkbox" data-a="a11y-hc" ${p.hc?'checked':''}> Alto contraste</label><p class="muted small">Navegue só pelo teclado com Tab e Enter. Ctrl K abre a busca e Esc fecha as janelas.</p></div>`,null,{onSubmit:false,noFocus:true})};
A['a11y-z']=el=>{prefSet({z:+el.dataset.z});A['a11y-open']()};
A['a11y-hc']=el=>prefSet({hc:el.checked});
prefApply();


/* ---------- tabelas por vigência ---------- */
function tabelasView(){return `<div class="card stack"><h2>Tabelas e parâmetros</h2><p class="muted">Cada valor mostra a vigência, a fonte e a data da última revisão feita no sistema. Tabela desatualizada é a causa número um de cálculo errado: confira sempre na norma vigente.</p>
 ${table([{h:'Tabela',f:t=>`<b>${esc(t.nome)}</b><div class="muted small">${esc(t.desc)}</div>`},{h:'Vigência',f:t=>esc(t.vig)},{h:'Fonte',f:t=>esc(t.fonte)},{h:'Revisada em',f:t=>fmtData(t.rev)}],TABELAS)}
 ${note('Os valores são para estudo. Quando a lei mudar, a data de revisão acima mostra se a tabela do sistema ficou para trás.')}</div>`}

/* ---------- calculadoras: IRPF, MEI, Lucro Real ---------- */
const cxS=()=>UI.cx||(UI.cx={irpf:{rend:'',prev:'',dep:'',pensao:'',simpl:'0'},mei:{ativ:'comercio',fat:'',meses:'12'},lr:{lair:'',adic:'',excl:'',prej:'',per:'tri'}});
const cxIn=(l,path,v,h)=>`<div class="f"><label>${l}</label><input class="mono" data-ui="cx.${path}" inputmode="decimal" value="${esc(v)}"${h?` placeholder="${h}"`:''}></div>`;
function calcView(){const X=cxS(),I=X.irpf,M=X.mei,L=X.lr;let ri='',rm='',rl='';
 if(num(I.rend)>0){const r=irpfMensal(num(I.rend),{prev:num(I.prev),dep:num(I.dep),pensao:num(I.pensao),simpl:I.simpl==='1'});
  ri=`<div class="stack">${table([{h:'Passo',f:x=>esc(x[0])},{h:'Valor',n:1,f:x=>x[1]}],[['Rendimentos tributáveis',brl(r.rend)],['Deduções usadas ('+(r.usaS?'desconto simplificado':'deduções legais')+')',brl(r.desc)],['Base de cálculo',brl(r.base)],['Imposto pela tabela progressiva',brl(r.bruto)],['Redução da Lei 15.270/2025',brl(r.red)],['Imposto devido',brl(r.devido)],['Alíquota efetiva sobre o rendimento',pct(r.efetiva)]])}${r.devido>0&&r.devido<10?note('Imposto abaixo de R$ 10,00: não se emite DARF; o valor acumula para o mês seguinte.'):''}${r.devido===0?note('Imposto zero: a redução cobriu o imposto da tabela. Mesmo assim, o rendimento entra na declaração anual.'):''}</div>`}
 if(num(M.fat)>0){const r=meiCalc({ativ:M.ativ,fat:num(M.fat),mesesAno:+M.meses});
  rm=`<div class="stack">${table([{h:'Item',f:x=>esc(x[0])},{h:'Valor',n:1,f:x=>x[1]}],[['Limite proporcional ao período',brl(r.lim)],['Faturamento informado',brl(num(M.fat))],['Excesso',brl(r.exc)+' ('+pct(r.pc)+')'],['DAS mensal (5% do salário mínimo + adicional)',brl(r.das)]])}<p class="res ${r.sit==='ok'?'ok':'warn'}">${esc(r.msg)}</p></div>`}
 if(L.lair!==''||L.adic!==''||L.excl!==''){const r=lalur({lair:L.lair,adic:L.adic,excl:L.excl,prej:L.prej,periodo:L.per});
  rl=`<div class="stack">${table([{h:'LALUR (Parte A, simplificado)',f:x=>esc(x[0])},{h:'Valor',n:1,f:x=>x[1]}],[['Lucro real antes da compensação',brl(r.lrAnt)],['Limite de compensação de prejuízo (30%)',brl(r.lim)],['Prejuízo compensado',brl(r.comp)],['Lucro real',brl(r.lr)],['IRPJ 15%',brl(r.irpj15)],['Adicional de IRPJ 10% (sobre o que passa de '+brl(r.th)+')',brl(r.adicional)],['CSLL 9%',brl(r.csll)],['Total de IRPJ + CSLL',brl(r.total)],['Saldo de prejuízo fiscal a compensar',brl(r.saldoPrej)]])}${note('Simplificação: a CSLL usa a mesma base ajustada. Na prática a base da CSLL tem controle próprio de adições, exclusões e prejuízo (LALUR Parte B).')}</div>`}
 return `<div class="card stack"><h2>IRPF mensal e carnê-leão</h2><p class="muted">Pessoa física que recebe de outra pessoa física ou do exterior recolhe o imposto todo mês pelo carnê-leão. Cálculo com a tabela vigente em 2026 e a redução da Lei 15.270/2025.</p>
 <div class="grid">${cxIn('Rendimentos tributáveis do mês (R$)','irpf.rend',I.rend,'6.000,00')}${cxIn('Previdência oficial (R$)','irpf.prev',I.prev)}${cxIn('Dependentes (quantidade)','irpf.dep',I.dep)}${cxIn('Pensão alimentícia (R$)','irpf.pensao',I.pensao)}</div>
 <label class="chk"><input type="checkbox" data-a="cx-simpl" ${I.simpl==='1'?'checked':''}> Usar desconto simplificado (R$ 607,20) se for mais vantajoso</label>${btn('calc-go','Calcular IRPF',{k:'primary'})}${ri}</div>
 <div class="card stack"><h2>MEI: DAS e limite de faturamento</h2><p class="muted">Veja se o MEI continua no limite e quanto paga de DAS em 2026.</p>
 <div class="grid"><div class="f"><label>Atividade</label><select data-ui="cx.mei.ativ" data-a="calc-go"><option value="comercio"${M.ativ==='comercio'?' selected':''}>Comércio ou indústria</option><option value="servico"${M.ativ==='servico'?' selected':''}>Serviços</option><option value="ambos"${M.ativ==='ambos'?' selected':''}>Comércio e serviços</option></select></div>${cxIn('Faturamento no ano (R$)','mei.fat',M.fat,'90.000,00')}${cxIn('Meses de atividade no ano','mei.meses',M.meses)}</div>${btn('calc-go','Verificar MEI',{k:'primary'})}${rm}</div>
 <div class="card stack"><h2>Lucro Real: LALUR simplificado</h2><p class="muted">Parte do lucro contábil (LAIR), faz adições e exclusões, compensa prejuízo fiscal (limite de 30%) e apura IRPJ e CSLL.</p>
 <div class="grid">${cxIn('Lucro contábil antes do IR (R$)','lr.lair',L.lair,'250.000,00')}${cxIn('Adições (R$)','lr.adic',L.adic,'multas, despesas indedutíveis')}${cxIn('Exclusões (R$)','lr.excl',L.excl)}${cxIn('Prejuízo fiscal acumulado (R$)','lr.prej',L.prej)}<div class="f"><label>Período</label><select data-ui="cx.lr.per" data-a="calc-go"><option value="tri"${L.per==='tri'?' selected':''}>Trimestre (limite R$ 60.000)</option><option value="mes"${L.per==='mes'?' selected':''}>Mês, estimativa (limite R$ 20.000)</option></select></div></div>${btn('calc-go','Apurar',{k:'primary'})}${rl}</div>`}
A['calc-go']=()=>{UI._force=true;render();UI._force=false};
A['cx-simpl']=el=>{cxS().irpf.simpl=el.checked?'1':'0';A['calc-go']()};


/* ---------- progresso, metas e diploma ---------- */
const diaISO=d=>d.toISOString().slice(0,10);
function semanaAtual(){const h=Prog.d.hist||{},hoje=new Date(),dow=(hoje.getDay()+6)%7,out=[];for(let i=6;i>=0;i--){const d=new Date(hoje);d.setDate(hoje.getDate()-i);const k=diaISO(d);out.push({k,l:['dom','seg','ter','qua','qui','sex','sáb'][d.getDay()],t:(h[k]||{}).t||0,c:(h[k]||{}).c||0})}
 const seg=new Date(hoje);seg.setDate(hoje.getDate()-dow);const ini=diaISO(seg);const t=Object.keys(h).filter(k=>k>=ini).reduce((a,k)=>a+h[k].t,0);return{dias:out,semT:t}}
function diplomaStatus(){const tr=TRILHAS.length,lidas=TRILHAS.filter((x,i)=>Prog.d.done['tr:'+i]).length,S=Object.values(Prog.d.stats||{}),t=S.reduce((a,x)=>a+x.t,0),c=S.reduce((a,x)=>a+x.c,0),taxa=t?c/t*100:0;
 return{tr,lidas,t,c,taxa,ok:lidas>=Math.ceil(tr*0.8)&&t>=30&&taxa>=60}}
function progView(){const m=Prog.d.meta||20,W=semanaAtual(),D=diplomaStatus(),mx=Math.max(5,...W.dias.map(d=>d.t)),subj=Object.entries(Prog.d.stats||{}).sort((a,b)=>b[1].t-a[1].t);
 return `<div class="card stack"><h2>Meta da semana</h2><div class="row between"><span>${W.semT} de ${m} questões respondidas nesta semana</span>${pill(W.semT>=m?'meta batida':'em andamento',W.semT>=m?'ok':'warn')}</div><div class="bar"><i style="width:${Math.min(100,W.semT/m*100)}%"></i></div>
 <div class="f"><label for="meta-s">Meta semanal (questões)</label><input id="meta-s" class="mono" inputmode="numeric" value="${m}" data-a="meta-set"></div>
 <div class="hist" role="img" aria-label="Questões respondidas nos últimos 7 dias">${W.dias.map(d=>`<div class="hcol"><div class="hbar" style="height:${Math.round(d.t/mx*80)+2}px" title="${d.t} questões"></div><span class="muted small">${d.l}</span><b class="small">${d.t}</b></div>`).join('')}</div></div>
 <div class="card stack"><h2>Desempenho por matéria</h2>${subj.length?table([{h:'Matéria',f:x=>esc(x[0])},{h:'Respondidas',n:1,f:x=>x[1].t},{h:'Acertos',n:1,f:x=>x[1].c},{h:'Aproveitamento',n:1,f:x=>pct(x[1].t?x[1].c/x[1].t*100:0,0)}],subj):'<p class="empty">Responda quizzes, casos ou o Exame CRC para ver seu desempenho por matéria.</p>'}</div>
 <div class="card stack"><h2>Certificado de estudos</h2><p class="muted">Liberado ao ler 80% das trilhas, responder ao menos 30 questões e manter 60% de aproveitamento. É um registro do seu estudo neste sistema, sem valor acadêmico ou profissional.</p>
 <ul><li>Trilhas lidas: <b>${D.lidas} de ${D.tr}</b></li><li>Questões respondidas: <b>${D.t}</b></li><li>Aproveitamento: <b>${pct(D.taxa,0)}</b></li><li>Dias seguidos com tarefas feitas: <b>${sequenciaDias()}</b></li></ul>${btn('dip-png','Baixar certificado (PNG)',{k:'primary',dis:!D.ok})}${D.ok?'':'<p class="muted small">Ainda não liberado.</p>'}</div>`}
A['meta-set']=el=>{const v=Math.max(1,Math.min(500,parseInt(el.value,10)||20));Prog.d.meta=v;Prog.save();UI._force=true;render();UI._force=false};
A['dip-png']=async()=>{const D=diplomaStatus();if(!D.ok)return toast('Certificado ainda não liberado.','err');
 const c=document.createElement('canvas');c.width=1600;c.height=1130;const g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,1600,1130);g.strokeStyle='#071F40';g.lineWidth=14;g.strokeRect(40,40,1520,1050);g.strokeStyle='#C99A2E';g.lineWidth=4;g.strokeRect(70,70,1460,990);
 g.textAlign='center';g.fillStyle='#071F40';g.font='700 28px "Plus Jakarta Sans",sans-serif';g.fillText('EMET · DESENVOLVIMENTO CONTÁBIL',800,170);
 g.font='700 84px Fraunces,Georgia,serif';g.fillText('Certificado de Estudos',800,330);
 g.fillStyle='#C99A2E';g.fillRect(660,370,280,5);
 g.fillStyle='#1B2A44';g.font='400 32px "Plus Jakarta Sans",sans-serif';g.fillText('Certificamos que',800,470);
 g.fillStyle='#071F40';g.font='700 70px Fraunces,Georgia,serif';g.fillText(String(Me.nome||'Estudante'),800,570);
 g.fillStyle='#1B2A44';g.font='400 30px "Plus Jakarta Sans",sans-serif';g.fillText('concluiu '+D.lidas+' de '+D.tr+' trilhas e respondeu '+D.t+' questões',800,670);g.fillText('com aproveitamento de '+pct(D.taxa,0)+' no sistema de estudos Emet.',800,715);
 g.font='400 24px "Plus Jakarta Sans",sans-serif';g.fillStyle='#4A5A75';g.fillText('Emitido em '+fmtData(diaISO(new Date())),800,860);g.fillText('Registro de estudo para fins didáticos. Sem valor acadêmico ou profissional.',800,990);
 const b=await new Promise(r=>c.toBlob(r,'image/png'));const dl=await cap('downloads');if(!dl)return toast('Download indisponível aqui.','err');try{await dl.save({filename:'certificado-emet.png',data:b})}catch(e){toast('Não foi possível salvar.','err')}};

/* ---------- rotina do dia ---------- */
function rotinaCard(){const role=Me.role;if(!DIA_POOL[role])return '';const L=list('tasks').filter(t=>t.dia===today&&t.resp===role).sort((a,b)=>(a.status==='done')-(b.status==='done')||a.ts-b.ts),
 feitas=L.filter(t=>t.status==='done').length,seq=sequenciaDias(),tudo=L.length&&feitas===L.length;
 const card=t=>{const T=DIA_TPL[String(t.k).slice(4)]||{},auto=!!T.m,done=t.status==='done';
  return `<div class="tcard"><div class="row between">${pill(t.dep,'acc')}${done?pill('feita','ok'):auto?pill('conclui sozinha','warn'):''}</div><b>${esc(t.t)}</b>${done?'':`<ol class="small">${(t.s||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`}
  <div class="row">${done?(auto?'':btn('dia-ok','Reabrir',{k:'sm ghost',d:{id:t.id,s:'todo'}})):`${T.go?btn('dia-ir',T.go[3],{k:'sm'+(auto?' primary':''),d:{m:T.go[0],t:T.go[1],g:T.go[2]}}):''}${auto?'':btn('dia-ok','Concluir',{k:'sm primary',d:{id:t.id,s:'done'}})}`}</div>${!done&&auto?'<p class="muted small">Faça a ação no sistema: a tarefa é concluída automaticamente.</p>':''}</div>`};
 return `<div class="card stack"><div class="row between"><div><h2>Minha rotina de hoje</h2><p class="muted">${esc(ROLES[role])} · ${fmtData(today)}. Faça as ações no sistema e as tarefas se concluem sozinhas; ao concluir uma, a próxima etapa do fluxo aparece aqui. À meia-noite o dia acaba: o que ficou pendente é apagado e entra uma rotina nova.</p></div><div class="row">${pill(seq+' dia'+(seq===1?'':'s')+' seguidos',seq>0?'ok':'warn')}</div></div>
 ${L.length?`<div class="bar"><i style="width:${feitas/L.length*100}%"></i></div><p class="muted small">${feitas} de ${L.length} concluídas</p><div class="stack">${L.map(card).join('')}</div>`:'<p class="empty">Nenhuma tarefa gerada hoje ainda.</p>'}
 <div class="row">${btn('dia-go',L.length?'Atualizar minha rotina':'Começar meu dia',{k:'primary sm'})}${btn('dia-mais3','Gerar novas atividades',{k:'sm primary'})+btn('dia-mais','Só mais uma',{k:'sm'})}</div>${tudo?'<p class="res ok">Rotina concluída. Gere novas atividades ou volte amanhã para uma rotina nova.</p>':''}</div>`}
A['dia-ir']=el=>go(el.dataset.m,el.dataset.t||undefined,el.dataset.g||undefined);
A['dia-go']=()=>act(async()=>{const n=await rotinaDoDia();return{msg:n?n+' tarefa(s) na sua rotina de hoje.':'Sua rotina de hoje já está pronta.'}});
A['dia-mais']=()=>act(async()=>{const t=await maisUmaTarefa(Me.role);return{msg:'Nova atividade: '+t.t}});
A['dia-mais3']=()=>act(async()=>{const L=await maisTarefas(Me.role,3);return{msg:L.length+' novas atividades geradas.'}});
A['dia-ok']=async el=>{try{const p=await moverTarefa(el.dataset.id,el.dataset.s);if(p)toast('Próxima etapa criada: '+p.t)}catch(e){toast(e.message,'err')}};
async function diaAuto(){const k=Store.co+'|'+today;if(UI._diaK===k||!Me.write||!DIA_POOL[Me.role]||!CFG())return;UI._diaK=k;try{const n=await rotinaDoDia();if(n)toast('Sua rotina de hoje está pronta em Departamentos.')}catch(e){}}

/* virada do dia com o sistema aberto: ao passar da meia-noite, recarrega para gerar a rotina nova */
(function(){const hoje=()=>new Date().toLocaleDateString('sv-SE');let avisou=false;
 setInterval(()=>{if(hoje()===today)return;if(UI.modal){if(!avisou){avisou=true;toast('O dia virou. Termine o que está aberto: a rotina nova entra ao recarregar.','err')}return}location.reload()},30000)})();

/* ---------- central de dúvidas ---------- */
const duvSug=['Por onde eu começo?','Como lanço uma nota de compra?','Como faço a conciliação bancária?','Como treino para o Exame de Suficiência do CRC?','Meus dados sumiram. O que houve?'];
function duvTela(){return (MODS.find(m=>m.id===UI.mod)||{n:''}).n}
function duvRes(txt){const r=faqBuscar(txt);
 if(!String(txt||'').trim())return `<p class="muted small">Perguntas frequentes:</p><div class="row wrap">${duvSug.map(q=>`<button type="button" class="btn sm" data-a="duv-sug" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
 if(!r.faq.length&&!r.gloss.length&&!r.ajuda.length)return '<p class="res warn">Não achei uma resposta pronta para isso. Tente outras palavras ou fale com o desenvolvedor pelo botão abaixo.</p>';
 return `${r.faq.map((f,i)=>`<details class="duv"${i===0?' open':''}><summary><b>${esc(f.q)}</b></summary><p>${esc(f.a)}</p></details>`).join('')}
 ${r.gloss.length?`<h3>No glossário</h3>${r.gloss.map(g=>`<div class="glr"><div class="row between"><b>${esc(g[0])}</b>${pill(g[2],'acc')}</div><p>${esc(g[1])}</p></div>`).join('')}`:''}
 ${r.ajuda.length?`<h3>Nas telas do sistema</h3>${r.ajuda.map(x=>`<div class="glr"><b>${esc((MODS.find(m=>m.id===x.k)||{n:x.k}).n)}</b><p>${esc(x.h.o)}</p></div>`).join('')}`:''}`}
A['duv-open']=()=>{openModal('Dúvidas',`<div class="stack"><div class="f"><label for="duv-q">O que você quer saber?</label><input id="duv-q" autocomplete="off" placeholder="Ex.: como fechar o mês, o que é CFOP, dados sumiram" maxlength="200"></div>
 <div id="duv-res" aria-live="polite">${duvRes('')}</div>
 <div class="card stack"><b>Não resolveu?</b><p class="muted small">Fale direto com ${esc(CONTATO.nome)}, o desenvolvedor do Emet (estudante de Sistemas de Informação e Ciências Contábeis). Pode mandar a mensagem a qualquer hora: ele responde assim que puder. Só dúvidas sobre o sistema, por favor.</p>
 <a id="duv-wa" class="btn primary" href="${whatsLink('',duvTela())}" target="_blank" rel="noopener">Chamar no WhatsApp · ${esc(CONTATO.exib)}</a></div></div>`,null,{onSubmit:false,noFocus:true})};
document.addEventListener('input',ev=>{if(ev.target.id!=='duv-q')return;const v=ev.target.value,R=document.getElementById('duv-res'),W=document.getElementById('duv-wa');if(R)R.innerHTML=duvRes(v);if(W)W.href=whatsLink(v,duvTela())});
A['duv-sug']=el=>{const i=document.getElementById('duv-q');if(!i)return;i.value=el.dataset.q;i.dispatchEvent(new Event('input',{bubbles:true}))};

/* conclusão automática das tarefas do dia: confere ao mudar os dados e a cada poucos segundos */
async function diaCheca(){const f=await diaVerificar();(f||[]).forEach(x=>toast('Tarefa concluída: '+x.t.t+(x.p?'. Próxima etapa: '+x.p.t:'')))}
Store.on(()=>{diaCheca()});setInterval(diaCheca,4000);

/* ---------- aprovações: o estagiário envia, quem tem alçada aprova ou reprova ---------- */
const aprovQuando=ts=>new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const aprovDet=a=>{try{return JSON.stringify(a.args.map(_unmark),null,1)}catch(e){return ''}};
const aprovMud=m=>m&&m.length?'<ul class="small">'+m.map(x=>`<li>${esc(x.campo)}: <s>${esc(x.de)}</s> → <b>${esc(x.para)}</b></li>`).join('')+'</ul>':'';
const aprovCamposHtml=a=>aprovCampos(a).map((c,i)=>fld(esc(c.label),'f'+i,c.val,{im:c.num?'decimal':undefined})).join('')||'<p class="muted small">Este pedido não tem campos editáveis; use a observação.</p>';
const aprovVals=(a,v)=>aprovCampos(a).map((c,i)=>v['f'+i]);
function aprovView(){const rev=can('aprovar'),L=list('aprov').sort((x,y)=>y.ts-x.ts),pend=L.filter(a=>a.status==='pendente');
 const ir=a=>{const t=(APROV_META[a.nome]||{}).tela;return t?btn('ap-ir','Ir para a tela',{k:'sm ghost',d:{m:t[0],t:t[1],g:t[2]}}):''};
 if(rev){const hist=L.filter(a=>a.status!=='pendente').slice(0,20);
  return `<div class="card stack"><h2>Aprovações pendentes</h2><p class="muted">O estagiário prepara e envia; aqui você confere. <b>Aprovar</b> executa. <b>Corrigir e aprovar</b> ajusta os dados que ele enviou e avisa o que mudou. <b>Reprovar</b> devolve com o motivo.</p>
  ${pend.length?pend.map(a=>`<div class="tcard"><div class="row between">${pill('aguardando','warn')}<span class="muted small">${esc(a.por.nome)} · ${aprovQuando(a.ts)}</span></div><b>${esc(a.desc)}</b>${a.reenvio?'<p class="small muted">Reenviado após correção.</p>'+aprovMud(a.reenvio.mud):''}${a.erro?`<p class="res err small">Ao tentar executar: ${esc(a.erro)}</p>`:''}<details><summary class="small">Ver detalhes do pedido</summary><pre class="doc small">${esc(aprovDet(a))}</pre></details><div class="row">${btn('ap-ok','Aprovar',{k:'primary sm',d:{id:a.id}})}${btn('ap-fix','Corrigir e aprovar',{k:'sm',d:{id:a.id}})}${btn('ap-no','Reprovar',{k:'sm',d:{id:a.id}})}${ir(a)}</div></div>`).join(''):'<p class="empty">Nada aguardando aprovação.</p>'}</div>
  <div class="card stack"><h2>Últimas decisões</h2><p class="muted small">Errou ou mudou de ideia? Em <b>aprovadas</b> há o botão <b>Voltar atrás</b>: desfaz o efeito e devolve ao estagiário para corrigir.</p>${hist.length?hist.map(a=>`<div class="tcard"><div class="row between">${a.status==='aprovada'?pill('aprovada','ok'):a.status==='desfeita'?pill('desfeita','warn'):pill('reprovada','err')}<span class="muted small">${aprovQuando(a.fim||a.ts)} · ${esc(a.por.nome)}${a.rev?' → '+esc(a.rev.nome):''}</span></div><b>${esc(a.desc)}</b>${a.corrigido?'<p class="small"><b>Corrigido por '+esc(a.corrigido.por)+':</b></p>'+aprovMud(a.corrigido.mud)+(a.corrigido.obs?'<p class="small">'+esc(a.corrigido.obs)+'</p>':''):''}${a.status==='reprovada'?`<p class="small">${esc(a.motivo||'')}</p>`:''}${a.status==='desfeita'?`<p class="small"><b>${esc(a.desfeita.acao)}:</b> ${esc(a.desfeita.motivo)}</p>`:''}<div class="row">${podeDesfazer(a)?btn('ap-undo',APROV_INV[a.nome].t+' (voltar atrás)',{k:'sm',d:{id:a.id}}):''}${ir(a)}</div></div>`).join(''):'<p class="empty">Ainda não há decisões.</p>'}</div>`}
 return `<div class="card stack"><h2>Meus pedidos para aprovação</h2><p class="muted">Tudo o que precisa de alçada vai para cá. Se for reprovado, corrigido ou desfeito, você recebe uma mensagem (botão <b>Mensagens</b> no topo) e pode <b>corrigir e reenviar</b> daqui.</p>
  ${L.length?L.map(a=>`<div class="tcard"><div class="row between">${pill(a.status==='pendente'?'aguardando aprovação':a.status,a.status==='aprovada'?'ok':a.status==='pendente'||a.status==='desfeita'?'warn':'err')}<span class="muted small">${aprovQuando(a.ts)}</span></div><b>${esc(a.desc)}</b>${a.status==='reprovada'?`<p class="res err small"><b>Motivo (${esc((a.rev||{}).nome||'revisor')}):</b> ${esc(a.motivo||'')}</p>`:''}${a.status==='desfeita'?`<p class="res err small"><b>${esc(a.desfeita.por)} voltou atrás:</b> ${esc(a.desfeita.motivo)}</p>`:''}${a.corrigido?'<p class="small"><b>Seu pedido foi corrigido por '+esc(a.corrigido.por)+':</b></p>'+aprovMud(a.corrigido.mud)+(a.corrigido.obs?'<p class="small">'+esc(a.corrigido.obs)+'</p>':''):''}<div class="row">${['reprovada','desfeita'].includes(a.status)?btn('ap-re','Corrigir e reenviar',{k:'primary sm',d:{id:a.id}}):''}${a.status!=='pendente'?btn('ap-x','Dispensar',{k:'sm ghost',d:{id:a.id}}):''}${ir(a)}</div></div>`).join(''):'<p class="empty">Você ainda não enviou nada para aprovação.</p>'}</div>`}
A['ap-ok']=el=>act(()=>aprovarSolic(el.dataset.id),'Aprovado e executado no sistema.');
A['ap-no']=el=>openModal('Reprovar pedido',`<p class="muted">Diga o que está errado e o que o estagiário deve corrigir.</p>${fld('Motivo','motivo','',{})}`,v=>reprovarSolic(el.dataset.id,v.motivo),{ok:'Reprovar',msg:'Reprovado. O estagiário verá o motivo.'});
A['ap-fix']=el=>{const a=G('aprov',el.dataset.id);if(!a)return;openModal('Corrigir e aprovar',`<p class="muted">${esc(a.desc)}</p>${aprovCamposHtml(a)}${fld('Observação para o estagiário (o que você corrigiu e por quê)','obs','',{})}`,v=>corrigirEAprovar(a.id,aprovVals(a,v),v.obs),{ok:'Corrigir e aprovar',msg:'Corrigido e aprovado. O estagiário foi avisado.'})};
A['ap-re']=el=>{const a=G('aprov',el.dataset.id);if(!a)return;openModal('Corrigir e reenviar',`<p class="res err small">${esc(a.motivo||(a.desfeita&&a.desfeita.motivo)||'')}</p>${aprovCamposHtml(a)}${fld('Observação (opcional)','obs','',{})}`,v=>reenviarAprov(a.id,aprovVals(a,v),v.obs),{ok:'Reenviar',msg:'Reenviado para aprovação.'})};
A['ap-undo']=el=>{const a=G('aprov',el.dataset.id);if(!a)return;const I=APROV_INV[a.nome];openModal('Voltar atrás',`<p>${esc(a.desc)}</p><p class="muted small">Ação: <b>${esc(I.t)}</b>. O pedido volta para o estagiário corrigir.</p>${fld('Por que está voltando atrás?','motivo','',{})}`,v=>desfazerAprov(a.id,v.motivo),{ok:'Voltar atrás',msg:'Desfeito. O estagiário foi avisado.'})};
A['ap-ir']=el=>{closeModal();go(el.dataset.m,el.dataset.t,el.dataset.g)};
A['ap-x']=el=>act(()=>dispensarSolic(el.dataset.id),false);

/* ---------- caixa de mensagens de cada perfil ---------- */
const MSG_ROT={estagiario:'Estagiário',analista:'Analista',diretor:'Diretor',contador:'Contador externo'};
function msgsHtml(){const r=Me.role,L=msgsPerfil(r).slice(0,40);
 return `<div class="row">${btn('msg-novo','Nova mensagem',{k:'sm'})}${btn('msg-lidas','Marcar tudo como lido',{k:'sm ghost'})}</div>`+(L.length?L.map(m=>`<div class="tcard${m.lida[r]?'':' unread'}"><div class="row between"><b>${m.lida[r]?'':'● '}${esc(m.titulo)}</b><span class="muted small">${aprovQuando(m.ts)}</span></div><p class="small">${esc(m.texto)}</p><div class="row"><span class="muted small">De ${esc(m.de.nome)}</span>${m.link?btn('msg-ir','Abrir',{k:'sm',d:{id:m.id}}):''}</div></div>`).join(''):'<p class="empty">Nenhuma mensagem ainda. Aqui chegam avisos de pedidos aprovados, corrigidos, devolvidos ou desfeitos.</p>')}
function msgsAbrir(){openModal('Mensagens · '+MSG_ROT[Me.role],msgsHtml(),null,{wide:true,onSubmit:false,noFocus:true})}
A['msg-open']=()=>msgsAbrir();
A['msg-lidas']=async()=>{await lerTodas(Me.role);msgsAbrir()};
A['msg-ir']=async el=>{const m=G('msgs',el.dataset.id);if(!m)return;await lerMsg(m.id,Me.role);closeModal();go(m.link[0],m.link[1],m.link[2])};
A['msg-novo']=()=>openModal('Nova mensagem',sel('Para','para',[['analista','Analista'],['diretor','Diretor'],['estagiario','Estagiário'],['contador','Contador externo'],['todos','Todos']],'analista')+fld('Assunto','titulo','')+fld('Mensagem','texto',''),v=>enviarMsg(v),{ok:'Enviar',msg:'Mensagem enviada.'});
