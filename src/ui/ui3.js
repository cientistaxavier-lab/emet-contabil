/* ===== Emet · interface 3: fiscal, folha, gestão, academia, eventos e boot ===== */

/* ---------- fiscal ---------- */
VIEWS.fiscal=function(){
 const cfg=CFG();if(!cfg)return head('Fiscal')+noCo();
 const items=[['apur','Apuração'],['obrig','Obrigações'],['sped','SPED e declarações'],['livro','Livros de entrada e saída'],['calc','Calculadora de ICMS']];const t=curTab('fi2','apur',items);let b='';
 if(t==='apur'){const a=G('apur',UI.ym);
  b=`<div class="card stack"><div class="head"><div><h2>${cfg.regime==='simples'?'Simples Nacional':'Lucro Presumido'} · ${mesNome(UI.ym)}</h2><p class="muted">${a?pill('apurado','ok')+' por '+esc(a.por):'Ainda não apurado.'}</p></div>${a?btn('ap-des','Desfazer apuração',{perm:'apurar'}):btn('ap-do','Apurar impostos',{k:'primary',perm:'apurar'})}</div>
  ${a?table([{h:'Tributo',f:i=>`<b>${esc(i.tipo)}</b><br><span class="muted small">${esc(i.desc)}</span>`},{h:'Memória de cálculo',f:i=>i.tipo==='DAS'?i.partes.map(p=>`Anexo ${p.anexo}, faixa ${p.faixa}: base ${money(p.base)} × ${pct(p.ef,4)} efetiva`).join('<br>')+`<br><span class="muted small">RBT12 ${money(i.rbt12)}${i.anualizada?' (anualizada)':''}</span>`:i.tipo==='ICMS'?`Débitos ${money(i.debitos)} − créditos ${money(i.compensado)} compensados${i.saldoCredor?`<br><span class="muted small">Saldo credor ${money(i.saldoCredor)}</span>`:''}`:i.base!=null?`Base ${money(i.base)}${i.aliq?' × '+i.aliq+'%':''}`:'–'},{h:'A pagar',n:1,f:i=>money(i.valor)}],a.itens)+note('As guias viraram títulos a pagar no Financeiro. A despesa foi provisionada no razão.'):`<p class="muted">${cfg.regime==='simples'?'O DAS é calculado pela receita bruta dos últimos 12 meses (RBT12), pela faixa do anexo e pela alíquota efetiva: (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12.':'ICMS: débitos das notas menos créditos das compras. PIS 0,65% e COFINS 3% (cumulativo). ISS das NFS-e. IRPJ e CSLL no fim do trimestre sobre a base presumida.'}</p>`}</div>`}
 if(t==='sped')b=spedView();
 if(t==='obrig'){const ms=[];for(let m=firstMonth()||curYm;m<=curYm;m=addMonths(m,1))ms.push(m);const rows=ms.reverse().flatMap(m=>obrigacoes(m));
  b=`<div class="card stack">${table([{h:'Competência',f:o=>mesCurto(o.ym)},{h:'Obrigação',f:o=>esc(o.nome)},{h:'Responsável',f:o=>esc(o.resp)},{h:'Prazo',f:o=>fmtData(o.venc)},{h:'Situação',f:o=>o.status==='entregue'?pill('entregue','ok')+`<br><span class="muted small mono">${esc(o.proto)}</span>`:o.atraso?pill('atrasada '+o.atraso+' d','err'):pill('pendente','warn')},{h:'',f:o=>o.status==='pendente'?btn('ob-do','Registrar entrega',{k:'sm',perm:'obrig',d:{ym:o.ym,c:o.cod}}):''}],rows,{empty:'Sem obrigações.'})}${note('Atraso gera multa mínima, mesmo sem imposto a pagar. O protocolo é o recibo do órgão e prova a entrega.')}</div>`}
 if(t==='livro'){const from=UI.ym+'-01',to=endOfMonth(UI.ym);
  const sa=list('nfs').filter(n=>n.status==='autorizada'&&n.h.data>=from&&n.h.data<=to),en=list('purchases').filter(p=>p.status==='entrada'&&p.entrada.data>=from&&p.entrada.data<=to);
  b=`<div class="card stack"><h3>Saídas</h3>${table([{h:'Nota',f:n=>(n.tipo==='nfse'?'NFS-e ':'NF-e ')+esc(n.h.numero)},{h:'Cliente',f:n=>esc(n.d.nome)},{h:'Valor',n:1,f:n=>money(n.tipo==='nfse'?num(n.s.valor):num(n.t.total))},{h:'ICMS / ISS',n:1,f:n=>money(n.tipo==='nfse'?n.tot.imp:n.tot.icms)}],sa,{empty:'Sem saídas.'})}<h3>Entradas</h3>${table([{h:'Pedido',f:p=>esc(p.num)},{h:'Fornecedor',f:p=>esc(G('partners',p.fornecedorId).nome)},{h:'ICMS creditado',n:1,f:p=>money(p.entrada.credito)}],en,{empty:'Sem entradas.'})}<div class="row">${btn('csv','Exportar saídas (CSV)',{k:'sm',d:{w:'notas'}})}</div></div>`}
 if(t==='calc')b=`<div class="card stack"><h2>Quanto de ICMS entre dois estados?</h2><div class="grid">${sel('Origem','co',UFOPT.slice(1),UI.mf.co||cfg.uf,{})}${sel('Destino','cd',UFOPT.slice(1),UI.mf.cd||'MG',{})}</div><button type="button" class="btn" data-a="calc-uf">Calcular</button><div id="calcres">${UI.mf.res||''}</div>${note('Regra geral: 12% entre Sul/Sudeste (exceto ES) e demais, 7% do Sul/Sudeste para Norte, Nordeste, Centro-Oeste e ES; 4% para importados. Venda a não contribuinte de outro estado tem DIFAL. Confirme na legislação vigente.')}</div>`;
 return head('Fiscal','Apuração, obrigações acessórias e livros.')+tabs('fi2',items,t)+b;
};
A['ap-do']=()=>act(async()=>{const a=await apurar(UI.ym);return{msg:'Impostos apurados. As guias estão em Financeiro.'}});
A['ap-des']=()=>confirmar('Desfazer a apuração','Estorna as provisões e cancela as guias geradas (desde que nenhuma esteja paga).',()=>desfazerApuracao(UI.ym),'Desfazer');
A['ob-do']=el=>openModal('Registrar entrega',fld('Recibo ou protocolo','proto','',{m:1}),v=>entregarObrig(el.dataset.ym,el.dataset.c,v.proto),{ok:'Registrar',msg:'Entrega registrada.'});
A['calc-uf']=()=>{const o=$('#m-co')?$('#m-co').value:'',d=$('#m-cd')?$('#m-cd').value:'';const co=$$$('select[name=co]')[0].value,cd=$$$('select[name=cd]')[0].value;UI.mf.co=co;UI.mf.cd=cd;const al=co===cd?18:aliqInter(co,cd);UI.mf.res=`<p class="res ok"><b>${co} → ${cd}: ${co===cd?'operação interna, alíquota modelo 18%':al+'% de ICMS interestadual'}</b></p>`;render()};

