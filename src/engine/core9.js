/* ===== Emet · núcleo 9: rotina do dia por perfil, com tarefas encadeadas e sequência de estudo ===== */
/* Cada modelo: r=perfil, dep=departamento, t=título, s=passos, go=[módulo,aba,grupo,rótulo] (atalho para a tela),
   m=métrica contada no sistema e d=quanto precisa aumentar: a tarefa se conclui sozinha quando a ação é feita de verdade.
   ok=condição para a tarefa fazer sentido hoje; next=próxima etapa do fluxo. Sem "m", a tarefa é conferida e concluída à mão. */
const _vivos=s=>list('purchases').filter(p=>p.status===s).length;
const _nfFila=()=>list('nfs').filter(n=>['aguardando','autorizada'].includes(n.status)).length;
const _casadas=()=>list('extract').reduce((a,e)=>a+e.linhas.filter(l=>l.match).length,0);
const _abertas=()=>list('extract').reduce((a,e)=>a+e.linhas.filter(l=>!l.match).length,0);
const _respondidas=()=>Object.values(Prog.d.stats||{}).reduce((a,x)=>a+x.t,0);
const _cenOk=()=>Object.values(Prog.d.scen||{}).filter(x=>x.ok).length;
const _forn=()=>list('partners').filter(p=>p.papel!=='cliente').length;
const _env=n=>list('aprov').filter(a=>a.nome===n).length;
const _decididas=()=>list('aprov').filter(a=>a.status!=='pendente').length;
const _banco=()=>(list('bank')[0]||{}).id;
const DIA_TPL={
 /* ----- estagiário: tudo aqui está dentro da alçada do perfil ----- */
 cadFor:{r:'estagiario',dep:'Cadastros',t:()=>'Cadastrar um fornecedor novo',go:['cadastros','parc','ca','Abrir Cadastros'],m:_forn,s:['Abra Cadastros e estoque > Clientes e fornecedores e clique em Novo cadastro.','Papel: fornecedor. Preencha nome, UF e município.','O CNPJ precisa passar nos dígitos verificadores. Para treinar, use 11.222.333/0001-81.','Salve. A tarefa se conclui sozinha.'],next:null},
 cadProd:{r:'estagiario',dep:'Cadastros',t:()=>'Cadastrar um produto com NCM e unidade',go:['cadastros','prod','ca','Abrir Produtos'],m:()=>list('products').length,s:['Abra Cadastros e estoque > Produtos e estoque e clique em Novo produto.','NCM com 8 dígitos e unidade de medida corretas: erro aqui trava a nota depois.','Informe um preço de venda maior que zero. Alterar o preço depois é com o analista.','Salve. A tarefa se conclui sozinha.'],next:null},
 pedido:{r:'estagiario',dep:'Compras',t:()=>'Criar um pedido de compra ao fornecedor',go:['compras','','','Abrir Compras'],ok:()=>_forn()>0&&list('products').length>0,m:()=>list('purchases').length,s:['Abra Compras e clique em Novo pedido.','Escolha o fornecedor, o produto, a quantidade e o custo unitário.','Confira o total antes de salvar.','O pedido fica aguardando a nota. A entrada no estoque é do analista.'],next:'entrada'},
 rascVenda:{r:'estagiario',dep:'Fiscal',t:()=>'Preparar uma nota de venda (NF-e) como rascunho',go:['vendas','notas','vn','Abrir Vendas e notas'],ok:()=>list('products').length>0&&list('partners').some(p=>p.papel!=='fornecedor'),m:()=>list('nfs').length,s:['Abra Vendas e nova nota: clique em Nova NF-e.','Escolha o cliente, o produto e a quantidade.','Use "Conferir 100%" e corrija os erros que aparecerem (NCM, CFOP, totais).','Salve como rascunho. A tarefa se conclui sozinha.'],next:'envRev'},
 envRev:{r:'estagiario',dep:'Fiscal',t:()=>'Enviar a nota preparada para revisão do analista',go:['vendas','notas','vn','Abrir Vendas e notas'],m:_nfFila,s:['Abra o rascunho que você salvou.','Rode "Conferir 100%": só vai para revisão quem está sem erros.','Clique em "Enviar para revisão". Estagiário prepara, quem tem alçada transmite.'],next:'rev'},
 ofx:{r:'estagiario',dep:'Financeiro',t:()=>'Importar o extrato bancário do mês anterior',go:['financeiro','banco','fi','Abrir Bancos e conciliação'],ok:()=>!!_banco()&&!G('extract',extId(_banco(),addMonths(curYm,-1))),m:()=>list('extract').length,s:['Abra Financeiro > Bancos e conciliação e escolha o mês anterior na competência.','Clique em importar o extrato OFX. Use o exemplo do sistema se não tiver um arquivo.','Confira o número de linhas importadas.'],next:'conc3'},
 conc3:{r:'estagiario',dep:'Financeiro',t:()=>'Conciliar 3 linhas do extrato com o sistema',go:['financeiro','banco','fi','Abrir Bancos e conciliação'],ok:()=>_abertas()>=3,m:_casadas,d:3,s:['Abra Bancos e conciliação no mês do extrato.','Para cada linha sem par, case com o título certo ou use "Lançar em uma conta" (tarifa, rendimento, energia...).','O sistema sugere a conta e aprende com o que você escolhe.','Concilie 3 linhas. A tarefa se conclui sozinha.'],next:'conc2'},
 pendencia:{r:'estagiario',dep:'Escritório',t:()=>'Registrar uma pendência para a equipe',go:['gestao','pend','ge','Abrir Pendências'],m:()=>list('pend').length,s:['Abra Gestão e auditoria > Pendências e clique em Nova pendência.','Escreva o que está faltando e para quem (por exemplo: "Extrato do banco X aguardando o cliente").','Seja específico: pendência vaga ninguém resolve.'],next:null},
 solic:{r:'estagiario',dep:'Escritório',t:c=>c.reqs?'Pedir mais um documento ao cliente ('+c.reqs+' já em aberto)':'Pedir um documento do mês ao cliente',go:['portal','','','Abrir Portal do cliente'],ok:()=>list('clients').length>0,m:()=>list('reqs').length,s:['Abra Portal do cliente e use o botão de solicitar documento.','Escolha o cliente, escreva o que precisa e defina um prazo.','Seja claro: "Extrato de novembro do Banco X em PDF ou OFX".'],next:null},
 horas:{r:'estagiario',dep:'Escritório',t:()=>'Apontar as horas trabalhadas hoje',go:['escritorio','hon','es','Abrir Honorários e horas'],ok:()=>list('clients').length>0,m:()=>list('horas').length,s:['Abra Escritório > Honorários e horas e clique em Apontar horas.','Escolha o cliente, o departamento, a data e quantas horas levou.','Descreva o que fez em uma frase. É assim que o escritório sabe se o cliente dá lucro.'],next:null},
 quiz:{r:'estagiario',dep:'Estudo',t:()=>'Responder 5 questões na Academia',go:['academia','quiz','ac','Abrir Quiz'],m:_respondidas,d:5,s:['Abra Academia > Quiz (ou Casos práticos).','Responda 5 questões e leia a explicação de cada uma, inclusive as que acertar.','A tarefa se conclui sozinha.'],next:null},
 treino:{r:'estagiario',dep:'Estudo',t:()=>'Resolver um cenário da Caça ao erro',go:['academia','cacar','ac','Abrir Caça ao erro'],ok:()=>typeof isTreino==='function'&&isTreino(),m:_cenOk,s:['Abra Academia > Caça ao erro e plante um cenário.','Ache o problema, corrija pelo caminho certo no sistema e clique em Verificar.','Só conta quando a verificação passa.'],next:null},
 /* ----- estagiário com alçada de analista: a ação vai para aprovação ----- */
 sApur:{r:'estagiario',dep:'Fiscal',t:()=>'Apurar os impostos do mês e enviar para aprovação',go:['fiscal','apur','fi2','Abrir Apuração'],ok:()=>{const m=addMonths(curYm,-1);return !G('apur',m)&&list('nfs').some(n=>n.status==='autorizada')},m:()=>_env('apurar'),s:['Abra Fiscal > Apuração e escolha o mês anterior.','Rode a apuração: o sistema não executa, envia para o analista aprovar.','Acompanhe em Gestão > Aprovações. Se for reprovada, leia o motivo e refaça.'],next:null},
 sBaixa:{r:'estagiario',dep:'Financeiro',t:()=>'Dar baixa em um título pago e enviar para aprovação',go:['financeiro','pagar','fi','Abrir Contas a pagar'],ok:()=>list('titles').some(t=>t.status==='aberto'),m:()=>_env('pagarTitulo'),s:['Abra Financeiro > A pagar (ou A receber) e escolha um título em aberto.','Registre a baixa: o sistema envia para aprovação em vez de baixar.','Confira a data e o valor antes de enviar.'],next:null},
 sLanc:{r:'estagiario',dep:'Contábil',t:()=>'Fazer um lançamento contábil manual e enviar para aprovação',go:['contabil','diario','ct','Abrir Diário'],m:()=>_env('lancManual'),s:['Aperte F2 (ou use Contabilidade > Diário).','Débito e crédito precisam fechar. Escreva um histórico claro.','Ao salvar, o lançamento vai para o analista aprovar.'],next:null},
 sFolha:{r:'estagiario',dep:'Pessoal',t:()=>'Processar a folha do mês e enviar para aprovação',go:['folha','proc','fo','Abrir Processar folha'],ok:()=>list('emps').length>0&&!G('payroll',addMonths(curYm,-1)),m:()=>_env('lancarFolha'),s:['Abra Folha e pessoas > Processar folha, mês anterior.','Confira faltas e horas extras antes.','O lançamento da folha vai para aprovação.'],next:null},
 /* ----- etapas seguintes do fluxo (conferência manual) ----- */
 entrada:{r:'analista',dep:'Compras',t:()=>'Dar entrada em uma compra após a conferência de 3 vias',go:['compras','','','Abrir Compras'],ok:()=>list('purchases').some(p=>['pedido','nota'].includes(p.status)),m:()=>_vivos('entrada'),s:['Abra Compras e abra o pedido criado pelo estagiário.','Registre a nota recebida e confira as 3 vias (pedido, nota, o que chegou).','Dê entrada só se tudo bater; senão, recuse a nota.'],next:'conf'},
 conf:{r:'estagiario',dep:'Contábil',t:()=>'Conferir o lançamento da compra no Diário (só leitura)',go:['contabil','diario','ct','Abrir Diário'],s:['Abra Contabilidade > Diário e ache o lançamento da entrada.','Débito em estoque e crédito em fornecedores? O valor bate com a nota?','Se algo estiver errado, avise o analista: estorno é com ele.'],next:'arq'},
 arq:{r:'estagiario',dep:'Contábil',t:()=>'Arquivar o comprovante no pacote do mês',go:['gestao','pacote','ge','Abrir Pacote mensal'],s:['Abra Gestão > Pacote mensal.','Confirme que a nota e o comprovante da compra estão na lista do mês.'],next:null},
 rev:{r:'analista',dep:'Fiscal',t:()=>'Revisar a nota enviada pelo estagiário',go:['vendas','fila','vn','Abrir Fila de aprovação'],m:()=>list('nfs').filter(n=>n.status==='autorizada').length,s:['Abra Vendas e notas > Fila de aprovação.','Releia CFOP, CST e destaque de impostos.','Aprove e transmita, ou devolva com o motivo.'],next:null},
 conc2:{r:'analista',dep:'Contábil',t:()=>'Concluir a conciliação revisando o que o estagiário preparou',go:['financeiro','banco','fi','Abrir Bancos e conciliação'],s:['O saldo do extrato bate com o razão do banco?','Revise as linhas lançadas pelo estagiário e conclua a conciliação.'],next:null},
 /* ----- quem aprova ----- */
 aprovar:{r:'analista',dep:'Escritório',t:()=>'Conferir e decidir os pedidos que o estagiário enviou',go:['gestao','aprov','ge','Abrir Aprovações'],ok:()=>pendentesAprov().length>0,m:_decididas,s:['Abra Gestão > Aprovações.','Leia o pedido e os detalhes: está certo e completo?','Aprove (executa) ou reprove com o motivo.'],next:null},
 aprovarD:{r:'diretor',dep:'Escritório',t:()=>'Conferir e decidir os pedidos aguardando aprovação',go:['gestao','aprov','ge','Abrir Aprovações'],ok:()=>pendentesAprov().length>0,m:_decididas,s:['Abra Gestão > Aprovações.','Aprove ou reprove com o motivo.'],next:null},
 aprovarC:{r:'contador',dep:'Escritório',t:()=>'Conferir e decidir os pedidos aguardando aprovação',go:['gestao','aprov','ge','Abrir Aprovações'],ok:()=>pendentesAprov().length>0,m:_decididas,s:['Abra Gestão > Aprovações.','Aprove ou reprove com o motivo.'],next:null},
 /* ----- analista, diretor e contador ----- */
 apur:{r:'analista',dep:'Fiscal',t:()=>'Apurar os impostos do mês e conferir as guias',go:['fiscal','apur','fi2','Abrir Apuração'],ok:()=>!G('apur',addMonths(curYm,-1))&&list('nfs').some(n=>n.status==='autorizada'),m:()=>list('apur').length,s:['Todas as notas do mês foram lançadas?','Rode a apuração em Fiscal > Apuração, mês anterior.','Confira se a guia gerada bate com o título no Financeiro.'],next:'guia'},
 apurRev:{r:'analista',dep:'Fiscal',t:()=>'Revisar a apuração do mês anterior contra as notas',go:['fiscal','apur','fi2','Abrir Apuração'],ok:()=>!!G('apur',addMonths(curYm,-1)),s:['Compare a receita apurada com as notas autorizadas do mês.','A alíquota e o anexo/regime estão corretos?','Anote divergências para o diretor.'],next:null},
 guia:{r:'analista',dep:'Fiscal',t:()=>'Enviar as guias ao cliente com o vencimento',s:['Registre o envio na pasta do cliente.','Destaque a data de vencimento.'],next:null},
 folha:{r:'analista',dep:'Pessoal',t:()=>'Processar a folha de pagamento do mês',go:['folha','proc','fo','Abrir Processar folha'],ok:()=>list('emps').length>0&&!G('payroll',addMonths(curYm,-1)),m:()=>list('payroll').length,s:['Confira faltas, atestados e horas extras.','Registre afastamentos antes de lançar.','Processe a folha e confira INSS, FGTS e IRRF.'],next:null},
 folhaRev:{r:'analista',dep:'Pessoal',t:()=>'Revisar a folha lançada: encargos e comparação com o mês anterior',go:['folha','proc','fo','Abrir Processar folha'],ok:()=>!!G('payroll',addMonths(curYm,-1)),s:['Compare o bruto com o mês anterior.','Confira INSS, FGTS e IRRF por funcionário.'],next:null},
 venc:{r:'analista',dep:'Financeiro',t:c=>c.vencidos?'Tratar '+c.vencidos+' título(s) vencido(s): dar baixa no que foi pago':'Dar baixa em um título em aberto',go:['financeiro','pagar','fi','Abrir Contas a pagar'],ok:()=>list('titles').some(t=>t.status==='aberto'),m:()=>list('titles').filter(t=>t.status==='pago').length,s:['Abra Financeiro > A pagar (ou A receber).','Escolha um título em aberto e registre a baixa com a data e o banco certos.','Avise o cliente se houver atraso.'],next:null},
 entregaA:{r:'analista',dep:'Fiscal',t:()=>'Registrar a entrega de uma obrigação do mês',go:['fiscal','obrig','fi2','Abrir Obrigações'],ok:()=>obrigacoes(addMonths(curYm,-1)).some(o=>o.status==='pendente'),m:()=>list('obr').length,s:['Abra Fiscal > Obrigações e veja o que está pendente.','Algumas pedem a apuração feita antes.','Registre a entrega com o número do recibo.'],next:null},
 entregaC:{r:'contador',dep:'Fiscal',t:()=>'Registrar a entrega de uma obrigação do mês',go:['fiscal','obrig','fi2','Abrir Obrigações'],ok:()=>obrigacoes(addMonths(curYm,-1)).some(o=>o.status==='pendente'),m:()=>list('obr').length,s:['Abra Fiscal > Obrigações e veja o que está pendente.','Gere e confira o arquivo em SPED e declarações antes.','Registre a entrega com o número do recibo.'],next:null},
 dre:{r:'analista',dep:'Contábil',t:()=>'Revisar a DRE do mês e comparar com o anterior',go:['contabil','dre','ct','Abrir DRE'],s:['A receita bate com as notas do mês?','Alguma despesa fora do padrão?','Anote o que o diretor deve saber.'],next:null},
 cadRev:{r:'analista',dep:'Cadastros',t:()=>'Conferir os cadastros de clientes e fornecedores (CNPJ e inscrição estadual)',go:['cadastros','parc','ca','Abrir Cadastros'],s:['Procure cliente contribuinte sem IE e CNPJ estranho.','Cadastro errado trava as notas depois.'],next:null},
 estq:{r:'analista',dep:'Cadastros',t:()=>'Conferir produtos abaixo do estoque mínimo',go:['cadastros','prod','ca','Abrir Produtos e estoque'],s:['Veja os produtos abaixo do mínimo.','Sugira pedidos de compra ao diretor.'],next:null},
 fluxo:{r:'analista',dep:'Financeiro',t:()=>'Olhar o fluxo de caixa dos próximos 30 dias',go:['financeiro','fluxo','fi','Abrir Fluxo de caixa'],s:['Há semana com saída maior que entrada?','Avise o diretor se faltar caixa.'],next:null},
 imob:{r:'analista',dep:'Contábil',t:()=>'Revisar o imobilizado e a depreciação',go:['contabil','imob','ct','Abrir Imobilizado'],s:['Todos os bens têm vida útil e taxa?','A depreciação do mês foi lançada?'],next:null},
 livro:{r:'analista',dep:'Fiscal',t:()=>'Conferir os livros de entrada e saída',go:['fiscal','livro','fi2','Abrir Livros'],s:['Os totais batem com as notas?','Nota cancelada ou duplicada aparece?'],next:null},
 rentab:{r:'diretor',dep:'Escritório',t:()=>'Ver a rentabilidade por cliente do escritório',go:['escritorio','hon','es','Abrir Honorários e horas'],s:['Qual cliente dá mais horas que honorário?','Decida se reajusta o honorário ou muda o escopo.'],next:null},
 bal:{r:'analista',dep:'Contábil',t:()=>'Revisar o balancete e as contas de transição',s:['O balancete fecha (débitos = créditos)?','Há saldo estranho em conta de transição?','Lance depreciação e provisões.'],next:null},
 aprov:{r:'diretor',dep:'Fiscal',t:c=>c.aguard?'Aprovar ou devolver '+c.aguard+' nota(s) aguardando':'Revisar as notas emitidas na semana',s:['Abra as notas aguardando aprovação.','Autorize só sem erro na validação.','Devolva com o motivo escrito.'],next:null},
 prazos:{r:'diretor',dep:'Fiscal',t:()=>'Olhar o calendário de prazos dos próximos 10 dias',s:['Abra Obrigações e veja o que vence.','Quem está atrasado? Cobre o responsável.'],next:null},
 inad:{r:'diretor',dep:'Financeiro',t:c=>c.vencidos?'Analisar a inadimplência ('+c.vencidos+' título(s) vencido(s))':'Conferir a saúde do caixa',s:['Veja o fluxo de caixa dos próximos 30 dias.','Há risco de faltar caixa?'],next:null},
 fech:{r:'diretor',dep:'Contábil',t:()=>'Verificar se o mês anterior já pode ser fechado',s:['Apuração feita, conciliação ok, balancete fechando.','Se tudo ok, feche o mês.'],next:null},
 obr:{r:'contador',dep:'Fiscal',t:c=>c.obrPend?'Revisar '+c.obrPend+' obrigação(ões) ainda pendente(s)':'Revisar as obrigações acessórias do mês',s:['Confira cada arquivo gerado antes de transmitir.','Registre o recibo da entrega.'],next:null},
 cert:{r:'contador',dep:'Contábil',t:()=>'Revisar o balanço e a DRE do período',s:['Ativo = Passivo + PL?','O resultado faz sentido para o negócio?'],next:null}
};
const DIA_POOL={estagiario:['cadFor','cadProd','pedido','rascVenda','sApur','ofx','conc3','sBaixa','pendencia','sLanc','solic','sFolha','horas','quiz','treino'],analista:['aprovar','apur','apurRev','folha','folhaRev','venc','entregaA','bal','dre','cadRev','estq','fluxo','imob','livro'],diretor:['aprovarD','aprov','prazos','inad','fech','dre','fluxo','rentab'],contador:['aprovarC','obr','entregaC','cert','dre','livro']};
const _elegiveis=role=>(DIA_POOL[role]||[]).filter(k=>{const T=DIA_TPL[k];try{return !T.ok||T.ok()}catch(e){return false}});
function diaCtx(){
 const ym=addMonths(curYm,-1);let obrPend=0;try{obrPend=obrigacoes(ym).filter(o=>o.status==='pendente').length}catch(e){}
 return{pedidos:list('purchases').filter(p=>p.status==='pedido').length,rascunhos:list('nfs').filter(n=>n.status==='rascunho').length,
  reqs:list('reqs').filter(r=>r.status==='pendente').length,vencidos:list('titles').filter(t=>t.status==='aberto'&&t.venc<today).length,
  aguard:list('nfs').filter(n=>n.status==='aguardando').length,obrPend};
}
function diaTask(key,role,extra){const T=DIA_TPL[key],id='dia_'+today+'_'+(T.r)+'_'+key+(extra||'');
 let vb=null;try{if(T.m)vb=T.m()}catch(e){}
 return{id,cid:Store.co,ym:curYm,dep:T.dep,t:T.t(diaCtx()),k:'dia:'+key,prazo:today,resp:T.r,status:'todo',s:T.s,dia:today,vb,ts:Date.now()}}
