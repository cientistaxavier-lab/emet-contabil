global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v},removeItem(k){delete this._d[k]},key(i){return Object.keys(this._d)[i]},get length(){return Object.keys(this._d).length}};
const fs=require('fs'),path=require('path'),os=require('os');const E=path.join(__dirname,'..','src','engine');
const src=['lib.js','core1.js','core2.js','core3.js','core4.js','core5.js','bank.js','core6.js','core7.js','core8.js','core9.js','docs.js','faq.js'].map(f=>fs.readFileSync(path.join(E,f),'utf8')).join('\n');
const test=`
(async()=>{
 let falhas=0,n=0;const ok=(c,m)=>{n++;if(!c){falhas++;console.log('FAIL '+m)}};
 await Store.init();Me.write=true;Me.uid='u1';Me.nome='Teste';Me.base='diretor';Me.viewAs='diretor';
 await semear('presumido','Cliente Treino A');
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
  const ts=list('tasks').filter(t=>t.dia===today&&t.resp==='estagiario');ok(ts.length===3,'3 tarefas do estagiário');
  const lanc=list('tasks').find(t=>t.k==='dia:lanc'||t.k==='dia:rasc'||t.k==='dia:conc');const k0=list('tasks').length;
  const alvo=list('tasks').find(t=>t.dia===today&&/^dia:(lanc|rasc|conc)$/.test(t.k));
  if(alvo){const px=await moverTarefa(alvo.id,'done');ok(!!px&&G('tasks',px.id),'concluir cria a próxima etapa ('+(px&&px.k)+')');ok(sequenciaDias()===1,'sequência = 1 dia');await moverTarefa(alvo.id,'todo');ok(sequenciaDias()===0,'reabrir tira o dia da sequência');}
  {const velho={id:'dia_velha',cid:Store.co,ym:curYm,dep:'Fiscal',t:'x',k:'dia:docs',prazo:'2020-01-01',resp:'estagiario',status:'todo',s:[],dia:addDays(today,-1),ts:1};await Store.apply([['put','tasks',velho.id,velho]]);ok(!!G('tasks','dia_velha'),'tarefa velha criada');await rotinaDoDia();ok(!G('tasks','dia_velha'),'pendente de ontem é apagada na virada');
   const feita=Object.assign({},velho,{id:'dia_feita',status:'done'});await Store.apply([['put','tasks',feita.id,feita]]);await rotinaDoDia();ok(!!G('tasks','dia_feita'),'concluída de ontem fica no histórico');}
  const m=await maisUmaTarefa('estagiario');ok(!!m&&m.dia===today,'mais uma tarefa');
  let err=false;try{for(let i=0;i<6;i++)await maisUmaTarefa('estagiario')}catch(e){err=true}ok(err,'acaba o pool e avisa');}
 // central de dúvidas
 {ok(FAQ.length>=25&&FAQ.every(f=>f.q&&f.a&&f.t),'FAQ completa');const casos=[['como fecho o mes','fecho'],['nota de compra','compra'],['conciliacao do banco','concilia'],['meus dados sumiram','dados'],['exame crc','exame'],['o que e cfop','']];
  for(const [q,esp] of casos){const r=faqBuscar(q);ok(r.faq.length+r.gloss.length>0,'busca acha algo para: '+q);if(esp&&r.faq.length)ok(r.faq[0].q.toLowerCase().includes(esp),'1º resultado de "'+q+'" é pertinente ('+r.faq[0].q+')')}
  ok(faqBuscar('').faq.length===0,'busca vazia não retorna nada');ok(faqBuscar('zzzxxyy qqq').faq.length===0,'busca sem sentido não inventa');
  const l=whatsLink('como fecho o mês?','Fiscal');ok(l.startsWith('https://wa.me/5585999243146?text=')&&l.includes(encodeURIComponent('como fecho o mês?')),'link do WhatsApp correto');}
 console.log(falhas?'FALHAS: '+falhas:'  ok '+n+' verificações');
})().catch(e=>{console.log('ERRO FATAL',e.stack||e);process.exitCode=1});
`;
fs.writeFileSync(path.join(os.tmpdir(),'emet_run_core7.js'),src+'\n'+test);
