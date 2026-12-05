/* ===== Emet · núcleo 9: rotina do dia por perfil, com tarefas encadeadas e sequência de estudo ===== */
const DIA_TPL={
 lanc:{r:'estagiario',dep:'Contábil',t:c=>c.pedidos?'Lançar a entrada de compra em aberto ('+c.pedidos+' pedido(s) esperando)':'Lançar uma nota de compra do dia',s:['Abra Compras e confira o pedido com a nota recebida (3 vias).','Dê entrada somente se quantidade, valor e CNPJ baterem.','Recuse a nota se houver divergência.'],next:'conf'},
 conf:{r:'estagiario',dep:'Contábil',t:()=>'Conferir o lançamento feito no Diário',s:['Abra Contabilidade, Diário e ache o lançamento.','Débito e crédito estão nas contas certas?','Corrija por estorno, nunca apagando.'],next:'arq'},
 arq:{r:'estagiario',dep:'Contábil',t:()=>'Arquivar o comprovante no pacote do mês',s:['Anexe a nota e o comprovante ao fechamento do mês.','Nome do arquivo com data e fornecedor.'],next:null},
 rasc:{r:'estagiario',dep:'Fiscal',t:c=>c.rascunhos?'Conferir '+c.rascunhos+' nota(s) em rascunho antes de emitir':'Emitir e conferir uma nota de venda de treino',s:['Valide a nota até não haver erros.','Confira NCM, CFOP e totais.','Envie para revisão se você for estagiário.'],next:'rev'},
 rev:{r:'analista',dep:'Fiscal',t:()=>'Revisar a nota enviada pelo estagiário',s:['Releia CFOP, CST e destaque de impostos.','Autorize ou devolva com o motivo.'],next:null},
 conc:{r:'estagiario',dep:'Contábil',t:()=>'Conciliar as linhas pendentes do extrato bancário',s:['Importe o OFX do mês se ainda não importou.','Case cada linha com o título certo.','Lance tarifas e rendimentos nas contas próprias.'],next:'conc2'},
 conc2:{r:'analista',dep:'Contábil',t:()=>'Conferir a conciliação e o saldo do banco',s:['O saldo do extrato bate com o razão do banco?','Anote diferenças para investigar.'],next:null},
 docs:{r:'estagiario',dep:'Fiscal',t:c=>c.reqs?'Cobrar '+c.reqs+' documento(s) pendente(s) do cliente':'Pedir ao cliente os documentos do mês',s:['Veja Solicitações ao cliente.','Registre o que falta e o prazo.','Receba o que chegou e marque como conferido.'],next:null},
 apur:{r:'analista',dep:'Fiscal',t:()=>'Apurar os impostos do mês e conferir as guias',s:['Todas as notas do mês foram lançadas?','Rode a apuração em Fiscal.','Confira se a guia gerada bate com o título no Financeiro.'],next:'guia'},
 guia:{r:'analista',dep:'Fiscal',t:()=>'Enviar as guias ao cliente com o vencimento',s:['Registre o envio na pasta do cliente.','Destaque a data de vencimento.'],next:null},
 folha:{r:'analista',dep:'Pessoal',t:()=>'Revisar a folha: faltas, horas extras e encargos',s:['Compare o bruto com o mês anterior.','Confira INSS, FGTS e IRRF.','Registre afastamentos antes de lançar.'],next:null},
 venc:{r:'analista',dep:'Financeiro',t:c=>c.vencidos?'Tratar '+c.vencidos+' título(s) vencido(s)':'Revisar os títulos que vencem esta semana',s:['Veja Financeiro, Contas a pagar e receber.','Dê baixa no que foi pago.','Avise o cliente sobre atrasos.'],next:null},
 bal:{r:'analista',dep:'Contábil',t:()=>'Revisar o balancete e as contas de transição',s:['O balancete fecha (débitos = créditos)?','Há saldo estranho em conta de transição?','Lance depreciação e provisões.'],next:null},
 aprov:{r:'diretor',dep:'Fiscal',t:c=>c.aguard?'Aprovar ou devolver '+c.aguard+' nota(s) aguardando':'Revisar as notas emitidas na semana',s:['Abra as notas aguardando aprovação.','Autorize só sem erro na validação.','Devolva com o motivo escrito.'],next:null},
 prazos:{r:'diretor',dep:'Fiscal',t:()=>'Olhar o calendário de prazos dos próximos 10 dias',s:['Abra Obrigações e veja o que vence.','Quem está atrasado? Cobre o responsável.'],next:null},
 inad:{r:'diretor',dep:'Financeiro',t:c=>c.vencidos?'Analisar a inadimplência ('+c.vencidos+' título(s) vencido(s))':'Conferir a saúde do caixa',s:['Veja o fluxo de caixa dos próximos 30 dias.','Há risco de faltar caixa?'],next:null},
 fech:{r:'diretor',dep:'Contábil',t:()=>'Verificar se o mês anterior já pode ser fechado',s:['Apuração feita, conciliação ok, balancete fechando.','Se tudo ok, feche o mês.'],next:null},
 obr:{r:'contador',dep:'Fiscal',t:c=>c.obrPend?'Revisar '+c.obrPend+' obrigação(ões) ainda pendente(s)':'Revisar as obrigações acessórias do mês',s:['Confira cada arquivo gerado antes de transmitir.','Registre o recibo da entrega.'],next:null},
 cert:{r:'contador',dep:'Contábil',t:()=>'Revisar o balanço e a DRE do período',s:['Ativo = Passivo + PL?','O resultado faz sentido para o negócio?'],next:null}
};
const DIA_POOL={estagiario:['lanc','rasc','conc','docs'],analista:['apur','folha','venc','bal'],diretor:['aprov','prazos','inad','fech'],contador:['obr','cert']};
function diaCtx(){
 const ym=addMonths(curYm,-1);let obrPend=0;try{obrPend=obrigacoes(ym).filter(o=>o.status==='pendente').length}catch(e){}
 return{pedidos:list('purchases').filter(p=>p.status==='pedido').length,rascunhos:list('nfs').filter(n=>n.status==='rascunho').length,
  reqs:list('reqs').filter(r=>r.status==='pendente').length,vencidos:list('titles').filter(t=>t.status==='aberto'&&t.venc<today).length,
  aguard:list('nfs').filter(n=>n.status==='aguardando').length,obrPend};
}
function diaTask(key,role,extra){const T=DIA_TPL[key],id='dia_'+today+'_'+(T.r)+'_'+key+(extra||'');
 return{id,cid:Store.co,ym:curYm,dep:T.dep,t:T.t(diaCtx()),k:'dia:'+key,prazo:today,resp:T.r,status:'todo',s:T.s,dia:today,ts:Date.now()}}