/* gera a rotina de hoje (3 por perfil). Idempotente. Retorna quantas criou. */
async function rotinaDoDia(){
 need('tarefas');if(!CFG())return 0;const ops=[];const dn=Math.floor(Date.parse(today)/86400000);
 Object.keys(DIA_POOL).forEach(role=>{const pool=_elegiveis(role),n=Math.min(3,pool.length);for(let i=0;i<n;i++){const key=pool[(dn+i)%pool.length],t=diaTask(key,role);if(!G('tasks',t.id))ops.push(['put','tasks',t.id,t])}});
 /* virada do dia: o que não foi concluído some; o que foi concluído fica 30 dias de histórico */
 const lim=addDays(today,-30);let limpas=0;
 list('tasks').forEach(t=>{if(!/^dia:/.test(t.k||'')||!t.dia||t.dia>=today)return;if(t.status!=='done'||t.dia<lim){ops.push(['del','tasks',t.id]);limpas++}});
 if(!ops.length)return 0;await Store.apply(ops);return ops.length-limpas}
/* mais uma tarefa do perfil, fora da rotina inicial */
/* gera novas atividades fora da rotina inicial: primeiro tipos ainda não dados hoje, depois repete os que se fazem de verdade no sistema */
const MAIS_LIMITE=24;
async function maisTarefas(role,n){
 need('tarefas');n=n||1;const feitas=()=>list('tasks').filter(t=>t.dia===today&&t.resp===role);
 const extras=feitas().filter(t=>/_x\d+$/.test(t.id)).length;if(extras>=MAIS_LIMITE)E('Você já gerou muitas atividades extras hoje ('+MAIS_LIMITE+'). Conclua algumas, ou volte amanhã para uma rotina nova.');
 const pool=_elegiveis(role);if(!pool.length)E('Não há atividades disponíveis para o seu perfil agora. Faça algo no sistema e tente de novo.');
 const ops=[],out=[],ja=new Set(feitas().map(t=>t.k));
 const novos=pool.filter(k=>!ja.has('dia:'+k)),rep=pool.filter(k=>ja.has('dia:'+k));
 const rep2=rep.filter(k=>DIA_TPL[k].m).concat(rep.filter(k=>!DIA_TPL[k].m));
 const ordem=novos.concat(rep2);
 for(let i=0;i<n&&extras+out.length<MAIS_LIMITE;i++){const key=ordem[i%ordem.length],cont=feitas().filter(t=>t.k==='dia:'+key).length+out.filter(t=>t.k==='dia:'+key).length;
  const t=diaTask(key,role,cont?'_x'+cont:'');if(G('tasks',t.id)||out.some(o=>o.id===t.id)){t.id+='_x'+(cont+1+i)}out.push(t);ops.push(['put','tasks',t.id,t])}
 await Store.apply(ops);return out}