/* ---------- folha ---------- */
VIEWS.folha=function(){
 const cfg=CFG();if(!cfg)return head('Folha e pessoas')+noCo();
 const items=[['func','Funcionários'],['proc','Processar folha'],['dp','Férias, 13º e rescisão'],['afast','Afastamentos'],['esoc','eSocial'],['calc','Calculadora INSS e IRRF']];const t=curTab('fo','func',items);let b='';
 if(t==='func')b=`<div class="card stack"><div class="head"><p class="muted">Salário mínimo nacional 2026: R$ 1.621,00.</p>${btn('fu-new','Admitir',{k:'primary',perm:'cadastro'})}</div>${table([{h:'Nome',f:e=>`<b>${esc(e.nome)}</b><br><span class="muted small">${esc(e.cargo)}</span>`},{h:'CPF',f:e=>`<span class="mono small">${esc(e.cpf)}</span>`},{h:'Admissão',f:e=>fmtData(e.adm)},{h:'Dep.',n:1,f:e=>e.dep},{h:'Salário',n:1,f:e=>money(e.salario)},{h:'',f:e=>btn('fu-edit','Editar',{k:'sm',perm:'cadastro',d:{id:e.id}})}],list('emps'),{empty:'Nenhum funcionário.'})}</div>`;
 if(t==='proc'){const f=G('payroll',UI.ym),P=previaFolha(UI.ym,Object.fromEntries(Object.entries(UI.fo.he).map(([k,v])=>[k,num(v)])));
  b=`<div class="card stack"><div class="head"><div><h2>Folha de ${mesNome(UI.ym)}</h2><p class="muted">${f?pill('lançada','ok')+' por '+esc(f.por):'Prévia: nada foi lançado ainda.'}</p></div>${f?btn('fl-des','Desfazer folha',{perm:'folha'}):btn('fl-do','Lançar folha',{k:'primary',perm:'folha',dis:!P.ls.length})}</div>
  ${table([{h:'Funcionário',f:l=>esc(l.nome)},{h:'Extras (R$)',n:1,f:l=>f?money(l.he):`<input class="mono sm-in" data-ui="fo.he.${l.empId}" inputmode="decimal" value="${esc(UI.fo.he[l.empId]||'')}" aria-label="Horas extras">`},{h:'Bruto',n:1,f:l=>money(l.b)},{h:'INSS',n:1,f:l=>money(l.inss)},{h:'IRRF',n:1,f:l=>money(l.irrf)},{h:'Líquido',n:1,f:l=>money(l.liq)},{h:'FGTS',n:1,f:l=>money(l.fgts)},{h:'Patronal',n:1,f:l=>money(l.pat)}],P.ls,{empty:'Sem funcionários ativos.',foot:`<tr><th colspan="2">Totais</th><th class="n">${money(P.tot.b)}</th><th class="n">${money(P.tot.inss)}</th><th class="n">${money(P.tot.irrf)}</th><th class="n">${money(P.tot.liq)}</th><th class="n">${money(P.tot.fgts)}</th><th class="n">${money(P.tot.pat)}</th></tr>`})}
  ${note('Lançamentos: salários a pagar, INSS e IRRF a recolher, FGTS, encargos patronais'+(cfg.regime==='simples'?' (Simples: sem a parte patronal de 20%)':' (20% + RAT '+cfg.rat+'% + terceiros '+cfg.ter+'%)')+' e provisão de férias e 13º. Os títulos de pagamento vão para o Financeiro.')}</div>`}
 if(t==='dp')b=dpEventos();
 if(t==='afast')b=dpAfast();
 if(t==='esoc')b=dpESocial();
 if(t==='calc'){const bs=num(UI.fo.in.b||'0'),dep=Math.max(0,Math.floor(num(UI.fo.in.d||'0')));const inss=inssCalc(bs),ir=irrfCalc(bs,inss,dep);
  b=`<div class="card stack"><h2>Do bruto ao líquido</h2><div class="grid"><div class="f"><label>Salário bruto (R$)</label><input class="mono" data-ui="fo.in.b" inputmode="decimal" value="${esc(UI.fo.in.b||'')}"></div><div class="f"><label>Dependentes</label><input class="mono" data-ui="fo.in.d" inputmode="numeric" value="${esc(UI.fo.in.d||'')}"></div></div><button type="button" class="btn" data-a="fo-calc">Calcular</button>${bs>0?`<div class="stack"><h3>INSS por faixa (progressivo)</h3>${table([{h:'Parte do salário',n:1,f:x=>money(x.parte)},{h:'Alíquota',n:1,f:x=>x.a+'%'},{h:'INSS',n:1,f:x=>money(x.v)}],inssFaixas(bs),{foot:`<tr><th colspan="2">Total INSS</th><th class="n">${money(inss)}</th></tr>`})}<div class="kv"><span>IRRF</span><b>${money(ir.irrf)}</b></div><div class="kv"><span>Líquido</span><b>${money(r2(bs-inss-ir.irrf))}</b></div><div class="kv"><span>FGTS (8%, custo da empresa)</span><b>${money(r2(bs*0.08))}</b></div></div>`:''}${note('Tabelas de 2026 simplificadas, com redutor do IRRF e desconto simplificado. Confirme os valores oficiais antes de usar fora do estudo.')}</div>`}
 return head('Folha e pessoas','Cadastro, cálculo e lançamento da folha.')+tabs('fo',items,t)+b;
};
function fuForm(e){e=e||{};return `<div class="grid">${fld('Nome','nome',e.nome,{cls:'span2'})}${fld('CPF','cpf',e.cpf,{m:1})}${fld('Cargo','cargo',e.cargo)}${fld('Salário (R$)','salario',e.salario!=null?fmt2(e.salario):'',{m:1,im:'decimal'})}${fld('Dependentes','dep',e.dep!=null?e.dep:'0',{m:1,im:'numeric'})}${fld('Admissão','adm',e.adm||today,{type:'date'})}</div>`}
A['fu-new']=()=>openModal('Admitir funcionário',fuForm(),v=>salvarFuncionario(v),{msg:'Funcionário cadastrado.'});
A['fu-edit']=el=>{const e=G('emps',el.dataset.id);openModal('Editar funcionário',fuForm(e),v=>salvarFuncionario({...v,id:e.id}),{msg:'Atualizado.'})};
A['fl-do']=()=>act(()=>lancarFolha(UI.ym,Object.fromEntries(Object.entries(UI.fo.he).map(([k,v])=>[k,num(v)]))),'Folha lançada.');
A['fl-des']=()=>confirmar('Desfazer a folha','Estorna os lançamentos e cancela os títulos gerados, se nenhum foi pago.',()=>desfazerFolha(UI.ym),'Desfazer');
A['fo-calc']=()=>{UI._force=true;render();UI._force=false};