/* gera a rotina de hoje (3 por perfil). Idempotente. Retorna quantas criou. */
async function rotinaDoDia(){
 need('tarefas');if(!CFG())return 0;const ops=[];const dn=Math.floor(Date.parse(today)/86400000);
 Object.entries(DIA_POOL).forEach(([role,pool])=>{const n=Math.min(3,pool.length);for(let i=0;i<n;i++){const key=pool[(dn+i)%pool.length],t=diaTask(key,role);if(!G('tasks',t.id))ops.push(['put','tasks',t.id,t])}});
 /* virada do dia: o que não foi concluído some; o que foi concluído fica 30 dias de histórico */
 const lim=addDays(today,-30);let limpas=0;
 list('tasks').forEach(t=>{if(!/^dia:/.test(t.k||'')||!t.dia||t.dia>=today)return;if(t.status!=='done'||t.dia<lim){ops.push(['del','tasks',t.id]);limpas++}});
 if(!ops.length)return 0;await Store.apply(ops);return ops.length-limpas}
/* mais uma tarefa do perfil, fora da rotina inicial */
async function maisUmaTarefa(role){
 need('tarefas');const pool=DIA_POOL[role]||[];const ja=new Set(list('tasks').filter(t=>t.dia===today&&t.resp===role).map(t=>t.k));
 const key=pool.find(k=>!ja.has('dia:'+k));if(!key)E('Você já recebeu todos os tipos de tarefa de hoje. Volte amanhã para uma rotina nova.');
 const t=diaTask(key,role);await Store.apply([['put','tasks',t.id,t]]);return t}
/* encadeamento: ao concluir, cria a próxima etapa */
function proximaDaCadeia(t){if(!t||!/^dia:/.test(t.k||'')||t.prox)return null;const T=DIA_TPL[t.k.slice(4)];if(!T||!T.next)return null;return diaTask(T.next,t.resp,'_'+t.id.slice(-6))}
/* sequência de dias de estudo */
function diaMarcar(delta){const d=Prog.d.dias||(Prog.d.dias={});d[today]=Math.max(0,(d[today]||0)+delta);Prog.save()}
function sequenciaDias(){const d=Prog.d.dias||{};let n=0,k=today;if(!d[k])k=addDays(today,-1);while(d[k]>0){n++;k=addDays(k,-1)}return n}