async function maisUmaTarefa(role){return (await maisTarefas(role,1))[0]}
/* encadeamento: ao concluir, cria a próxima etapa */
function proximaDaCadeia(t){if(!t||!/^dia:/.test(t.k||'')||t.prox)return null;const T=DIA_TPL[t.k.slice(4)];if(!T||!T.next)return null;return diaTask(T.next,t.resp,'_'+t.id.slice(-6))}
/* sequência de dias de estudo */
function diaMarcar(delta){const d=Prog.d.dias||(Prog.d.dias={});d[today]=Math.max(0,(d[today]||0)+delta);Prog.save()}
function sequenciaDias(){const d=Prog.d.dias||{};let n=0,k=today;if(!d[k])k=addDays(today,-1);while(d[k]>0){n++;k=addDays(k,-1)}return n}

/* conclusão automática: quando a métrica de uma tarefa do dia sobe o tanto pedido, ela é concluída */
let _dvBusy=false;
async function diaVerificar(){
 if(_dvBusy||!Me.write||Me.role==='cliente'||!CFG())return;_dvBusy=true;const feitas=[];
 try{for(const t of list('tasks').filter(x=>x.dia===today&&x.status!=='done'&&x.vb!=null)){const T=DIA_TPL[String(t.k).slice(4)];if(!T||!T.m)continue;let v;try{v=T.m()}catch(e){continue}
   if(v>=t.vb+(T.d||1)){const p=await moverTarefa(t.id,'done');feitas.push({t,p})}}}catch(e){}finally{_dvBusy=false}
 return feitas}