/* ---------- gestão ---------- */
function csvOf(rows){return '﻿'+rows.map(r=>r.map(c=>{c=String(c==null?'':c);return /[;"\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(';')).join('\r\n')}
VIEWS.gestao=function(){
 const cfg=CFG();if(!cfg)return head('Gestão e auditoria')+`<div class="card stack"><h2>Nenhuma empresa</h2>${can('seed')?`<div class="row">${btn('seed','Carregar exemplo: Lucro Presumido',{k:'primary',d:{r:'presumido'}})}${btn('seed','Carregar exemplo: Simples Nacional',{d:{r:'simples'}})}</div>`:'<p class="muted">Peça ao diretor para carregar os dados.</p>'}</div>`+equipeCard();
 const items=[['aud','Auditoria'],['aprov','Aprovações'],['pend','Pendências'],['pacote','Pacote mensal'],['eq','Equipe'],['dados','Dados']];const t=curTab('ge','aud',items);let b='';
 if(t==='aprov')b=aprovView();
 if(t==='aud'){const A1=auditoria(),log=list('audit').sort((a,b)=>b.ts-a.ts).slice(0,60);
  b=`<div class="card stack"><h2>O sistema leu os livros e achou</h2>${A1.length?A1.map(a=>`<div class="res ${a.sev==='alta'?'err':a.sev==='media'?'warn':''}"><div class="row"><span class="pill ${a.sev==='alta'?'err':a.sev==='media'?'warn':''}">${esc(a.sev)}</span><b>${esc(a.t)}</b></div><p>${esc(a.det)}</p><p class="muted small">${esc(a.p)}</p>${a.go?btn('goto','Abrir módulo',{k:'sm',d:{m:a.go}}):''}</div>`).join(''):'<p class="res ok">Nenhuma inconsistência encontrada.</p>'}</div>
  <div class="card stack"><h2>Trilha de auditoria</h2>${table([{h:'Quando',f:l=>`<span class="small">${new Date(l.ts).toLocaleString('pt-BR')}</span>`},{h:'Quem',f:l=>esc(l.nome)+'<br>'+pill(ROLES[l.role]||l.role)},{h:'Ação',f:l=>`<b>${esc(l.acao)}</b>${l.det?`<br><span class="muted small">${esc(l.det)}</span>`:''}`}],log,{empty:'Sem registros.'})}</div>`}
 if(t==='pend'){const ps=list('pend').sort((a,b)=>a.ok-b.ok||b.ts-a.ts);
  b=`<div class="card stack"><div class="head"><p class="muted">Pendência é o que falta de um perfil para o outro, como o extrato que o cliente ainda não mandou.</p>${btn('pd-new','Nova pendência',{k:'primary',perm:'pend'})}</div>${table([{h:'',f:p=>`<input type="checkbox" data-a="pd-tg" data-id="${p.id}" ${p.ok?'checked':''} aria-label="Resolvida">`},{h:'Pendência',f:p=>p.ok?`<s class="muted">${esc(p.t)}</s>`:esc(p.t)},{h:'Para',f:p=>pill(ROLES[p.q]||p.q)},{h:'De',f:p=>esc(p.por)}],ps,{empty:'Nenhuma pendência.'})}</div>`}
 if(t==='pacote'){const fm=isClosed(UI.ym);
  b=`<div class="card stack"><h2>Pacote de ${mesNome(UI.ym)}</h2><p class="muted">O que o escritório externo precisa receber no fim do mês. ${fm?'':'Mês ainda aberto: os arquivos podem mudar.'}</p><div class="row">${btn('csv','Balancete',{d:{w:'balancete'}})}${btn('csv','Razão da conta selecionada',{d:{w:'razao'}})}${btn('csv','Notas de saída',{d:{w:'notas'}})}${btn('csv','Títulos',{d:{w:'titulos'}})}${btn('csv','Diário',{d:{w:'diario'}})}</div>${UI.dl===false?note('O download não está disponível nesta visualização.'):''}</div>`}
 if(t==='eq')b=equipeCard();
 if(t==='dados'){const n=k=>list(k).length;
  b=`<div class="card stack"><h2>Dados</h2><div class="grid">${[['Notas',n('nfs')],['Lançamentos',n('entries')],['Títulos',n('titles')],['Produtos',n('products')],['Funcionários',n('emps')],['Auditoria',n('audit')]].map(x=>`<div class="kv"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div><p class="muted">Armazenamento: ${Store.mode==='db'?'banco do artefato, compartilhado com quem abrir.':'somente neste navegador.'}</p>${can('seed')?`<div class="row">${btn('apagar','Apagar todos os dados da empresa',{k:'danger'})}</div>`:''}${note('Apagar remove a empresa e tudo que foi lançado, para todos. A equipe e o progresso de estudo ficam.')}</div>${backupCard()}`}
 return head('Gestão e auditoria','Controles internos, pendências, pacote para o escritório e equipe.')+tabs('ge',items,t)+b;
};
function equipeCard(){
 const tm=list('team');
 return `<div class="card stack"><h2>Equipe e perfis</h2><p class="muted">O perfil define o que cada pessoa pode fazer dentro do sistema. É uma convenção do app: o acesso de quem pode abrir ou editar o artefato é definido no compartilhamento. Quem é proprietário entra como diretor.</p>${Me.local?'<p class="note">Você está no modo local: troque o perfil no topo para ver o sistema pelos olhos de cada função.</p>':table([{h:'Pessoa',f:t=>`<span data-uid="${esc(t.id)}">${t.id===Me.uid?'Você':'…'}</span>`},{h:'Perfil',f:t=>can('equipe')?`<select data-a="team-role" data-id="${esc(t.id)}" aria-label="Perfil">${Object.keys(ROLES).map(r=>`<option value="${r}"${r===t.role?' selected':''}>${ROLES[r]}</option>`).join('')}</select>`:pill(ROLES[t.role]||t.role)}],tm,{empty:'Ninguém ainda.'})}</div>`;
}
VIEWS.gestao_after=async()=>{
 const els=$$$('[data-uid]');if(!els.length||!Me.user||!Me.user.profiles)return;
 try{const ps=await Me.user.profiles(els.map(e=>e.dataset.uid));els.forEach(e=>{const p=ps[e.dataset.uid];e.textContent=(p&&p.name)||(e.dataset.uid===Me.uid?'Você':'Participante')})}catch(e){}
};
A['pd-new']=()=>openModal('Nova pendência',`<div class="grid">${fld('O que está faltando','t','',{cls:'span2'})}${sel('Para quem','q',Object.keys(ROLES).map(r=>[r,ROLES[r]]),'estagiario')}</div>`,v=>{need('pend');if(String(v.t||'').trim().length<5)E('Descreva a pendência (mínimo 5 caracteres).');const id=nid('q');return Store.apply([['put','pend',id,{id,t:v.t.trim(),q:v.q,ok:false,ts:Date.now(),por:Me.nome}]])},{msg:'Pendência registrada.'});
A['pd-tg']=el=>act(async()=>{need('pend');const p=clone(G('pend',el.dataset.id));p.ok=el.checked;await Store.apply([['put','pend',p.id,p]])},false);
A['team-role']=el=>act(async()=>{need('equipe');const t=clone(G('team',el.dataset.id));t.role=el.value;await Store.apply([['put','team',t.id,t],aud('Alterou perfil',t.id,ROLES[t.role])]);if(t.id===Me.uid)Me.base=t.role},'Perfil atualizado.');
A.apagar=()=>confirmar('Apagar todos os dados','Isso remove empresa, notas, lançamentos, títulos e tudo mais, para todas as pessoas que usam este artefato. Não dá para desfazer.',()=>apagarTudo(),'Apagar tudo');
A.csv=el=>act(async()=>{
 const dl=await cap('downloads');if(!dl){UI.dl=false;throw new Err('O download não está disponível nesta visualização.')}
 const from=UI.ym+'-01',to=endOfMonth(UI.ym),w=el.dataset.w;let rows,name;
 if(w==='balancete'){const B=balancete(from,to);rows=[['Conta','Nome','Débitos','Créditos']].concat(B.rows.map(r=>[r.a.c,r.a.n,r.d,r.c]));name='balancete-'+UI.ym}
 else if(w==='razao'){const code=UI.razao.code,r=razaoConta(code,from,to);rows=[['Data','Histórico','Débito','Crédito','Saldo']].concat(r.rows.map(x=>[x.data,x.hist,x.d,x.c,x.s]));name='razao-'+code+'-'+UI.ym}
 else if(w==='notas'){rows=[['Tipo','Número','Data','Cliente','Total','Imposto','Situação']].concat(list('nfs').filter(n=>n.h.data>=from&&n.h.data<=to).map(n=>[n.tipo,n.h.numero,n.h.data,n.d.nome,n.tipo==='nfse'?n.s.valor:n.t.total,n.tot?(n.tipo==='nfse'?n.tot.imp:n.tot.icms):'',n.status]));name='notas-'+UI.ym}
 else if(w==='titulos'){rows=[['Tipo','Descrição','Vencimento','Valor','Situação']].concat(list('titles').map(t=>[t.tipo,t.desc,t.venc,t.valor,t.status]));name='titulos'}
 else{rows=[['Data','Histórico','Conta','D/C','Valor']];entriesSorted().filter(e=>e.data>=from&&e.data<=to).forEach(e=>e.linhas.forEach(l=>rows.push([e.data,e.hist,l.c,l.l,l.v])));name='diario-'+UI.ym}
 try{await dl.save({filename:name+'.csv',data:csvOf(rows)})}catch(e){if(e&&e.code==='declined')return{msg:'Download cancelado.'};throw new Err('Não foi possível salvar o arquivo ('+(e&&e.code||'erro')+').')}
 return{msg:'Arquivo pronto.'}});

/* ---------- academia ---------- */
const MISSOES=[['nf_conferida','Conferir uma nota com "Conferir 100%"'],['nf_autocorrecao','Usar a correção automática em uma nota com erros'],['nf_revisao','Como estagiário, enviar uma nota para revisão'],['nf_rejeitada','Ver uma nota ser rejeitada na transmissão'],['nf_corrigida','Corrigir e autorizar uma nota rejeitada'],['nf_autorizada','Autorizar uma nota'],['apuracao','Apurar os impostos de um mês'],['depreciacao','Lançar a depreciação'],['estorno','Estornar um lançamento'],['fechamento','Fechar um mês'],['quiz5','Acertar 4 de 5 no quiz'],['caso1','Resolver um caso prático'],['lab_ok','Validar uma nota 100% no laboratório'],['speed','Fazer uma rodada de speed'],['crc','Concluir uma prova do Exame CRC'],['cenario_nf','Resolver o cenário: nota fiscal com erros'],['cenario_compra','Resolver o cenário: nota de fornecedor com divergência'],['cenario_venc','Resolver o cenário: títulos vencidos'],['cenario_lanc','Resolver o cenário: lançamento na conta errada'],['cenario_ie','Resolver o cenário: cliente sem inscrição estadual'],['xml','Importar um XML de NF-e'],['ofx','Importar um extrato OFX'],['dp','Lançar férias, 13º ou rescisão'],['modelo','Gerar um documento modelo']];
VIEWS.academia=function(){
 const items=[['trilhas','Trilhas'],['quiz','Quiz'],['crc','Exame CRC'],['speed','Speed'],['casos','Casos práticos'],['lab','Laboratório de NF'],['cacar','Caça ao erro'],['missoes','Missões'],['videos','Vídeos'],['prog','Progresso'],['calc','Calculadoras'],['tabs','Tabelas'],['gloss','Glossário']];if(UI.smp)items.push(['prof','Professor']);
 const t=curTab('ac','trilhas',items);let b='';
 if(t==='gloss')b=glossView();
 else if(t==='prog')b=progView();
 else if(t==='calc')b=calcView();
 else if(t==='tabs')b=tabelasView();
 if(t==='trilhas')b=`<div class="stack">${TRILHAS.map((x,i)=>`<div class="card stack"><div class="row between"><h2>${esc(x.t)}</h2>${pill(x.para,'acc')}</div><ul>${x.b.map(y=>`<li>${esc(y)}</li>`).join('')}</ul><label class="chk"><input type="checkbox" data-a="rt" data-k="tr:${i}" ${Prog.d.done['tr:'+i]?'checked':''}> Li e entendi</label></div>`).join('')}</div>`;
 if(t==='quiz')b=quizView();
 if(t==='crc')b=crcView();
 if(t==='speed')b=speedView();
 if(t==='casos')b=casosView();
 if(t==='lab')b=labView();
 if(t==='cacar')b=cacarView();
 if(t==='missoes'){const n=MISSOES.filter(m=>Prog.d.missions[m[0]]).length;b=`<div class="card stack"><div class="row between"><h2>Missões</h2>${pill(n+' de '+MISSOES.length,'acc')}</div><p class="muted">Feitas de verdade dentro do sistema, não de mentirinha. Algumas exigem trocar de perfil no topo.</p>${MISSOES.map(m=>`<div class="ck ${Prog.d.missions[m[0]]?'ok':''}"><span class="ckm">${Prog.d.missions[m[0]]?'✓':'·'}</span><div>${esc(m[1])}</div></div>`).join('')}${Object.keys(Prog.d.stats).length?`<h3>Seu desempenho nos quizzes</h3>${Object.entries(Prog.d.stats).map(([k,s])=>`<div class="kv"><span>${esc(k)}</span><b>${s.c} de ${s.t} (${Math.round(s.c/s.t*100)}%)</b></div>`).join('')}`:''}</div>`}
 if(t==='videos')b=`<div class="card stack"><h2>Vídeos de speed</h2><p class="muted">Abrem a busca no YouTube com o tema pronto. A Emet não hospeda vídeos: assista, volte e pratique no laboratório.</p>${VIDEOS.map(v=>`<a class="vl" href="https://www.youtube.com/results?search_query=${encodeURIComponent(v[1])}" target="_blank" rel="noopener noreferrer">${esc(v[0])}<span class="muted small">Buscar no YouTube</span></a>`).join('')}</div>`;
 if(t==='prof')b=profView();
 return head('Academia','Estude, treine e erre aqui antes de errar na empresa.')+tabs('ac',items,t)+b;
};
const POOL=()=>QS.concat(Prog.d.gen||[]);
const TOPICOS=()=>[...new Set(QS.map(x=>x.t))];
const pick=(n)=>{const P=POOL(),f=UI.qzTopic||'';return shuffle(P.map((x,i)=>i).filter(i=>!f||P[i].t===f)).slice(0,n)};
function quizView(){
 let q=UI.qz;if(!q)return `<div class="card stack"><h2>Quiz de 5 perguntas</h2><p class="muted">${POOL().length} perguntas no banco (${(Prog.d.gen||[]).length} geradas por você), sorteadas a cada rodada. Cada resposta vem com a explicação.</p><div class="grid">${sel('Tópico','qzTopic',[['','Todos']].concat(TOPICOS().map(t=>[t,t])),UI.qzTopic||'')}</div>${btn('qz-go','Começar',{k:'primary'})}</div>${genCard()}`;
 if(q.i>=q.l.length)return `<div class="card stack"><h2>Resultado: ${q.c} de ${q.l.length}</h2><p class="muted">${q.c>=4?'Muito bom.':'Reveja as trilhas e tente de novo.'}</p>${btn('qz-go','Outra rodada',{k:'primary'})}</div>`;
 const x=POOL()[q.l[q.i]];
 return `<div class="card stack"><div class="row between">${pill(x.t,'acc')}<span class="muted">${q.i+1} de ${q.l.length}</span></div><h2>${esc(x.q)}</h2>${x.o.map((o,k)=>`<button type="button" class="opt ${q.r!=null?(k===x.a?'ok':k===q.r?'err':''):''}" data-a="qz-ans" data-k="${k}" ${q.r!=null?'disabled':''}>${esc(o)}</button>`).join('')}${q.r!=null?`<p class="res ${q.r===x.a?'ok':'err'}"><b>${q.r===x.a?'Certo.':'Não foi essa.'}</b> ${esc(x.e)}</p>${btn('qz-next',q.i+1>=q.l.length?'Ver resultado':'Próxima',{k:'primary'})}`:''}</div>`;
}
function genCard(){
 const g=UI.gen||(UI.gen={tema:'',n:'5',busy:false,err:'',ok:''});
 if(!UI.smp)return `<div class="card"><p class="muted">Gerar novas questões precisa do Claude, que não está disponível nesta visualização.</p></div>`;
 return `<div class="card stack"><h2>Gerar novas questões</h2><p class="muted">O Claude cria perguntas inéditas no tópico escolhido. Elas entram no seu banco do quiz e do speed e ficam salvas no seu perfil.</p><div class="grid">${sel('Tópico','genTopic',TOPICOS().map(t=>[t,t]),g.topic||TOPICOS()[0])}${sel('Quantidade','genN',[['5','5'],['10','10']],g.n)}<div class="f span2"><label>Tema específico (opcional)</label><input data-ui="gen.tema" value="${esc(g.tema)}" placeholder="ex.: substituição tributária, 13º salário, provisões" ${g.busy?'disabled':''}></div></div><div class="row">${btn('gen-go',g.busy?'Gerando…':'Gerar questões',{k:'primary',dis:g.busy})}${(Prog.d.gen||[]).length?btn('gen-clear','Apagar as geradas',{k:'sm ghost'}):''}</div>${g.err?`<p class="res err">${esc(g.err)}</p>`:''}${g.ok?`<p class="res ok">${esc(g.ok)}</p>`:''}</div>`;
}
A['gen-clear']=()=>{Prog.d.gen=[];Prog.save();UI.gen.ok='';render()};
A['gen-go']=async()=>{const g=UI.gen;if(g.busy||!UI.smp)return;const tp=$('select[name=genTopic]'),nn=$('select[name=genN]');g.topic=tp?tp.value:TOPICOS()[0];g.n=nn?nn.value:'5';g.busy=true;g.err='';g.ok='';UI._force=true;render();UI._force=false;
 const ex=POOL().filter(x=>x.t===g.topic).slice(-12).map(x=>x.q);
 const prompt='Crie '+g.n+' questões de múltipla escolha, em português do Brasil, sobre o tópico "'+g.topic+'" da rotina contábil, fiscal e trabalhista brasileira (nível de estágio a analista)'+(g.tema.trim()?', com foco em: '+g.tema.trim():'')+'. Cada questão tem exatamente 4 alternativas, só uma correta, com distratores plausíveis e a posição da correta variada. Use regras gerais e estáveis; evite valores que mudam todo ano, ou diga que dependem da legislação vigente. Não repita estas perguntas: '+JSON.stringify(ex)+'. Responda SOMENTE um array JSON no formato [{"q":"pergunta","o":["a","b","c","d"],"a":0,"e":"explicação curta de por que a correta está certa"}], onde "a" é o índice (0 a 3) da alternativa correta.';
 try{const r=await UI.smp.json(prompt,{cache:false});const arr=Array.isArray(r)?r:(r&&r.questions)||[];
  const have=new Set(POOL().map(x=>x.q.trim().toLowerCase()));const novos=[];
  arr.forEach(x=>{if(x&&typeof x.q==='string'&&Array.isArray(x.o)&&x.o.length===4&&x.o.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(x.a)&&x.a>=0&&x.a<4&&typeof x.e==='string'&&x.q.trim().length>10&&!have.has(x.q.trim().toLowerCase())){have.add(x.q.trim().toLowerCase());novos.push({t:g.topic,q:x.q.trim(),o:x.o.map(o=>o.trim()),a:x.a,e:x.e.trim(),g:1})}});
  if(!novos.length)throw {code:'vazio'};
  Prog.d.gen=((Prog.d.gen||[]).concat(novos)).slice(-200);Prog.save();g.ok=novos.length+' questão(ões) nova(s) adicionada(s) ao seu banco. Comece um quiz no tópico '+g.topic+'.'}
 catch(e){g.err=e&&e.code==='not_granted'?'Sem permissão para usar o Claude.':e&&e.code==='rate_limited'?'Muitos pedidos seguidos. Espere um pouco.':e&&e.code==='vazio'?'Não vieram questões válidas desta vez. Tente de novo ou mude o tema.':'Não consegui gerar agora. Tente de novo.'}
 g.busy=false;UI._force=true;render();UI._force=false};
A['qz-go']=()=>{const e=$('select[name=qzTopic]');if(e)UI.qzTopic=e.value;UI.qz={l:pick(5),i:0,c:0,r:null};render()};
A['qz-ans']=el=>{const q=UI.qz,x=POOL()[q.l[q.i]],k=+el.dataset.k;q.r=k;if(k===x.a)q.c++;Prog.stat(x.t,k===x.a);render()};
A['qz-next']=()=>{const q=UI.qz;q.i++;q.r=null;if(q.i>=q.l.length&&q.c>=4)Prog.mark('quiz5');render()};
let _spT=null;
function speedView(){
 const s=UI.sp;
 if(!s)return `<div class="card stack"><h2>Rodada de speed</h2><p class="muted">60 segundos, quantas perguntas você conseguir. Acertou, soma um ponto. Errou, perde o ritmo e vê a explicação.</p><p>Seu recorde: <b>${Prog.d.speedBest||0}</b></p>${btn('sp-go','Começar',{k:'primary'})}</div>`;
 if(s.end)return `<div class="card stack"><h2>Tempo! ${s.c} acerto(s) em ${s.t} resposta(s)</h2><p class="muted">Recorde: ${Prog.d.speedBest||0}</p>${btn('sp-go','Jogar de novo',{k:'primary'})}</div>`;
 const x=POOL()[s.l[s.i%s.l.length]];
 return `<div class="card stack"><div class="row between"><b>Acertos: ${s.c}</b><span class="pill acc" id="sptime">${Math.max(0,s.left)} s</span></div><h2>${esc(x.q)}</h2>${s.fb?`<p class="res err"><b>Era: ${esc(s.fb.o)}.</b> ${esc(s.fb.e)}</p>`:''}${x.o.map((o,k)=>`<button type="button" class="opt" data-a="sp-ans" data-k="${k}">${esc(o)}</button>`).join('')}</div>`;
}
A['sp-go']=()=>{clearInterval(_spT);UI.sp={l:shuffle(POOL().map((_,i)=>i)),i:0,c:0,t:0,left:60,end:false,fb:null};_spT=setInterval(()=>{const s=UI.sp;if(!s||s.end){clearInterval(_spT);return}s.left--;const e=$('#sptime');if(e)e.textContent=Math.max(0,s.left)+' s';if(s.left<=0){s.end=true;clearInterval(_spT);if(s.c>(Prog.d.speedBest||0)){Prog.d.speedBest=s.c;Prog.save()}Prog.mark('speed');UI._force=true;render();UI._force=false}},1000);render()};
A['sp-ans']=el=>{const s=UI.sp,x=POOL()[s.l[s.i%s.l.length]],k=+el.dataset.k;s.t++;if(k===x.a){s.c++;s.fb=null}else s.fb={o:x.o[x.a],e:x.e};s.i++;Prog.stat('Speed',k===x.a);render()};
function casosView(){
 const c=CASOS[UI.cs.i%CASOS.length],S=UI.cs;if(!S.lines)S.lines=[{c:'',l:'D',v:''},{c:'',l:'C',v:''}];
 return `<div class="card stack"><div class="row between"><h2>${esc(c.t)}</h2><span class="muted">${(UI.cs.i%CASOS.length)+1} de ${CASOS.length}</span></div><p>${esc(c.fato)}</p><p class="muted small">Dica: ${esc(c.dica)}</p>${S.lines.map((l,i)=>`<div class="irow lrow"><div class="f"><label>Conta</label><select data-ui="cs.lines.${i}.c">${acctOpts().map(o=>`<option value="${o[0]}"${o[0]===l.c?' selected':''}>${esc(o[1])}</option>`).join('')}</select></div><div class="f"><label>D/C</label><select data-ui="cs.lines.${i}.l"><option value="D"${l.l==='D'?' selected':''}>Débito</option><option value="C"${l.l==='C'?' selected':''}>Crédito</option></select></div><div class="f"><label>Valor</label><input class="mono" inputmode="decimal" data-ui="cs.lines.${i}.v" value="${esc(l.v)}"></div></div>`).join('')}<div class="row"><button type="button" class="btn sm" data-a="cs-add">Adicionar linha</button>${btn('cs-ok','Corrigir',{k:'primary'})}${btn('cs-show','Ver gabarito')}${btn('cs-next','Próximo caso')}</div>${S.res?`<p class="res ${S.res.ok?'ok':'err'}">${S.res.ok?'<b>Lançamento correto.</b>':'<b>Ainda não.</b>'}${S.res.msgs.length?'<ul>'+S.res.msgs.map(m=>`<li>${esc(m)}</li>`).join('')+'</ul>':''}</p>`:''}${S.show?gabarito(c):''}</div>`;
}
A['cs-add']=()=>{UI.cs.lines.push({c:'',l:'D',v:''});UI._force=true;render();UI._force=false};
A['cs-ok']=()=>{const c=CASOS[UI.cs.i%CASOS.length];UI.cs.res=corrigeCaso(c,UI.cs.lines);Prog.stat('Casos práticos',UI.cs.res.ok);if(UI.cs.res.ok)Prog.mark('caso1');UI._force=true;render();UI._force=false};
A['cs-show']=()=>{UI.cs.show=true;UI._force=true;render();UI._force=false};
A['cs-next']=()=>{UI.cs={i:UI.cs.i+1,lines:null,res:null,show:false};UI._force=true;render();UI._force=false};
const LABS=[['nfe-ok','NF-e correta'],['nfe-err','NF-e com erros'],['st','NF-e com ST'],['nfse-ok','NFS-e correta'],['nfse-err','NFS-e com erros'],['blank','Nota em branco']];
function labLoad(k){let n;if(k==='nfe-ok')n=exemplo(true);else if(k==='nfe-err')n=exemplo(false);else if(k==='st')n=exemploST();else if(k==='nfse-ok')n=exemploS(true);else if(k==='nfse-err')n=exemploS(false);else n={h:{natureza:'',data:today,serie:'1',numero:''},e:{nome:'',cnpj:'',uf:'SP',ie:'',regime:'presumido'},d:{nome:'',tipo:'cnpj',doc:'',uf:'SP',ind:'1',ie:''},itens:[blankItem()],t:{frete:'0',total:'0'}};
 n=clone(n);n.tipo=k.startsWith('nfse')?'nfse':'nfe';n.id='lab';UI.lab.nf=n;UI.lab.rep=null;UI.lab.fix=null;UI.lab.kind=k}
function labView(){
 if(!UI.lab.nf)labLoad('nfe-err');
 const L=UI.lab;
 return `<div class="card stack"><h2>Laboratório de nota fiscal</h2><p class="muted">Aqui nada é gravado. Carregue um modelo, estrague ou conserte campos, e rode a conferência. Cada erro vem com o que houve, por que importa e como corrigir.</p><div class="row">${LABS.map(x=>`<button type="button" class="btn sm ${L.kind===x[0]?'primary':''}" data-a="lab-load" data-k="${x[0]}">${x[1]}</button>`).join('')}</div></div>
 <div class="cols nfc"><div class="card">${nfEditor('lab',false)}<div class="row sticky">${btn('lab-check','Validar 100%',{k:'primary'})}${btn('lab-fix','Corrigir automaticamente')}${btn('lab-xml','Importar XML')}</div></div><div class="card stack"><h2>Resultado</h2>${L.rep?repHtml(L.rep,L.rep.every(x=>x.ok||x.nivel!=='erro')?'<p class="res ok"><b>Nota aprovada: nenhum erro bloqueante. Seria autorizada.</b></p>':''):'<p class="muted">Clique em "Validar 100%".</p>'}${L.fix?corrigidoHtml(L.fix):''}<hr><h3>Decifrar chave de acesso</h3><div class="f"><label>44 dígitos</label><input class="mono" data-ui="lab.chave" value="${esc(L.chave||'')}"></div><button type="button" class="btn sm" data-a="lab-chave">Decifrar</button>${L.chave&&L.chOn?chaveRes(L.chave):''}</div></div>`;
}
A['lab-load']=el=>{labLoad(el.dataset.k);UI._force=true;render();UI._force=false};
A['lab-check']=()=>{const R=validarNF_any(UI.lab.nf);UI.lab.rep=R;UI.lab.fix=null;if(R.every(x=>x.ok||x.nivel!=='erro'))Prog.mark('lab_ok');Prog.mark('nf_conferida');UI._force=true;render();UI._force=false};
const validarNF_any=n=>n.tipo==='nfse'?validarNFSe(n,'lab'):validarNF(n,'lab');
A['lab-fix']=()=>{const r=corrigirNF(UI.lab.nf);UI.lab.nf=r.n;UI.lab.fix=r;UI.lab.rep=validarNF_any(r.n);Prog.mark('nf_autocorrecao');if(UI.lab.rep.every(x=>x.ok||x.nivel!=='erro'))Prog.mark('lab_ok');UI._force=true;render();UI._force=false};
A['lab-chave']=()=>{UI.lab.chOn=true;UI._force=true;render();UI._force=false};
function profView(){
 const P=UI.prof;
 return `<div class="card stack"><h2>Professor</h2><p class="muted">Pergunte qualquer dúvida de contabilidade, fiscal ou folha. O Claude responde pedindo sua permissão a cada pergunta.</p>${P.turns.map(t=>`<div class="turn ${t.r}"><b>${t.r==='user'?'Você':'Professor'}</b><p>${esc(t.c).replace(/\n/g,'<br>')}</p></div>`).join('')}${P.busy?`<div class="turn assistant"><b>Professor</b><p>${P.out?esc(P.out).replace(/\n/g,'<br>'):'Pensando…'}</p></div>`:''}<div class="f"><label>Sua pergunta</label><input data-ui="prof.q" value="${esc(P.q||'')}" ${P.busy?'disabled':''}></div><div class="row">${btn('prof-ask','Perguntar',{k:'primary',dis:P.busy})}${P.turns.length?btn('prof-clear','Limpar conversa'):''}</div>${P.err?`<p class="res err">${esc(P.err)}</p>`:''}</div>`;
}
A['prof-clear']=()=>{UI.prof.turns=[];UI.prof.err='';render()};
A['prof-ask']=async()=>{const P=UI.prof,q=String(P.q||'').trim();if(q.length<3||P.busy)return;P.err='';P.busy=true;P.out='';const msgs=P.turns.slice(-6).map(t=>({role:t.r,content:t.c}));
 const sys='Você é um professor de contabilidade e rotina fiscal brasileira, paciente e direto. Responda em português do Brasil, em até 180 palavras, com exemplo numérico quando ajudar. Contexto: o aluno usa um ERP de estudo chamado Lastro, com regras simplificadas de 2026. Avise quando a regra depender de legislação local ou mudar com frequência.\n\nPergunta do aluno: ';
 P.turns.push({r:'user',c:q});P.q='';UI._force=true;render();UI._force=false;
 try{const out=await UI.smp([...msgs,{role:'user',content:sys+q}],{cache:false,onText:o=>{P.out=o.text;const e=$('#main .turn:last-of-type p');if(e&&P.busy)e.textContent=o.text}});P.turns.push({r:'assistant',c:out.text})}
 catch(e){P.err=e&&e.code==='not_granted'?'Sem permissão para perguntar ao Claude.':e&&e.code==='rate_limited'?'Muitas perguntas seguidas. Espere um pouco.':'Não consegui responder agora.'}
 P.busy=false;P.out='';UI._force=true;render();UI._force=false};


/* ---------- Exame de Suficiência (CRC) ---------- */
const CRC_MAT=[
 ['Contabilidade Geral','balanço patrimonial, DRE, DFC, DMPL, operações com mercadorias e estoques, imobilizado e depreciação, provisões, tributos sobre vendas, Lei 6.404/76, patrimônio líquido, equivalência patrimonial'],
 ['Contabilidade de Custos','custeio por absorção e variável, custo direto e indireto, rateio, CPV, margem de contribuição, ponto de equilíbrio, custo-padrão, ABC, produção equivalente'],
 ['Contabilidade Aplicada ao Setor Público','MCASP, NBC TSP, PPA, LDO e LOA, receita e despesa orçamentárias, estágios da despesa, restos a pagar, LRF, patrimônio público, DCASP, créditos adicionais'],
 ['Contabilidade Gerencial','análise das demonstrações contábeis, índices de liquidez e rentabilidade, EBITDA, capital de giro, alavancagem, orçamento, formação de preço, tomada de decisão'],
 ['Controladoria','controle interno, planejamento estratégico, BSC, governança corporativa, orçamento empresarial, indicadores de desempenho, gestão de riscos, sistemas de informação gerencial'],
 ['Noções de Direito e Legislação Aplicada','direito constitucional, civil, empresarial (sociedades e títulos de crédito), tributário (CTN), trabalhista, previdenciário e licitações'],
 ['Matemática Financeira e Estatística','juros simples e compostos, desconto, equivalência de capitais, séries de pagamento, sistemas de amortização SAC e Price, VPL e TIR, média, mediana, moda, desvio padrão, probabilidade'],
 ['Teoria da Contabilidade','objeto e finalidade, patrimônio, estrutura conceitual, princípios e convenções, escolas contábeis, evolução histórica, usuários da informação'],
 ['Ética e Legislação Profissional','Código de Ética Profissional do Contador, Decreto-Lei 9.295/46, registro profissional, infrações e penalidades, sigilo, responsabilidade, Exame de Suficiência'],
 ['Princípios e Normas Brasileiras de Contabilidade (NBCs)','NBC TG e CPCs, Estrutura Conceitual, estoques, ativo imobilizado, redução ao valor recuperável, provisões e passivos contingentes, receita, NBC TG 1000, NBC PG'],
 ['Auditoria Contábil','NBC TA, risco e materialidade, evidência de auditoria, controle interno, amostragem, relatório do auditor independente, auditoria interna, procedimentos substantivos'],
 ['Perícia Contábil','NBC TP e NBC PP, perito e assistente técnico, laudo e parecer, quesitos, diligências, prova pericial, honorários, impedimento e suspeição'],
 ['Língua Portuguesa','interpretação de texto, coesão e coerência, concordância, regência, crase, pontuação, semântica, redação oficial']];
function crcView(){
 const C=UI.crc||(UI.crc={mat:'',n:'10',modo:'simulado',origem:'',busy:false,prog:'',err:'',ex:null});if(!UI.smp)C.origem='banco';else if(!C.origem)C.origem='ia';const H=Prog.d.crcHist||[];
 if(C.ex)return crcExam();
 const hist=H.length?`<div class="card stack"><h2>Seu histórico</h2>${table([{h:'Data',f:x=>new Date(x.ts).toLocaleDateString('pt-BR')},{h:'Prova',f:x=>esc(x.mat)},{h:'Acertos',n:1,f:x=>x.c+' de '+x.n},{h:'Aproveitamento',n:1,f:x=>Math.round(x.c/x.n*100)+'%'}],H.slice().reverse().slice(0,10))}</div>`:'';
 return `<div class="card stack"><h2>Exame de Suficiência do CRC</h2><p class="muted">Prova no estilo do exame: múltipla escolha com 4 alternativas, uma correta. A prova real tem 50 questões, 5 horas e a aprovação exige acertar pelo menos 50%.</p>
 <div class="grid">${sel('Matéria','crcMat',[['','Todas as matérias (simulado misto)']].concat(CRC_MAT.map(m=>[m[0],m[0]])),C.mat,{cls:'span2'})}<div class="f"><label>Quantidade (1 a 50)</label><input class="mono" inputmode="numeric" data-ui="crc.n" value="${esc(C.n)}" ${C.busy?'disabled':''}></div>${sel('Modo','crcModo',[['simulado','Simulado: gabarito só no final'],['treino','Treino: gabarito a cada questão'],['prova','Prova: cronômetro (6 min por questão) e gabarito só no final']],C.modo)}${UI.smp?sel('Origem das questões','crcOrig',[['ia','Questões novas geradas por IA'],['banco','Banco do projeto ('+BANCO.length+' questões, sem IA)']],C.origem):`<div class="f"><label>Origem das questões</label><p class="muted small">Banco do projeto: ${BANCO.length} questões, sem IA.</p></div>`}</div>
 <div class="row">${btn('crc-go',C.busy?'Gerando…':'Gerar prova',{k:'primary',dis:C.busy})}${C.busy?`<span class="muted">${esc(C.prog)}</span>`:''}</div>${C.err?`<p class="res err">${esc(C.err)}</p>`:''}
 ${note('Não são questões oficiais do CFC. '+(C.origem==='banco'?'O banco do projeto foi escrito para estudo e ainda precisa de revisão: confira a norma citada na explicação. As questões já vistas só se repetem quando as novas acabam.':'Questões geradas por IA podem ter erros: confira a norma citada. Cada geração evita as perguntas que você já recebeu.')+' O simulado misto distribui as questões entre as 13 matérias.')}</div>`+hist;
}
function crcExam(){
 const X=UI.crc.ex,q=X.qs[X.i],tr=UI.crc.modo==='treino';
 if(X.done){const c=X.qs.filter((x,i)=>X.ans[i]===x.a).length,pc=Math.round(c/X.qs.length*100),por={};X.qs.forEach((x,i)=>{const p=por[x.t]||(por[x.t]={c:0,n:0});p.n++;if(X.ans[i]===x.a)p.c++});
  return `<div class="card stack"><div class="row between"><h2>Resultado: ${c} de ${X.qs.length} (${pc}%)</h2>${pill(pc>=50?'acima de 50%':'abaixo de 50%',pc>=50?'ok':'err')}</div><p class="muted">${X.qs.length===50?(pc>=50?'No exame real, esse desempenho aprovaria.':'No exame real, seria preciso chegar a 25 acertos.'):'Prova com menos de 50 questões: o corte de 50% é só referência.'}</p>${table([{h:'Matéria',f:p=>esc(p[0])},{h:'Acertos',n:1,f:p=>p[1].c+' de '+p[1].n}],Object.entries(por))}<div class="row">${btn('crc-new','Nova prova',{k:'primary'})}${btn('crc-rev','Revisar questões')}</div></div>${X.rev?X.qs.map((x,i)=>`<div class="card stack"><div class="row between">${pill(x.t,'acc')}<span class="muted">Questão ${i+1}</span></div><p>${esc(x.q).replace(/\n/g,'<br>')}</p>${x.o.map((o,k)=>`<div class="opt ${k===x.a?'ok':k===X.ans[i]?'err':''}">${'ABCD'[k]}) ${esc(o)}</div>`).join('')}<p class="res ${X.ans[i]===x.a?'ok':'err'}"><b>${X.ans[i]==null?'Em branco.':X.ans[i]===x.a?'Certo.':'Errado.'}</b> Resposta: ${'ABCD'[x.a]}. ${esc(x.e)}</p></div>`).join(''):''}`}
 const ans=X.ans[X.i];
 return `<div class="card stack"><div class="row between">${pill(q.t,'acc')}<span class="muted">${X.limit?`<b id="crc-timer" class="mono ctimer">${fmtT(X.limit-Math.floor((Date.now()-X.start)/1000))}</b> · `:''}Questão ${X.i+1} de ${X.qs.length}</span></div><div class="bar"><i style="width:${(X.i+1)/X.qs.length*100}%"></i></div><p>${esc(q.q).replace(/\n/g,'<br>')}</p>${q.o.map((o,k)=>`<button type="button" class="opt ${tr&&ans!=null?(k===q.a?'ok':k===ans?'err':''):(ans===k?'sel':'')}" data-a="crc-ans" data-k="${k}" ${tr&&ans!=null?'disabled':''}>${'ABCD'[k]}) ${esc(o)}</button>`).join('')}${tr&&ans!=null?`<p class="res ${ans===q.a?'ok':'err'}"><b>${ans===q.a?'Certo.':'Errado.'}</b> ${esc(q.e)}</p>`:''}<div class="row">${X.i>0?btn('crc-prev','Anterior'):''}${X.i<X.qs.length-1?btn('crc-next','Próxima',{k:'primary'}):''}${btn('crc-end',X.i===X.qs.length-1?'Finalizar':'Finalizar agora',{k:X.i===X.qs.length-1?'primary':''})}</div><p class="muted small">Respondidas: ${X.ans.filter(a=>a!=null).length} de ${X.qs.length}</p></div>`;
}
A['crc-go']=async()=>{
 const C=UI.crc;if(C.busy)return;const ms=$('select[name=crcMat]'),md=$('select[name=crcModo]'),og=$('select[name=crcOrig]');C.mat=ms?ms.value:C.mat;C.modo=md?md.value:C.modo;if(og)C.origem=og.value;const banco=C.origem==='banco'||!UI.smp;if(!banco&&!UI.smp)return;
 const n=Math.floor(Number(String(C.n).replace(',','.')));C.err='';
 if(!(n>=1&&n<=50)){C.err='Informe uma quantidade de 1 a 50.';render();return}
 if(banco){const got=bancoProva(C.mat,n,Prog.d.crcSeen||[]);if(!got.length){C.err='Não há questões no banco para essa matéria.';render();return}
  const seen=Prog.d.crcSeen||(Prog.d.crcSeen=[]);got.forEach(x=>seen.push({m:x.t,q:x.q}));Prog.d.crcSeen=seen.slice(-400);Prog.save();
  C.ex={qs:got,i:0,ans:[],done:false,rev:false,mat:C.mat||'Simulado misto',start:Date.now(),limit:C.modo==='prova'?got.length*6*60:0};crcTimer();
  if(got.length<n)toast('O banco tem '+got.length+' questões para essa escolha. A prova foi montada com elas.','err');UI._force=true;render();UI._force=false;window.scrollTo(0,0);return}
 const mats=C.mat?[C.mat]:CRC_MAT.map(m=>m[0]);const flat=[];for(let i=0;i<n;i++)flat.push(mats[i%mats.length]);
 const jobs=[];for(let i=0;i<flat.length;i+=10){const grp={};flat.slice(i,i+10).forEach(m=>{grp[m]=(grp[m]||0)+1});jobs.push(grp)}
 C.busy=true;const got=[];const seen=Prog.d.crcSeen||(Prog.d.crcSeen=[]);const have=new Set(seen.map(x=>x.toLowerCase()));let falhas=0,ultimo='';
 for(let j=0;j<jobs.length;j++){
  C.prog='Lote '+(j+1)+' de '+jobs.length+'…';UI._force=true;render();UI._force=false;
  const g=jobs[j],lista=Object.keys(g);
  const evitar=lista.flatMap(m=>seen.filter(x=>x.m===m).slice(-6).map(x=>x.q));
  const esc2=lista.map(m=>'- '+m+': '+g[m]+' questão(ões). Conteúdo: '+(CRC_MAT.find(x=>x[0]===m)||['',''])[1]).join('\n');
  const prompt='Você é elaborador de questões do Exame de Suficiência em Contabilidade do Conselho Federal de Contabilidade (CFC), no Brasil. Crie questões INÉDITAS no estilo do exame, em português do Brasil, conforme a lista abaixo.\n'+esc2+'\n\nRegras: múltipla escolha com exatamente 4 alternativas (A a D), apenas uma correta, distratores plausíveis baseados em erros comuns, posição da correta variada. Prefira enunciados contextualizados (situação-problema); em matérias quantitativas use números fechados e confira a conta antes de responder. Cite a base normativa na explicação só quando tiver certeza, sem inventar número de norma ou artigo. Em Língua Portuguesa, use um trecho curto e original. Não repita nem parafraseie estas perguntas já geradas: '+JSON.stringify(evitar)+'.\nResponda SOMENTE um array JSON: [{"m":"nome exato da matéria da lista","q":"enunciado","o":["alt A","alt B","alt C","alt D"],"a":0,"e":"explicação curta com o raciocínio ou a conta"}], onde "a" é o índice (0 a 3) da correta. Total de itens: '+Object.values(g).reduce((s,v)=>s+v,0)+'.';
  try{const r=await UI.smp.json(prompt,{cache:false});const arr=Array.isArray(r)?r:(r&&r.questions)||[];
   arr.forEach(x=>{if(x&&typeof x.q==='string'&&Array.isArray(x.o)&&x.o.length===4&&x.o.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(x.a)&&x.a>=0&&x.a<4&&typeof x.e==='string'&&x.q.trim().length>15&&!have.has(x.q.trim().toLowerCase())){have.add(x.q.trim().toLowerCase());const m=lista.includes(x.m)?x.m:lista[0];got.push({t:m,q:x.q.trim(),o:x.o.map(o=>o.trim()),a:x.a,e:x.e.trim()})}});
  }catch(e){falhas++;ultimo=e&&e.code==='not_granted'?'perm':e&&e.code==='rate_limited'?'rate':'erro';if(ultimo==='perm')break}
 }
 C.busy=false;C.prog='';
 if(!got.length){C.err=ultimo==='perm'?'Sem permissão para usar o Claude.':ultimo==='rate'?'Muitos pedidos seguidos. Espere um pouco e tente de novo.':'Não consegui gerar a prova agora. Tente de novo.';render();return}
 got.forEach(x=>seen.push({m:x.t,q:x.q}));Prog.d.crcSeen=seen.slice(-400);Prog.save();
 const ord=C.mat?got:shuffle(got);
 C.ex={qs:ord,i:0,ans:[],done:false,rev:false,mat:C.mat||'Simulado misto',start:Date.now(),limit:C.modo==='prova'?ord.length*6*60:0};crcTimer();
 if(got.length<n)toast('Vieram '+got.length+' de '+n+' questões. A prova foi montada com o que chegou.','err');
 UI._force=true;render();UI._force=false;window.scrollTo(0,0)};
A['crc-ans']=el=>{const X=UI.crc.ex;if(UI.crc.modo==='treino'&&X.ans[X.i]!=null)return;X.ans[X.i]=+el.dataset.k;if(UI.crc.modo==='treino')Prog.stat('CRC · '+X.qs[X.i].t,X.ans[X.i]===X.qs[X.i].a);UI._force=true;render();UI._force=false};
A['crc-next']=()=>{UI.crc.ex.i++;UI._force=true;render();UI._force=false;window.scrollTo(0,0)};
A['crc-prev']=()=>{UI.crc.ex.i--;UI._force=true;render();UI._force=false;window.scrollTo(0,0)};
const fmtT=sg=>{sg=Math.max(0,sg);const h=Math.floor(sg/3600),m=Math.floor(sg%3600/60),x=sg%60;return (h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(x).padStart(2,'0')};
function crcTimer(){clearInterval(UI._crcT);const X=UI.crc&&UI.crc.ex;if(!X||!X.limit)return;UI._crcT=setInterval(()=>{const X=UI.crc&&UI.crc.ex;if(!X||X.done){clearInterval(UI._crcT);return}const r=X.limit-Math.floor((Date.now()-X.start)/1000);const e=$('#crc-timer');if(e){e.textContent=fmtT(r);e.classList.toggle('late',r<300)}if(r<=0){clearInterval(UI._crcT);toast('Tempo esgotado. A prova foi encerrada.','err');A['crc-end']()}},1000)}
A['crc-end']=()=>{clearInterval(UI._crcT);const X=UI.crc.ex;const c=X.qs.filter((x,i)=>X.ans[i]===x.a).length;
 if(UI.crc.modo!=='treino')X.qs.forEach((x,i)=>{if(X.ans[i]!=null)Prog.stat('CRC · '+x.t,X.ans[i]===x.a)});
 X.done=true;(Prog.d.crcHist=Prog.d.crcHist||[]).push({ts:Date.now(),mat:X.mat,n:X.qs.length,c});Prog.d.crcHist=Prog.d.crcHist.slice(-30);Prog.mark('crc');Prog.save();UI._force=true;render();UI._force=false;window.scrollTo(0,0)};
A['crc-new']=()=>{UI.crc.ex=null;UI._force=true;render();UI._force=false};
A['crc-rev']=()=>{UI.crc.ex.rev=!UI.crc.ex.rev;UI._force=true;render();UI._force=false};

/* ---------- eventos globais ---------- */
A.ym=el=>{UI.ym=el.value;render()};
A['ym-prev']=()=>{UI.ym=addMonths(UI.ym,-1);render()};
A['ym-next']=()=>{UI.ym=addMonths(UI.ym,1);render()};
A.role=el=>{Me.viewAs=el.value;UI.nfId=null;UI.nf=null;UI.pcId=null;render()};
A.tab=el=>{UI.tab[el.dataset.g]=el.dataset.v;render()};
A['modal-x']=()=>closeModal();
A['modal-ok']=async()=>{const m=UI.modal;if(!m||!m.onSubmit||UI.busy)return;const v=mv();const e=$('#modal-err');if(e)e.hidden=true;
 const r=await act(()=>m.onSubmit(v),m.opt.msg||'Salvo.');if(r!==undefined&&UI.modal===m)closeModal()};
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-a]');if(!el||/^(SELECT)$/.test(el.tagName)||(el.tagName==='INPUT'))return;const f=A[el.dataset.a];if(f){if(el.disabled)return;try{const r=f(el,ev);if(r&&r.catch)r.catch(e=>{if(!(e instanceof Queued))toast(e.message,'err')})}catch(e){if(e instanceof Queued)return;e instanceof Err?toast(e.message,'err'):console.error(e)}}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&el.dataset.a&&(el.tagName==='SELECT'||el.tagName==='INPUT')){const f=A[el.dataset.a];if(f)f(el,ev)}});
document.addEventListener('input',ev=>{const el=ev.target;const d=el.dataset||{};
 if(d.bind){setp(ctxObj(d.ctx),d.bind,el.value)}
 else if(d.ui){setp(UI,d.ui,el.value)}
 else if(d.bindRc!==undefined){UI.pcRecv[d.bindRc]=el.value}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&(el.dataset.ui||el.dataset.bind)&&el.tagName==='SELECT'){const d=el.dataset;if(d.bind)setp(ctxObj(d.ctx),d.bind,el.value);else setp(UI,d.ui,el.value);if(d.ui&&/^cs\./.test(d.ui)){}}});
document.addEventListener('focusout',()=>{setTimeout(()=>{if(UI._dirty&&!(document.activeElement&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)))render()},60)});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&UI.modal)closeModal()});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS[h]&&h!==UI.mod){UI.mod=h;UI._force=true;render();UI._force=false}});
Store.on(sched);

async function boot(){
 const h=location.hash.slice(1);if(VIEWS[h])UI.mod=h;
 try{await Store.init()}catch(e){console.error(e)}
 Store.loading=false;
 try{await initMe()}catch(e){console.error(e)}
 const ss=sessGet();if(ss)aplicarSessao(ss);
 try{await Prog.load()}catch(e){}
 UI.smp=await cap('sample');UI.ast=await cap('assets');
 try{await ensureCarteira()}catch(e){}
 UI._force=true;render();UI._force=false;
 window.__emet={UI,A,Store,Me,ROLES,go,entrar:emetEntrar,sair:emetSair};window.dispatchEvent(new CustomEvent('emet:ready',{detail:{logged:!!ss}}));
}
boot();
