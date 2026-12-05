'use strict';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const brl=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n||0);
const pct=(n,d=2)=>n.toFixed(d).replace('.',',')+'%';
const num=s=>{if(typeof s==='number')return s;s=String(s==null?'':s).trim();if(!s)return 0;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const v=parseFloat(s);return isNaN(v)?0:v};
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=s=>String(s==null?'':s).replace(/\D/g,'');
const pad=(s,n)=>String(s).padStart(n,'0');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const today=new Date().toLocaleDateString('sv-SE');
const fmtData=iso=>iso?iso.split('-').reverse().join('/'):'';
const UFS={AC:12,AL:27,AP:16,AM:13,BA:29,CE:23,DF:53,ES:32,GO:52,MA:21,MT:51,MS:50,MG:31,PA:15,PB:25,PR:41,PE:26,PI:22,RJ:33,RN:24,RS:43,RO:11,RR:14,SC:42,SP:35,SE:28,TO:17};
const SSE=['SP','RJ','MG','PR','SC','RS'];
const aliqInter=(o,d)=>(SSE.includes(o)&&!SSE.includes(d))?7:12;
const CFOP={'5101':'Venda de produção do estabelecimento','5102':'Venda de mercadoria adquirida de terceiros','5403':'Venda com ST (contribuinte substituto)','5405':'Venda com ST (substituído)','5949':'Outra saída não especificada','5202':'Devolução de compra para comercialização','5910':'Remessa em bonificação, doação ou brinde','6101':'Venda de produção do estabelecimento','6102':'Venda de mercadoria adquirida de terceiros','6403':'Venda com ST (contribuinte substituto)','6404':'Venda com ST já retida anteriormente','6949':'Outra saída não especificada','6202':'Devolução de compra para comercialização','6910':'Remessa em bonificação, doação ou brinde'};
const CSOSN=['101','102','103','201','202','203','300','400','500','900'];
const CST=['00','10','20','30','40','41','50','51','60','70','90'];
const SEM_DESTAQUE=['30','40','41','50','60','101','102','103','300','400','500'];
function cnpjOk(s){s=digits(s);if(s.length!==14||/^(\d)\1+$/.test(s))return false;const c=n=>{const w=n===12?[5,4,3,2,9,8,7,6,5,4,3,2]:[6,5,4,3,2,9,8,7,6,5,4,3,2];let t=0;for(let i=0;i<n;i++)t+=+s[i]*w[i];const r=t%11;return r<2?0:11-r};return c(12)===+s[12]&&c(13)===+s[13]}
function cpfOk(s){s=digits(s);if(s.length!==11||/^(\d)\1+$/.test(s))return false;const c=n=>{let t=0;for(let i=0;i<n;i++)t+=+s[i]*(n+1-i);const r=(t*10)%11;return r===10?0:r};return c(9)===+s[9]&&c(10)===+s[10]}
function dvChave(b){let w=2,s=0;for(let i=b.length-1;i>=0;i--){s+=+b[i]*w;w=w===9?2:w+1}const r=s%11;return String(r<2?0:11-r)}
function gerarChave(n){const cuf=UFS[n.e.uf];const aamm=n.h.data.slice(2,4)+n.h.data.slice(5,7);const cnf=pad(String((+n.h.numero*7919+104729)%100000000),8);const base=pad(cuf,2)+aamm+digits(n.e.cnpj)+'55'+pad(+n.h.serie,3)+pad(+n.h.numero,9)+'1'+cnf;return base+dvChave(base)}
const grupos4=s=>s.replace(/(\d{4})(?=\d)/g,'$1 ');
const SN={
 I:{n:'Anexo I: comércio',f:[[180000,4,0],[360000,7.3,5940],[720000,9.5,13860],[1800000,10.7,22500],[3600000,14.3,87300],[4800000,19,378000]]},
 II:{n:'Anexo II: indústria',f:[[180000,4.5,0],[360000,7.8,5940],[720000,10,13860],[1800000,11.2,22500],[3600000,14.7,85500],[4800000,30,720000]]},
 III:{n:'Anexo III: serviços (sem o fator r)',f:[[180000,6,0],[360000,11.2,9360],[720000,13.5,17640],[1800000,16,35640],[3600000,21,125640],[4800000,33,648000]]}
};
const TRILHAS=[
 {t:'Partidas dobradas e natureza das contas',para:'Estagiário',b:['Todo fato tem pelo menos um débito e um crédito de mesmo valor.','Ativo e Despesa aumentam a débito. Passivo, Patrimônio Líquido e Receita aumentam a crédito.','Retificadoras têm natureza contrária à da conta principal (depreciação acumulada é credora).','Equação base: Ativo = Passivo + Patrimônio Líquido.']},
 {t:'Regime de competência',para:'Estagiário',b:['Receita e despesa pertencem ao período em que o fato ocorre, não ao dia em que o dinheiro entra ou sai.','Por isso existem provisões (salários, férias) e contas a pagar e a receber.','O Simples e o Presumido têm particularidades de caixa e competência: confirme com a contabilidade.']},
 {t:'Anatomia da NF-e e a chave de acesso',para:'Estagiário',b:['A chave tem 44 dígitos: UF (2), ano e mês (4), CNPJ do emitente (14), modelo (2), série (3), número (9), tipo de emissão (1), código numérico (8) e dígito verificador (1).','O dígito verificador usa módulo 11 e denuncia chave digitada errada.','NF-e circula mercadoria (ICMS). Serviço vai em NFS-e, emitida pela prefeitura (ISS).']},
 {t:'CFOP, CST e CSOSN',para:'Analista',b:['CFOP diz a natureza da operação: 5 interna, 6 interestadual, 7 exportação.','Quem é do Simples usa CSOSN (3 dígitos). Quem é do Lucro Presumido ou Real usa CST (2 dígitos).','Códigos sem destaque de ICMS (isento, suspenso, ST anterior, Simples sem crédito) exigem base, alíquota e valor zerados.']},
 {t:'ICMS interestadual e DIFAL',para:'Analista',b:['Mercadoria nacional: 12% como regra. 7% quando sai do Sul ou Sudeste (exceto ES) para Norte, Nordeste, Centro-Oeste ou ES. Importados: 4%.','Venda interestadual a consumidor final não contribuinte tem partilha do imposto (DIFAL) entre as UFs.','A alíquota interna depende de cada UF: consulte o regulamento do estado.']},
 {t:'Simples Nacional',para:'Analista',b:['O enquadramento usa a RBT12: receita bruta dos últimos 12 meses.','Alíquota efetiva = (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12.','Cada atividade cai em um anexo. Serviços podem depender do fator r.','Limite geral de R$ 4,8 milhões por ano.']},
 {t:'Lucro Presumido',para:'Diretor',b:['IRPJ e CSLL incidem sobre uma margem presumida da receita, não sobre o lucro real.','Comércio e indústria: 8% para IRPJ e 12% para CSLL. Serviços em geral: 32% para ambos.','IRPJ: 15% mais adicional de 10% sobre a base que passa de R$ 60.000 no trimestre. CSLL: 9%.','PIS (0,65%) e COFINS (3%) cumulativos, sobre a receita.']},
 {t:'Conciliação e fechamento mensal',para:'Analista',b:['Ordem: conciliações, provisões e depreciação, apuração de impostos, balancete, DRE, envio.','Diferenças antigas sem explicação são o primeiro lugar onde auditores olham.']},
 {t:'Controles internos e segregação de funções',para:'Diretor',b:['Quem prepara não aprova. Quem registra não paga.','Alçadas por valor definem quem libera o quê.','Este sistema reflete isso: o estagiário prepara, o analista transmite, o diretor aprova e cancela.']},
 {t:'Obrigações acessórias e a Reforma Tributária',para:'Contabilidade',b:['SPED Fiscal, EFD-Contribuições, DCTFWeb, eSocial, ECD e ECF têm prazos e multas próprios.','A reforma do consumo (IBS e CBS) está em transição e muda campos das notas e a apuração. Confirme as regras vigentes antes de aplicar.','O CNPJ alfanumérico (novas inscrições a partir de jul/2026) ainda não é validado neste simulador, que aceita apenas CNPJ numérico.']},
 {t:'NFS-e e ISS',para:'Analista',b:['O ISS é municipal e incide sobre os serviços da lista da LC 116/2003. A alíquota fica entre 2% e 5%.','Em regra o ISS é devido ao município do estabelecimento do prestador. Há exceções (por exemplo, construção civil no local da obra).','O tomador retém o ISS nas hipóteses previstas em lei: nesse caso o prestador não recolhe.','No Simples, o ISS é pago dentro do DAS.','Pela LC 214/2025, os municípios devem adotar o padrão nacional da NFS-e a partir de 2026, e os campos de IBS e CBS entram na nota aos poucos. Confirme a situação do seu município.']},
 {t:'Substituição tributária (ICMS-ST)',para:'Analista',b:['O ICMS de toda a cadeia é antecipado por um contribuinte (o substituto, geralmente fabricante ou importador). O revendedor (substituído) compra com o imposto já pago.','Base da ST = valor × (1 + MVA). ICMS-ST = base ST × alíquota interna − ICMS próprio.','O substituto usa CFOP 5403 ou 6403 e CST 10, 30 ou 70. O substituído usa CFOP 5405 ou 6404 e CST 60.','Entre estados, a ST depende de protocolo ou convênio.']},
 {t:'Folha: INSS, IRRF e FGTS',para:'Analista',b:['INSS do empregado (2026): 7,5% até R$ 1.621,00, 9% até R$ 2.902,84, 12% até R$ 4.354,27 e 14% até o teto de R$ 8.475,55. Cada alíquota incide só sobre a parcela da sua faixa.','IRRF: a base é o bruto menos INSS e dependentes (ou o desconto simplificado, se for maior). Em 2026 há um redutor: isenção efetiva até R$ 5.000 e redução gradual até R$ 7.350.','FGTS: 8% do salário, pago pela empresa, sem desconto do empregado.','Patronal (Presumido e Real): 20% de INSS mais RAT e terceiros. No Simples, boa parte já está dentro do DAS.','Confirme as tabelas vigentes antes de usar no trabalho.']},
 {t:'Conciliação bancária passo a passo',para:'Estagiário',b:['Parta de dois saldos: o do extrato e o da conta no razão.','Depósito em trânsito e cheque em circulação são diferenças de prazo: ajustam o extrato e não geram lançamento.','Tarifas, juros, recebimentos não identificados e erros de digitação são falhas da empresa: exigem lançamento ou correção no razão.','Depois dos ajustes, os dois saldos devem ser iguais.']}
];
const VIDEOS=[['Partidas dobradas em 10 minutos','partidas dobradas contabilidade básica'],['Como ler uma NF-e e a chave de acesso','como ler nota fiscal eletronica chave de acesso'],['CFOP, CST e CSOSN explicados','CFOP CST CSOSN explicado'],['ICMS interestadual e DIFAL','ICMS interestadual DIFAL explicado'],['Simples Nacional: como calcular o DAS','Simples Nacional como calcular DAS anexo'],['Lucro Presumido: IRPJ e CSLL','lucro presumido IRPJ CSLL cálculo trimestral'],['Conciliação bancária passo a passo','conciliação bancária passo a passo contabilidade'],['Fechamento contábil mensal','fechamento contábil mensal rotina']];
const QS=[
 {t:'Contabilidade',q:'Compra de mercadoria para revenda, a prazo e sem impostos. Qual é o lançamento?',o:['D Estoques / C Fornecedores','D Fornecedores / C Estoques','D Despesa de Compras / C Caixa','D Estoques / C Caixa'],a:0,e:'Estoque (Ativo) aumenta a débito e a dívida com o fornecedor (Passivo) aumenta a crédito.'},
 {t:'Contabilidade',q:'Qual é a natureza normal da conta Receita de Vendas?',o:['Credora','Devedora','Depende do mês','Não tem natureza'],a:0,e:'Receitas aumentam a crédito.'},
 {t:'Contabilidade',q:'A equação fundamental do balanço é:',o:['Ativo = Passivo + Patrimônio Líquido','Ativo = Receita − Despesa','Passivo = Ativo + Patrimônio Líquido','Receita = Ativo + Passivo'],a:0,e:'Tudo que a empresa tem (Ativo) é financiado por terceiros (Passivo) ou pelos sócios (Patrimônio Líquido).'},
 {t:'Contabilidade',q:'No pagamento de aluguel do mês, à vista, o lançamento é:',o:['D Despesa de Aluguel / C Bancos','D Bancos / C Despesa de Aluguel','D Aluguel a Pagar / C Receita','D Imobilizado / C Bancos'],a:0,e:'Despesa aumenta a débito e o banco diminui a crédito.'},
 {t:'Contabilidade',q:'A Depreciação Acumulada é:',o:['Retificadora do Ativo, de natureza credora','Conta de Passivo','Despesa operacional','Receita financeira'],a:0,e:'Reduz o valor do bem no balanço e tem natureza contrária à do Imobilizado.'},
 {t:'Contabilidade',q:'Pelo regime de competência, uma despesa é reconhecida:',o:['Quando o fato gerador ocorre, mesmo sem pagamento','Somente quando é paga','No fim do ano','Quando a nota é arquivada'],a:0,e:'O dinheiro não define o período; o fato, sim.'},
 {t:'Contabilidade',q:'A conciliação bancária serve para:',o:['Comparar o saldo contábil com o extrato e explicar as diferenças','Calcular o imposto do mês','Emitir notas fiscais','Fechar o capital social'],a:0,e:'É a prova de que o razão e o banco contam a mesma história.'},
 {t:'Contabilidade',q:'No recebimento de um cliente de venda já registrada, o lançamento é:',o:['D Bancos / C Clientes','D Clientes / C Receita de Vendas','D Bancos / C Receita de Vendas','D Receita / C Clientes'],a:0,e:'A receita já foi reconhecida na venda; agora só muda a forma do ativo.'},
 {t:'NF-e',q:'Quantos dígitos tem a chave de acesso da NF-e?',o:['44','32','20','50'],a:0,e:'44 dígitos, incluindo o dígito verificador.'},
 {t:'NF-e',q:'Um CFOP iniciado em 6 indica:',o:['Saída interestadual','Saída dentro do estado','Entrada interestadual','Exportação'],a:0,e:'5 é saída interna, 6 é interestadual e 7 é exportação.'},
 {t:'NF-e',q:'A empresa é do Simples Nacional. O código de situação tributária do ICMS é:',o:['CSOSN','CST','NCM','CFOP'],a:0,e:'O Simples usa CSOSN, de 3 dígitos. CST é do Presumido e do Real.'},
 {t:'NF-e',q:'Qual documento deve ser usado para uma consultoria (serviço)?',o:['NFS-e, emitida conforme a prefeitura','NF-e de mercadoria','Nota do produtor','DANFE avulso'],a:0,e:'Serviço sujeita-se ao ISS, municipal. NF-e acompanha circulação de mercadoria (ICMS).'},
 {t:'NF-e',q:'Qual é a alíquota interestadual de ICMS de SP para BA, em mercadoria nacional?',o:['7%','12%','18%','4%'],a:0,e:'Sudeste para Nordeste é 7%.'},
 {t:'NF-e',q:'Qual é a alíquota interestadual de ICMS da BA para SP?',o:['12%','7%','4%','18%'],a:0,e:'Origem no Nordeste e destino no Sudeste é 12%.'},
 {t:'NF-e',q:'O último dígito da chave de acesso é:',o:['Dígito verificador calculado por módulo 11','O número da série','O tipo de pessoa','O código da UF'],a:0,e:'Detecta chave digitada errada.'},
 {t:'NF-e',q:'Uma nota foi rejeitada por CNPJ do emitente inválido. O que fazer?',o:['Corrigir o cadastro e transmitir de novo','Retransmitir igual até passar','Emitir outra nota com o mesmo erro','Cancelar a nota autorizada'],a:0,e:'Nota rejeitada não foi autorizada. Corrija o motivo antes de retransmitir.'},
 {t:'Tributos',q:'No Simples Nacional, a faixa de alíquota é definida por:',o:['RBT12: receita bruta dos últimos 12 meses','Receita do mês','Lucro líquido','Número de funcionários'],a:0,e:'A alíquota efetiva usa a receita acumulada dos 12 meses anteriores.'},
 {t:'Tributos',q:'No Lucro Presumido, a base presumida de IRPJ para comércio é:',o:['8% da receita','32% da receita','12% da receita','1,5% da receita'],a:0,e:'Comércio e indústria presumem 8% para IRPJ e 12% para CSLL.'},
 {t:'Tributos',q:'O adicional de 10% de IRPJ incide sobre a base que excede:',o:['R$ 20.000 por mês (R$ 60.000 por trimestre)','R$ 5.000 por mês','R$ 1 milhão por ano','Não há adicional'],a:0,e:'Mesma regra no Presumido e no Real.'},
 {t:'Tributos',q:'PIS e COFINS no regime cumulativo (Presumido) são, respectivamente:',o:['0,65% e 3%','1,65% e 7,6%','3% e 0,65%','2% e 5%'],a:0,e:'No não cumulativo as alíquotas gerais são 1,65% e 7,6%.'},
 {t:'Tributos',q:'O ICMS é um tributo:',o:['Não cumulativo: débitos de saída menos créditos de entrada','Cumulativo sobre o faturamento','Federal sobre a renda','Municipal sobre serviços'],a:0,e:'Compensa-se o imposto pago nas compras.'},
 {t:'Tributos',q:'Em regra geral, o DAS do Simples Nacional vence no dia:',o:['20 do mês seguinte','5 do mesmo mês','30 do mês seguinte','1 de janeiro'],a:0,e:'Se cair em dia não útil, antecipa ou prorroga conforme a regra do período. Confira o calendário.'},
 {t:'Tributos',q:'Qual tributo incide sobre serviços e é de competência municipal?',o:['ISS','ICMS','IPI','IOF'],a:0,e:'ISS é municipal. ICMS é estadual. IPI e IOF são federais.'},
 {t:'Rotina',q:'Segregação de funções significa que:',o:['Quem aprova não é quem registra e paga','Cada pessoa faz tudo sozinha','O estagiário aprova e o diretor lança','A contabilidade assina tudo'],a:0,e:'Divide as etapas para evitar erro e fraude.'},
 {t:'Rotina',q:'Por quanto tempo, no mínimo, os documentos fiscais devem ser guardados (regra geral)?',o:['5 anos','1 ano','6 meses','Até o fim do mês'],a:0,e:'Pelo menos o prazo em que o fisco pode cobrar o tributo. Confirme se há prazo maior para o seu caso.'},
 {t:'Rotina',q:'Antes de fechar o balancete, o que precisa estar conciliado?',o:['Bancos, clientes, fornecedores e impostos','Somente o caixa','Somente os impostos','Nada'],a:0,e:'Contas sem conciliação escondem erros que o fechamento transfere para o mês seguinte.'},
 {t:'Rotina',q:'Por que guardar o XML e não apenas o PDF da nota?',o:['O XML é o documento fiscal válido','O PDF é proibido','O XML ocupa menos espaço','O PDF não tem valor de nada'],a:0,e:'O DANFE em PDF é apenas uma representação visual do XML autorizado.'},
 {t:'Tributos',q:'Qual é a faixa de alíquota do ISS fixada pela lei complementar, como regra geral?',o:['De 2% a 5%','De 0,5% a 2%','De 5% a 10%','12% fixos'],a:0,e:'A LC 116, com a LC 157/2016, fixa mínimo de 2% e máximo de 5% para a maioria dos serviços.'},
 {t:'Tributos',q:'Em regra, o ISS de um serviço é devido ao município:',o:['Do estabelecimento do prestador','Do tomador, sempre','Da União','Do estado do prestador'],a:0,e:'A regra geral é o local do estabelecimento prestador. As exceções estão no art. 3º da LC 116.'},
 {t:'Tributos',q:'Segundo a LC 214/2025, a partir de 2026 os municípios devem:',o:['Adotar o padrão nacional da NFS-e','Deixar de cobrar ISS','Emitir só nota em papel','Fundir o ISS com o ICMS imediatamente'],a:0,e:'A NFS-e nacional passa a ser obrigatória para os municípios. Confirme o calendário de adesão do seu município.'},
 {t:'NF-e',q:'Como se calcula o ICMS-ST de uma venda?',o:['Base ST × alíquota interna − ICMS próprio','Valor da venda × 12%','Base ST × MVA','Só o ICMS próprio'],a:0,e:'A base da ST é o valor × (1 + MVA). Do imposto total da cadeia desconta-se o ICMS próprio da venda.'},
 {t:'NF-e',q:'O CFOP 5405 é usado em:',o:['Venda de mercadoria com ICMS já retido por ST (contribuinte substituído)','Venda de produção própria','Devolução de venda','Remessa para conserto'],a:0,e:'O revendedor que compra com ST já paga usa 5405 (interna) ou 6404 (interestadual), com CST 60.'},
 {t:'Folha',q:'O INSS do empregado é calculado:',o:['Por faixas progressivas, até o teto','Com uma única alíquota sobre todo o salário','Só sobre o 13º','Apenas pela empresa'],a:0,e:'Cada alíquota incide apenas sobre a parcela do salário dentro da sua faixa, até o teto de contribuição.'},
 {t:'Folha',q:'O depósito mensal do FGTS é de:',o:['8% do salário, pago pela empresa','8% descontado do empregado','20% pago pela empresa','11% dividido entre empresa e empregado'],a:0,e:'O FGTS é custo da empresa e não é descontado do salário do empregado.'},
 {t:'Folha',q:'Na provisão mensal de férias, além do salário provisiona-se:',o:['O adicional de 1/3 constitucional','Um 14º salário','O dobro do salário','Nada'],a:0,e:'Férias pagam o salário mais 1/3, então a provisão mensal é de 1/12 do salário mais o 1/3.'},
 {t:'Conciliação',q:'Um depósito em trânsito, na conciliação bancária, deve:',o:['Ser somado ao saldo do extrato, sem lançamento contábil','Ser lançado de novo no razão','Ser ignorado','Ser estornado'],a:0,e:'A empresa já registrou; o banco ainda vai creditar. É diferença de prazo.'},
 {t:'Conciliação',q:'O banco debitou uma tarifa e a empresa não lançou. O lançamento é:',o:['D Despesas Bancárias / C Caixa e Bancos','D Caixa e Bancos / C Despesas Bancárias','D Clientes / C Bancos','Nenhum, é só ajustar o extrato'],a:0,e:'A tarifa é despesa da empresa que faltou no razão.'}
];
const CASOS=[
 {id:'k1',t:'Integralização de capital',fato:'Os sócios integralizam R$ 100.000,00 de capital, depositados na conta bancária da empresa.',dica:'Ativo que aumenta se debita. Patrimônio Líquido que aumenta se credita.',e:[['1.1.01','D',100000],['3.1.01','C',100000]],x:'Entrou dinheiro (Ativo aumenta, débito) e a empresa passou a dever esse capital aos sócios no Patrimônio Líquido (aumenta, crédito).'},
 {id:'k2',t:'Compra de mercadoria a prazo',fato:'Compra de mercadorias para revenda por R$ 10.000,00, a prazo, sem impostos recuperáveis.',dica:'A mercadoria entra no Estoque. A dívida vai para Fornecedores.',e:[['1.1.03','D',10000],['2.1.01','C',10000]],x:'Estoque (Ativo) aumenta, débito. Fornecedores (Passivo) aumenta, crédito. O dinheiro ainda não saiu.'},
 {id:'k3',t:'Compra com ICMS recuperável',fato:'Compra a prazo de mercadorias por R$ 10.000,00 total, com ICMS de 18% (R$ 1.800,00) destacado na nota e recuperável.',dica:'O ICMS recuperável não é custo do estoque: vira um direito a compensar. São três linhas.',e:[['1.1.03','D',8200],['1.1.04','D',1800],['2.1.01','C',10000]],x:'O estoque é registrado sem o ICMS (R$ 8.200) porque o imposto será compensado com o ICMS devido nas vendas. O ICMS vai para o Ativo (ICMS a Recuperar). A dívida com o fornecedor é o valor total da nota.'},
 {id:'k4',t:'Venda à vista',fato:'Venda de mercadoria à vista por R$ 5.000,00 (sem considerar impostos neste exercício). O valor entra no banco.',dica:'Receita aumenta a crédito.',e:[['1.1.01','D',5000],['4.1.01','C',5000]],x:'Caixa e Bancos (Ativo) aumenta, débito. Receita de Vendas aumenta, crédito.'},
 {id:'k5',t:'Venda a prazo com ICMS',fato:'Venda a prazo por R$ 10.000,00 com ICMS de 18% (R$ 1.800,00) destacado. Registre a venda e o imposto sobre ela.',dica:'Quatro linhas: venda (2) e imposto (2). O ICMS sobre vendas reduz a receita.',e:[['1.1.02','D',10000],['4.1.01','C',10000],['4.2.01','D',1800],['2.1.03','C',1800]],x:'O cliente passa a dever o valor total. A receita é reconhecida pelo valor bruto. O ICMS é dedução da receita (débito) e uma obrigação a recolher (crédito).'},
 {id:'k6',t:'Recebimento de cliente',fato:'Um cliente paga R$ 3.000,00 de uma duplicata, via transferência bancária.',dica:'A receita já foi reconhecida na venda. Aqui só troca a natureza do ativo.',e:[['1.1.01','D',3000],['1.1.02','C',3000]],x:'Troca de um ativo por outro: o banco aumenta (débito) e Clientes diminui (crédito). Não há receita nova.'},
 {id:'k7',t:'Pagamento a fornecedor',fato:'Pagamento de R$ 4.000,00 a um fornecedor, saindo do banco.',dica:'A dívida diminui e o dinheiro sai.',e:[['2.1.01','D',4000],['1.1.01','C',4000]],x:'Passivo que diminui se debita. Ativo que diminui se credita.'},
 {id:'k8',t:'Pagamento de aluguel',fato:'Pagamento de aluguel do mês, R$ 2.000,00, à vista pelo banco.',dica:'Despesa aumenta a débito.',e:[['5.2.01','D',2000],['1.1.01','C',2000]],x:'Despesa de Aluguel (resultado) aumenta, débito. Banco diminui, crédito.'},
 {id:'k9',t:'Provisão de salários',fato:'Provisão dos salários do mês, R$ 8.000,00, que serão pagos no mês seguinte.',dica:'Competência: a despesa é do mês, o pagamento fica para depois.',e:[['5.2.02','D',8000],['2.1.02','C',8000]],x:'Pelo regime de competência, a despesa pertence ao mês em que o trabalho foi feito, e a obrigação fica em Salários a Pagar.'},
 {id:'k10',t:'Depreciação mensal',fato:'Depreciação mensal dos equipamentos, R$ 500,00.',dica:'Não sai dinheiro. A conta do ativo que recebe o crédito é uma retificadora.',e:[['5.2.03','D',500],['1.2.02','C',500]],x:'A despesa de depreciação aumenta (débito). A Depreciação Acumulada, retificadora do Imobilizado, tem natureza credora e aumenta (crédito).'},
 {id:'k11',t:'Apuração do DAS',fato:'Apuração do DAS do mês (Simples Nacional): R$ 1.200,00, ainda não pago.',dica:'O imposto sobre vendas reduz a receita e gera uma obrigação.',e:[['4.2.02','D',1200],['2.1.04','C',1200]],x:'O Simples sobre vendas é dedução da receita (débito). A guia ainda não paga é obrigação em DAS a Recolher (crédito).'},
 {id:'k12',t:'Pagamento do DAS',fato:'Pagamento da guia do DAS de R$ 1.200,00 pelo banco.',dica:'O passivo diminui e o banco diminui.',e:[['2.1.04','D',1200],['1.1.01','C',1200]],x:'Obrigação paga: DAS a Recolher diminui (débito) e o banco diminui (crédito).'},
 {id:'k13',t:'Compra de imobilizado',fato:'Compra à vista de computadores por R$ 6.000,00, pagos pelo banco.',dica:'Bem durável não é despesa: vai para o Ativo.',e:[['1.2.01','D',6000],['1.1.01','C',6000]],x:'Bem de uso por vários anos é Ativo Imobilizado (débito) e será depreciado ao longo da vida útil.'},
 {id:'k14',t:'Juros pagos',fato:'Pagamento de R$ 300,00 de juros bancários, debitados da conta.',dica:'Despesa financeira, débito.',e:[['5.2.04','D',300],['1.1.01','C',300]],x:'Juros são despesa financeira (débito) e saem do banco (crédito).'},
 {id:'k15',t:'Venda com ICMS-ST (substituto)',fato:'Venda a prazo de mercadoria sujeita a substituição tributária: R$ 1.000,00 de mercadoria mais R$ 72,00 de ICMS-ST cobrado do cliente. Total da nota: R$ 1.072,00. Ignore o ICMS próprio neste exercício.',dica:'O ICMS-ST cobrado do cliente não é receita da empresa: é um valor que ela repassa ao estado.',e:[['1.1.02','D',1072],['4.1.01','C',1000],['2.1.09','C',72]],x:'O cliente deve o total da nota (débito em Clientes). A receita é só a mercadoria. O ICMS-ST é obrigação a recolher (crédito no Passivo).'},
 {id:'k16',t:'Prestação de serviço com ISS',fato:'Serviço de consultoria prestado a prazo por R$ 5.000,00, com ISS de 5% (R$ 250,00) devido pelo prestador.',dica:'Parecido com a venda com ICMS: receita bruta, dedução e obrigação.',e:[['1.1.02','D',5000],['4.1.02','C',5000],['4.2.03','D',250],['2.1.08','C',250]],x:'Receita de Serviços pelo valor bruto. O ISS é dedução da receita (débito) e obrigação com o município (crédito).'},
 {id:'k17',t:'Folha: apropriação dos salários',fato:'Folha do mês: salários brutos de R$ 8.000,00, com INSS de R$ 760,00 e IRRF de R$ 450,00 retidos dos empregados. O líquido será pago no mês seguinte.',dica:'A despesa é o valor bruto. O que foi retido vira obrigação.',e:[['5.2.02','D',8000],['2.1.02','C',6790],['2.1.05','C',760],['2.1.06','C',450]],x:'Despesa pelo bruto (débito). Salários a Pagar pelo líquido de R$ 6.790,00, e INSS e IRRF retidos viram obrigações com o governo (crédito). A empresa só repassa o que descontou do empregado.'},
 {id:'k18',t:'Encargos patronais e FGTS',fato:'Sobre a folha de R$ 8.000,00: FGTS de 8% (R$ 640,00) e INSS patronal, RAT e terceiros de R$ 2.224,00 (27,8%).',dica:'Encargos patronais são despesa da empresa, não desconto do empregado.',e:[['5.2.05','D',2864],['2.1.07','C',640],['2.1.05','C',2224]],x:'Encargos sociais são despesa (R$ 640 + R$ 2.224 = R$ 2.864,00). As obrigações são o FGTS a Recolher e o INSS a Recolher.'}
];
const ROTINAS={
estagiario:[
 {id:'e1',t:'Receber e separar os documentos do dia',f:'Diária',p:'Documento sem origem clara vira pendência no fechamento e enfraquece a defesa em uma fiscalização.',s:['Separe por tipo: notas de entrada, notas de saída, extratos e comprovantes de pagamento.','Renomeie no padrão AAAA-MM-DD_tipo_fornecedor_valor.','Liste o que está ilegível ou sem comprovante.'],x:'Misturar notas de meses diferentes na mesma pasta.'},
 {id:'e2',t:'Conferir nota fiscal de entrada com pedido e recebimento',f:'Diária',p:'Pagar uma nota que não bate com o que foi pedido e recebido é perda de caixa e crédito de imposto indevido.',s:['Compare CNPJ, itens, quantidades e valores com o pedido.','Confirme que a mercadoria foi recebida.','Confira o ICMS destacado: ele gera crédito para a empresa.'],x:'Dar entrada na nota sem conferir a quantidade recebida.'},
 {id:'e3',t:'Arquivar os XML das notas (entrada e saída)',f:'Diária',p:'O XML é o documento fiscal válido; o PDF (DANFE) é só a representação. A guarda é de no mínimo 5 anos.',s:['Baixe o XML pela chave de acesso de 44 dígitos.','Salve em pasta por mês e por CNPJ.','Confirme que a quantidade de XML bate com o livro de notas.'],x:'Guardar só o PDF.'},
 {id:'e4',t:'Preparar rascunho de nota de saída e rodar a conferência',f:'Sob demanda',p:'Uma nota rejeitada atrasa a entrega ao cliente. Corrigir antes de enviar evita retrabalho.',s:['Preencha o rascunho no módulo de notas.','Rode a conferência completa e zere os erros.','Envie para aprovação.'],x:'Pedir aprovação com erro em aberto.',l:['notas','Abrir notas fiscais']},
 {id:'e5',t:'Montar o rascunho da conciliação bancária',f:'Semanal',p:'Conciliar é provar que o saldo do razão bate com o extrato do banco.',s:['Marque no extrato o que já está lançado.','Liste o que está só no banco e o que está só no razão.','Entregue a lista de diferenças ao analista.'],x:'Ajustar o saldo na mão para forçar a diferença a zero.',l:['contabil','Abrir conciliação bancária']},
 {id:'e6',t:'Praticar três lançamentos contábeis',f:'Diária',p:'Lançar com segurança é a base para qualquer cargo na área.',s:['Escolha três casos na prática de lançamentos.','Confira o gabarito somente depois de tentar.'],x:'Decorar sem entender débito e crédito.',l:['contabil','Abrir lançamentos']}],
analista:[
 {id:'a1',t:'Emitir e transmitir as notas de saída',f:'Diária',p:'A nota emitida corretamente é a base do faturamento e do imposto a pagar.',s:['Rode a conferência completa antes de transmitir.','Em caso de rejeição, corrija o motivo e transmita de novo.','Envie o XML ao cliente.'],x:'Retransmitir sem corrigir o motivo da rejeição.',l:['notas','Abrir notas fiscais']},
 {id:'a2',t:'Fazer os lançamentos contábeis do dia',f:'Diária',p:'O balancete só é confiável se cada fato estiver lançado na competência certa.',s:['Lance em partidas dobradas.','Informe um histórico claro.','Confira que débitos e créditos fecham.'],x:'Lançar pelo caixa quando o fato é de competência.',l:['contabil','Abrir lançamentos']},
 {id:'a3',t:'Conciliar banco, clientes, fornecedores e impostos',f:'Semanal',p:'Contas que não batem escondem erro, desvio ou imposto não pago.',s:['Banco: extrato contra razão.','Clientes e fornecedores: títulos em aberto contra razão.','Impostos: guias pagas contra provisão.'],x:'Deixar diferenças antigas sem explicação.',l:['contabil','Abrir conciliação bancária']},
 {id:'a4',t:'Apurar os impostos do mês',f:'Mensal',p:'Imposto apurado errado vira multa; o fisco cruza notas com declarações.',s:['Simples: calcule o DAS pela receita e pela RBT12.','ICMS: débitos de saídas menos créditos de entradas.','Gere as guias e programe o pagamento.'],x:'Esquecer notas canceladas e devolvidas na apuração.',l:['tributos','Abrir tributos']},
 {id:'a5',t:'Revisar os rascunhos do estagiário',f:'Diária',p:'Segunda conferência reduz erro e treina a equipe.',s:['Abra o rascunho e rode a conferência.','Explique cada correção ao estagiário.'],x:'Corrigir sem explicar.'},
 {id:'a6',t:'Fechar o balancete do mês',f:'Mensal',p:'O fechamento é a base para a DRE, para a diretoria e para a contabilidade externa.',s:['Todas as conciliações concluídas.','Provisões e depreciação lançadas.','Balancete com débitos iguais aos créditos.'],x:'Fechar antes de concluir as conciliações.',l:['contabil','Abrir balancete']},
 {id:'a7',t:'Enviar o pacote mensal para a contabilidade',f:'Mensal',p:'A contabilidade só entrega no prazo o que recebe completo.',s:['Notas, extratos, folha e comprovantes.','Lista de pendências abertas.','Registro da data de envio.'],x:'Mandar por partes, sem lista do que falta.',l:['equipe','Abrir pacote mensal']},
 {id:'a8',t:'Calcular e apropriar a folha de pagamento',f:'Mensal',p:'Folha errada gera diferença de INSS, IRRF e FGTS, e o empregado percebe no holerite.',s:['Calcule INSS e IRRF de cada empregado.','Provisione 13º e férias.','Lance a apropriação dos salários e dos encargos.'],x:'Esquecer as horas extras na base do INSS.',l:['folha','Abrir folha']}],
diretor:[
 {id:'d1',t:'Aprovar as notas que aguardam na fila',f:'Diária',p:'Aprovação é controle: quem prepara não é quem libera.',s:['Abra o livro de saídas.','Confira destinatário, valor e natureza.','Aprove ou recuse.'],x:'Aprovar sem abrir a conferência da nota.',l:['notas','Abrir livro de saídas']},
 {id:'d2',t:'Ler a DRE e o balancete do mês',f:'Mensal',p:'Resultado e saldos mostram se a empresa está ganhando dinheiro e onde o dinheiro está parado.',s:['Receita líquida contra o mês anterior.','Custos e despesas fora do padrão.','Saldos antigos de clientes e fornecedores.'],x:'Olhar só o faturamento.',l:['contabil','Abrir balancete e DRE']},
 {id:'d3',t:'Avaliar a carga tributária e o regime',f:'Trimestral',p:'Regime tributário errado custa caro e o ano tem poucas janelas para trocar.',s:['Compare Simples e Lucro Presumido com a receita real.','Peça à contabilidade a simulação do regime.'],x:'Decidir pela alíquota nominal.',l:['tributos','Abrir tributos']},
 {id:'d4',t:'Conferir o calendário de obrigações',f:'Semanal',p:'Atraso em guia e declaração gera multa automática.',s:['Veja o que vence nos próximos dias.','Confirme quem é o responsável por cada item.'],x:'Presumir que a contabilidade lembra de tudo.',l:['tributos','Abrir agenda fiscal']},
 {id:'d5',t:'Reunião mensal com a contabilidade',f:'Mensal',p:'Pendências paradas são o maior motivo de atraso no fechamento.',s:['Revise a lista de pendências.','Defina responsável e prazo para cada uma.'],x:'Fazer reunião sem lista.',l:['equipe','Abrir pendências']}],
contador:[
 {id:'c1',t:'Receber e conferir o pacote mensal do cliente',f:'Mensal',p:'Pacote incompleto atrasa tudo que vem depois.',s:['Notas, extratos, folha e comprovantes.','Compare a quantidade de notas com o livro.','Devolva a lista do que falta.'],x:'Começar a escriturar com documento faltando.',l:['equipe','Abrir pacote mensal']},
 {id:'c2',t:'Escriturar (fiscal, contábil e pessoal)',f:'Mensal',p:'A escrituração alimenta as obrigações acessórias.',s:['Livros fiscais de entrada e saída.','Lançamentos contábeis e conciliações.','Folha e encargos.'],x:'Escriturar sem conferir o CFOP.',l:['notas','Abrir livro de saídas']},
 {id:'c3',t:'Apurar e emitir as guias',f:'Mensal',p:'Guia correta e no prazo evita multa e juros.',s:['DAS, DARF e ICMS conforme o regime.','Envie as guias com o valor e o vencimento.'],x:'Aplicar alíquota sem conferir a RBT12.',l:['tributos','Abrir tributos']},
 {id:'c4',t:'Entregar as obrigações acessórias',f:'Mensal e anual',p:'Cada declaração tem prazo e multa própria.',s:['SPED, DCTFWeb, eSocial.','ECD e ECF nas datas anuais.'],x:'Entregar sem conferir se os números batem com as guias.',l:['tributos','Abrir agenda fiscal']},
 {id:'c5',t:'Devolver o balancete e as pendências ao cliente',f:'Mensal',p:'O cliente só corrige o que sabe que está errado.',s:['Balancete fechado.','Lista de pendências com responsável e prazo.'],x:'Devolver o balancete sem a lista de pendências.',l:['equipe','Abrir pendências']}]
};
function corrigeCaso(c,L){
  const ls=L.filter(x=>x.c||num(x.v)>0).map(x=>({c:x.c,l:x.l,v:r2(num(x.v))}));
  const msgs=[];if(!ls.length)return{ok:false,msgs:['Informe pelo menos uma linha com conta e valor.']};
  const incompleta=ls.some(x=>!x.c||x.v<=0);
  if(incompleta)msgs.push('Há linha sem conta ou com valor zerado.');
  const sd=r2(ls.filter(x=>x.l==='D').reduce((a,x)=>a+x.v,0)),sc=r2(ls.filter(x=>x.l==='C').reduce((a,x)=>a+x.v,0));
  if(sd!==sc)msgs.push(`Partidas dobradas: o total de débitos (${brl(sd)}) é diferente do total de créditos (${brl(sc)}).`);
  const usadas=new Set();
  c.e.forEach(([cod,lado,val])=>{
    const nome=accBy(cod).n;
    const iOk=ls.findIndex((x,i)=>!usadas.has(i)&&x.c===cod&&x.l===lado&&Math.abs(x.v-val)<0.005);
    if(iOk>=0){usadas.add(iOk);return}
    const iV=ls.findIndex((x,i)=>!usadas.has(i)&&x.c===cod&&x.l===lado);
    if(iV>=0){usadas.add(iV);msgs.push(`${nome}: o lado está certo, mas o valor deveria ser ${brl(val)} (você informou ${brl(ls[iV].v)}).`);return}
    const iL=ls.findIndex((x,i)=>!usadas.has(i)&&x.c===cod);
    if(iL>=0){usadas.add(iL);msgs.push(`${nome}: tem natureza ${accBy(cod).nat==='D'?'devedora':'credora'}. Neste fato ela deve ser movimentada a ${lado==='D'?'débito':'crédito'}, e você usou ${ls[iL].l==='D'?'débito':'crédito'}.`);return}
    msgs.push(`Falta movimentar ${nome} a ${lado==='D'?'débito':'crédito'}.`);
  });
  ls.forEach((x,i)=>{if(!usadas.has(i)&&x.c)msgs.push(`A conta ${accBy(x.c).n} não participa deste fato (ou foi lançada em duplicidade).`)});
  return{ok:msgs.length===0,msgs};
}
function gabarito(c){return `<table><thead><tr><th>Conta</th><th>D/C</th><th class="n">Valor</th></tr></thead><tbody>${c.e.map(([cod,l,v])=>`<tr><td>${cod} ${esc(accBy(cod).n)}</td><td>${l==='D'?'Débito':'Crédito'}</td><td class="n">${brl(v)}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:8px">${esc(c.x)}</p>`}
const accBy=c=>ACC.find(a=>a.c===c);
function exemplo(ok){
  return {
    h:{natureza:'Venda de mercadoria adquirida de terceiros',data:today,serie:'1',numero:ok?'1524':'1523'},
    e:{nome:'Distribuidora Aurora Ltda',cnpj:ok?'11.222.333/0001-81':'11.222.333/0001-82',uf:'SP',ie:'110042490114',regime:'presumido'},
    d:{nome:'Comercial Pinheiro Ltda',tipo:'cnpj',doc:'45.723.174/0001-10',uf:'MG',ind:'1',ie:ok?'0623079040081':''},
    itens:[
      {d:'Cabo HDMI 2 m',ncm:'85444200',cfop:ok?'6102':'5102',cst:'00',q:'10',v:'25,00',dsc:'0',bc:'250,00',al:ok?'12':'18',ic:ok?'30,00':'45,00'},
      {d:'Mouse óptico USB',ncm:ok?'84716053':'8471605',cfop:'6102',cst:'00',q:'5',v:'40,00',dsc:'0',bc:'200,00',al:'12',ic:ok?'24,00':'20,00'}
    ],
    t:{frete:'0',total:ok?'450,00':'460,00'}
  };
}
function exemploS(ok){return{h:{data:today,numero:ok?'42':'41'},
  e:{nome:'Alfa Consultoria Contábil Ltda',cnpj:'11.222.333/0001-81',mun:ok?'Fortaleza':'',im:'123456-7',regime:'presumido'},
  d:{nome:'Beta Comércio Ltda',tipo:'cnpj',doc:ok?'45.723.174/0001-10':'45.723.174/0001-11',mun:'Fortaleza'},
  s:{desc:ok?'Consultoria contábil e fiscal mensal, competência do mês corrente':'serviço',item:ok?'17.19':'1719',valor:'3000,00',ded:'0',aliq:ok?'5':'1,5',iss:'150,00',ret:'0'}}}
function exemploST(){return{h:{natureza:'Venda de mercadoria sujeita a substituição tributária',data:today,serie:'1',numero:'1525'},
  e:{nome:'Distribuidora Aurora Ltda',cnpj:'11.222.333/0001-81',uf:'SP',ie:'110042490114',regime:'presumido'},
  d:{nome:'Auto Peças Ribeiro Ltda',tipo:'cnpj',doc:'45.723.174/0001-10',uf:'SP',ind:'1',ie:'111222333444'},
  itens:[{d:'Pneu aro 15',ncm:'40111000',cfop:'5403',cst:'10',q:'10',v:'100,00',dsc:'0',bc:'1000,00',al:'18',ic:'180,00',mva:'40',ai:'18',bst:'1400,00',ist:'72,00'}],
  t:{frete:'0',total:'1072,00'}}}
function validarNF(n,ignoreId){
  const L=[];const add=(g,t,ok,nivel,m,p,c)=>L.push({g,t,ok,nivel,m,p,c});
  const ufE=UFS[n.e.uf]?n.e.uf:'',ufD=UFS[n.d.uf]?n.d.uf:'';
  add('Cabeçalho','Natureza da operação informada',!!n.h.natureza.trim(),'erro','A natureza da operação está vazia.','É campo obrigatório: descreve o que a nota representa (venda, devolução, remessa).','Preencha, por exemplo, "Venda de mercadoria adquirida de terceiros".');
  const dt=n.h.data;const dtOk=/^\d{4}-\d{2}-\d{2}$/.test(dt)&&dt<=today;
  add('Cabeçalho','Data de emissão válida e não futura',dtOk,'erro',!dt?'A data de emissão não foi informada.':'A data de emissão é posterior a hoje.','A SEFAZ rejeita nota com data de emissão no futuro.','Use a data real da operação, no máximo hoje.');
  const sStr=String(n.h.serie).trim(),nStr=String(n.h.numero).trim();
  const sOk=/^\d{1,3}$/.test(sStr),nOk=/^\d{1,9}$/.test(nStr)&&+nStr>=1;
  add('Cabeçalho','Série (0 a 999) e número (1 a 999.999.999) válidos',sOk&&nOk,'erro','Série ou número fora do formato.','Série e número compõem a chave de acesso e identificam a nota; precisam caber nos campos de 3 e 9 dígitos.','Use inteiros: série de 0 a 999 e número de 1 a 999999999.');
  if(sOk&&nOk&&digits(n.e.cnpj)){const dup=S.nfs.find(x=>(x.tipo||'nfe')==='nfe'&&x.id!==ignoreId&&x.status!=='recusada'&&x.status!=='cancelada'&&+x.h.serie===+sStr&&+x.h.numero===+nStr&&digits(x.e.cnpj)===digits(n.e.cnpj));
    add('Cabeçalho','Número e série ainda não utilizados',!dup,'erro','Já existe uma nota com esta série e este número para o mesmo emitente.','Numeração repetida gera rejeição por duplicidade na SEFAZ.','Use o próximo número livre da série.')}
  add('Emitente','Razão social do emitente informada',!!n.e.nome.trim(),'erro','A razão social do emitente está vazia.','É obrigatória na NF-e.','Informe o nome empresarial exatamente como no cadastro.');
  add('Emitente','CNPJ do emitente válido',cnpjOk(n.e.cnpj),'erro',digits(n.e.cnpj).length!==14?'O CNPJ precisa ter 14 dígitos.':'Os dígitos verificadores do CNPJ não conferem.','A SEFAZ calcula os dois dígitos finais e rejeita se não baterem.','Confira o CNPJ no cartão CNPJ ou no cadastro da empresa e redigite.');
  add('Emitente','UF do emitente válida',!!ufE,'erro','UF inválida.','A UF define o código inicial da chave e as regras de ICMS.','Selecione uma UF da lista.');
  add('Emitente','Inscrição estadual do emitente informada',!!n.e.ie.trim(),'erro','Sem inscrição estadual.','O emitente de NF-e de mercadoria precisa estar inscrito no cadastro de contribuintes do ICMS.','Informe a IE do estabelecimento.');
  add('Destinatário','Nome do destinatário informado',!!n.d.nome.trim(),'erro','O nome do destinatário está vazio.','Identifica a outra parte da operação.','Preencha o nome ou a razão social.');
  const docOk=n.d.tipo==='cnpj'?cnpjOk(n.d.doc):cpfOk(n.d.doc);
  add('Destinatário',n.d.tipo==='cnpj'?'CNPJ do destinatário válido':'CPF do destinatário válido',docOk,'erro','Os dígitos verificadores do documento não conferem.','Documento inválido do destinatário também é rejeitado.','Confira o documento com o cliente.');
  add('Destinatário','UF do destinatário válida',!!ufD,'erro','UF inválida.','Define se a operação é interna ou interestadual.','Selecione uma UF da lista.');
  const ie=n.d.ie.trim();
  if(n.d.ind==='1')add('Destinatário','Contribuinte com inscrição estadual informada',!!ie,'erro','Destinatário contribuinte sem IE.','Se o cliente é contribuinte do ICMS, a IE é obrigatória.','Informe a IE do cliente ou altere o indicador para isento ou não contribuinte.');
  else add('Destinatário','Não contribuinte ou isento sem IE informada',!ie,'erro','IE informada para destinatário que não é contribuinte.','O indicador e a IE precisam ser coerentes entre si.','Deixe a IE vazia ou ajuste o indicador para contribuinte.');
  if(n.d.tipo==='cpf')add('Destinatário','Pessoa física marcada como não contribuinte',n.d.ind==='9','erro','Pessoa física com indicador de contribuinte.','CPF, em regra, é consumidor final não contribuinte (indicador 9).','Use o indicador "9 – Não contribuinte".');
  add('Itens','Pelo menos um item na nota',n.itens.length>0,'erro','A nota não tem itens.','Sem item não existe operação.','Adicione ao menos um item.');
  const simples=n.e.regime==='simples';
  let liqSoma=0,stSoma=0;
  n.itens.forEach((it,i)=>{
    const g='Item '+(i+1);const q=num(it.q),v=num(it.v),dsc=num(it.dsc),bruto=r2(q*v),liq=r2(bruto-dsc);liqSoma+=liq;stSoma+=num(it.ist);
    add(g,'Descrição preenchida',!!it.d.trim(),'erro','Sem descrição.','A descrição identifica o produto.','Descreva o item.');
    add(g,'NCM com 8 dígitos',/^\d{8}$/.test(it.ncm.trim()),'erro','O NCM tem '+digits(it.ncm).length+' dígitos.','O NCM define a tributação e é sempre de 8 dígitos.','Consulte a tabela TIPI/NCM e informe os 8 números.');
    add(g,'Quantidade e valor unitário maiores que zero',q>0&&v>0,'erro','Quantidade ou valor unitário zerados.','Item sem valor não representa venda.','Informe valores positivos.');
    add(g,'Desconto não superior ao valor do item',dsc>=0&&dsc<=bruto,'erro','O desconto é maior que o valor bruto do item.','O valor líquido ficaria negativo.','Reduza o desconto.');
    const cf=it.cfop.trim();
    add(g,'CFOP com 4 dígitos',/^\d{4}$/.test(cf),'erro','CFOP inválido.','O CFOP define a natureza fiscal da operação.','Informe os 4 dígitos (ex.: 5102 ou 6102).');
    if(/^\d{4}$/.test(cf)){
      if(ufE&&ufD){const esp=ufE===ufD?'5':'6';
        add(g,'CFOP coerente com as UFs ('+(esp==='5'?'operação interna':'operação interestadual')+')',cf[0]===esp,'erro','O CFOP '+cf+' começa com '+cf[0]+', mas as UFs ('+ufE+' → '+ufD+') exigem um CFOP começando com '+esp+'.','O primeiro dígito do CFOP deve refletir se a operação fica dentro do estado (5) ou sai dele (6).','Use um CFOP começando com '+esp+' (por exemplo '+esp+'102).')}
      add(g,'CFOP conhecido na tabela de estudo',!!CFOP[cf],'alerta','O CFOP '+cf+' não está na tabela de estudo deste simulador.','Os CFOPs possíveis são muitos e dependem da operação.','Confirme o código na tabela oficial de CFOP.')}
    const cst=it.cst.trim();const lista=simples?CSOSN:CST;
    add(g,simples?'CSOSN compatível com o Simples Nacional':'CST compatível com o regime',lista.includes(cst),'erro',simples?'O emitente é do Simples e o código "'+cst+'" não é CSOSN válido (use 101, 102, 103, 201, 202, 203, 300, 400, 500 ou 900).':'O emitente não é do Simples e o código "'+cst+'" não é CST válido (use 00, 10, 20, 30, 40, 41, 50, 51, 60, 70 ou 90).','Simples usa CSOSN. Presumido e Real usam CST. Misturar os dois gera rejeição.','Ajuste o código ao regime do emitente.');
    const STSUB=['10','30','70','201','202','203'],STRET=['60','500'];
    if(lista.includes(cst)&&/^\d{4}$/.test(cf)){
      if(STSUB.includes(cst))add(g,'CFOP de ST combina com o código '+cst,cf==='5403'||cf==='6403','erro','Com o código '+cst+' (substituto tributário) o CFOP esperado é 5403 ou 6403, e foi usado '+cf+'.','CFOP e situação tributária descrevem a mesma operação; a incoerência é rejeitada.','Use 5403 (interna) ou 6403 (interestadual).');
      else if(STRET.includes(cst))add(g,'CFOP combina com ICMS já retido por ST ('+cst+')',cf==='5405'||cf==='6404','erro','Com o código '+cst+' (substituído) o CFOP esperado é 5405 ou 6404, e foi usado '+cf+'.','Quem revende mercadoria cujo ICMS já foi retido anteriormente usa CFOP de ST.','Use 5405 (interna) ou 6404 (interestadual).');
      else if(['5403','6403','5405','6404'].includes(cf))add(g,'Código '+cst+' combina com o CFOP '+cf,false,'erro','O CFOP '+cf+' é de substituição tributária, mas o código '+cst+' não é de ST.','CFOP e situação tributária precisam contar a mesma história.','Ajuste o CFOP ou o código de situação tributária.');
    }
    if(lista.includes(cst)){
      const bc=num(it.bc),al=num(it.al),ic=num(it.ic);
      if(SEM_DESTAQUE.includes(cst)){
        add(g,'Sem destaque de ICMS para '+(simples?'CSOSN ':'CST ')+cst,bc===0&&al===0&&ic===0,'erro','Há valor em base, alíquota ou ICMS, mas o código '+cst+' não destaca ICMS próprio.','Nesse código o imposto não é calculado na nota.','Zere base, alíquota e valor do ICMS, ou revise o código.');
      }else if(cst==='00'||cst==='10'){
        add(g,'Base de cálculo do ICMS igual ao valor líquido do item',Math.abs(bc-liq)<0.005,'erro','Base informada '+brl(bc)+'; valor líquido do item '+brl(liq)+'.','Em CST 00 a base é o valor da operação.','Use '+brl(liq)+' como base.');
        add(g,'Alíquota de ICMS maior que zero',al>0,'erro','Alíquota zerada em CST 00.','CST 00 é tributado integralmente.','Informe a alíquota aplicável.');
        if(ufE&&ufD&&ufE!==ufD&&al>0){const esp=aliqInter(ufE,ufD);
          add(g,'Alíquota interestadual correta ('+esp+'%)',al===esp||al===4,al===4?'alerta':'erro','A alíquota de '+al+'% não é a interestadual de '+ufE+' para '+ufD+' ('+esp+'%).','As alíquotas interestaduais são fixadas pelo Senado: 12% como regra e 7% quando o Sul/Sudeste (exceto ES) vende para Norte, Nordeste, Centro-Oeste ou ES. 4% é para importados.','Use '+esp+'%.')}
        add(g,'Valor do ICMS igual a base × alíquota',Math.abs(ic-r2(bc*al/100))<0.005,'erro','ICMS informado '+brl(ic)+'; esperado '+brl(r2(bc*al/100))+'.','O valor do imposto precisa ser coerente com base e alíquota.','Recalcule: '+brl(bc)+' × '+al+'% = '+brl(r2(bc*al/100))+'.');
      }else{
        add(g,'Código '+cst+' (ST, redução ou diferimento) conferido manualmente',false,'alerta','Este simulador não calcula redução de base, diferimento nem a ST do Simples para o código '+cst+'.','Esses casos dependem de regras específicas da UF.','Confira o cálculo com a legislação do estado.');
      }
      if(cst==='10'||cst==='30'){
        const mva=num(it.mva),ai=num(it.ai),bst=num(it.bst),ist=num(it.ist);
        const eb=r2(liq*(1+mva/100)),ep=cst==='10'?num(it.ic):0,ei=r2(bst*ai/100-ep);
        add(g,'Base do ICMS-ST igual a valor × (1 + MVA)',Math.abs(bst-eb)<0.005,'erro','Base de ST informada '+brl(bst)+'; esperada '+brl(eb)+' (valor líquido × (1 + MVA de '+mva+'%)).','A base da ST projeta o preço de venda ao consumidor com a margem de valor agregado (MVA).','Use '+brl(eb)+' como base da ST.');
        add(g,'Alíquota interna da UF de destino informada',ai>0,'erro','Alíquota interna zerada.','A ST aplica a alíquota interna do estado onde a mercadoria será revendida.','Informe a alíquota interna da UF de destino.');
        add(g,'ICMS-ST igual a base ST × alíquota interna − ICMS próprio',Math.abs(ist-ei)<0.005,'erro','ICMS-ST informado '+brl(ist)+'; esperado '+brl(ei)+'.','O substituto recolhe a diferença entre o imposto de toda a cadeia e o ICMS próprio da venda.','Calcule '+brl(bst)+' × '+ai+'% − '+brl(ep)+' = '+brl(ei)+'.');
        if(ufE&&ufD&&ufE!==ufD)add(g,'ST em operação interestadual',false,'alerta','A ST entre estados só vale se houver protocolo ou convênio entre as UFs.','Sem acordo, a retenção não é permitida.','Confirme o protocolo vigente para o NCM e as UFs.');
      }
    }
  });
  const frete=num(n.t.frete),esperado=r2(liqSoma+stSoma+frete),total=num(n.t.total);
  add('Totais','Valor total da nota igual a itens + ICMS-ST + frete',Math.abs(esperado-total)<0.005,'erro','Total informado '+brl(total)+'; esperado '+brl(esperado)+'.','O total precisa fechar com os itens, senão a nota é rejeitada.','Corrija para '+brl(esperado)+'.');
  if(frete>0)add('Totais','Frete cobrado na nota e base do ICMS',false,'alerta','O frete informado não foi rateado na base do ICMS neste simulador.','Frete cobrado do destinatário na própria nota integra a base do ICMS.','Confirme o rateio do frete pelo regulamento da UF.');
  if(ufE&&ufD&&ufE!==ufD&&n.d.ind==='9')add('Alertas','Operação interestadual para não contribuinte',false,'alerta','Venda interestadual a consumidor final não contribuinte exige o cálculo do diferencial de alíquota (DIFAL).','Parte do imposto é devida à UF de destino.','Inclua os campos de partilha na nota real.');
  if(/servi[cç]o|consultoria|manuten[cç][aã]o|assessoria/i.test(n.itens.map(x=>x.d).join(' ')))add('Alertas','Descrição sugere prestação de serviço',false,'alerta','Algum item parece serviço.','NF-e é para circulação de mercadoria. Serviços são tributados por ISS e emitidos em NFS-e.','Se for serviço, emita a NFS-e na prefeitura.');
  return L;
}
function validarNFSe(n,ignoreId){
  const L=[];const add=(g,t,ok,nivel,m,p,c)=>L.push({g,t,ok,nivel,m,p,c});
  const dt=n.h.data;
  add('Cabeçalho','Data de emissão válida e não futura',/^\d{4}-\d{2}-\d{2}$/.test(dt)&&dt<=today,'erro',!dt?'A data de emissão não foi informada.':'A data de emissão é posterior a hoje.','A nota não pode ter data futura.','Use a data real do serviço, no máximo hoje.');
  const nStr=String(n.h.numero).trim(),nOk=/^\d{1,9}$/.test(nStr)&&+nStr>=1;
  add('Cabeçalho','Número da nota válido',nOk,'erro','Número fora do formato.','O número identifica a nota na sequência do prestador.','Use um inteiro maior que zero.');
  if(nOk&&digits(n.e.cnpj)){const dup=S.nfs.find(x=>x.tipo==='nfse'&&x.id!==ignoreId&&x.status!=='recusada'&&x.status!=='cancelada'&&+x.h.numero===+nStr&&digits(x.e.cnpj)===digits(n.e.cnpj));
    add('Cabeçalho','Número ainda não utilizado',!dup,'erro','Já existe NFS-e com este número para o mesmo prestador.','Numeração repetida é recusada pelo sistema da prefeitura.','Use o próximo número livre.')}
  add('Prestador','Razão social informada',!!n.e.nome.trim(),'erro','Razão social vazia.','É obrigatória na nota.','Preencha o nome empresarial.');
  add('Prestador','CNPJ do prestador válido',cnpjOk(n.e.cnpj),'erro',digits(n.e.cnpj).length!==14?'O CNPJ precisa ter 14 dígitos.':'Os dígitos verificadores do CNPJ não conferem.','O prestador precisa estar corretamente identificado.','Confira o cartão CNPJ e redigite.');
  add('Prestador','Município do prestador informado',!!n.e.mun.trim(),'erro','Município vazio.','O ISS é, em regra, devido ao município do estabelecimento prestador.','Informe o município onde o prestador está estabelecido.');
  add('Prestador','Inscrição municipal informada',!!n.e.im.trim(),'erro','Sem inscrição municipal.','A prefeitura só autoriza nota de prestador inscrito no cadastro municipal.','Informe a inscrição municipal.');
  add('Tomador','Nome do tomador informado',!!n.d.nome.trim(),'erro','Nome vazio.','Identifica quem contratou o serviço.','Preencha o nome ou a razão social.');
  add('Tomador',n.d.tipo==='cnpj'?'CNPJ do tomador válido':'CPF do tomador válido',n.d.tipo==='cnpj'?cnpjOk(n.d.doc):cpfOk(n.d.doc),'erro','Os dígitos verificadores do documento não conferem.','Documento inválido é recusado.','Confirme o documento com o cliente.');
  add('Tomador','Município do tomador informado',!!n.d.mun.trim(),'erro','Município vazio.','Identifica o local do tomador.','Informe o município.');
  const itm=String(n.s.item).trim().match(/^(\d{1,2})\.(\d{2})$/),itOk=!!itm&&+itm[1]>=1&&+itm[1]<=40;
  add('Serviço','Item da lista de serviços (LC 116) no formato NN.NN',itOk,'erro','O item "'+n.s.item+'" não segue o formato da lista (por exemplo 17.19).','A lista da LC 116 tem itens de 1 a 40, cada um com subitens. O código define a incidência do ISS.','Informe item e subitem separados por ponto.');
  add('Serviço','Descrição do serviço informada',!!n.s.desc.trim(),'erro','Descrição vazia.','Descreve o que foi prestado.','Preencha a descrição.');
  add('Serviço','Descrição suficientemente detalhada',n.s.desc.trim().length>=15,'alerta','A descrição tem poucos caracteres.','Descrição genérica atrai questionamento do fisco municipal.','Descreva o serviço, a competência e o contrato.');
  const v=num(n.s.valor),dd=num(n.s.ded),al=num(n.s.aliq),iss=num(n.s.iss);
  add('Serviço','Valor do serviço maior que zero',v>0,'erro','Valor zerado.','Sem valor não há operação.','Informe o valor do serviço.');
  add('Serviço','Deduções não superiores ao valor',dd>=0&&dd<=v,'erro','As deduções são maiores que o valor do serviço.','A base de cálculo ficaria negativa.','Reduza as deduções.');
  add('ISS','Alíquota do ISS entre 2% e 5%',al>=2&&al<=5,'erro','A alíquota de '+String(n.s.aliq).trim()+'% está fora da faixa de 2% a 5%.','A LC 116, com a LC 157/2016, fixa mínimo de 2% e máximo de 5%.','Use a alíquota do seu município para esse item da lista.');
  const esp=r2((v-dd)*al/100);
  add('ISS','Valor do ISS igual a (serviço − deduções) × alíquota',Math.abs(iss-esp)<0.005,'erro','ISS informado '+brl(iss)+'; esperado '+brl(esp)+'.','O imposto deve ser coerente com a base e a alíquota.','Calcule ('+brl(v)+' − '+brl(dd)+') × '+al+'% = '+brl(esp)+'.');
  if(n.s.ret==='1'&&n.d.tipo==='cpf')add('ISS','Retenção de ISS por pessoa física',false,'alerta','A nota indica ISS retido, mas o tomador é pessoa física.','Em regra a retenção é obrigação de pessoa jurídica indicada em lei.','Confirme se há obrigação de retenção.');
  if(n.e.regime==='simples')add('ISS','ISS no Simples Nacional',false,'alerta','No Simples o ISS é recolhido dentro do DAS.','A alíquota que vale é a efetiva do anexo, não a nominal do município.','Use a alíquota efetiva calculada na apuração do Simples.');
  if(n.e.mun.trim()&&n.d.mun.trim()&&n.e.mun.trim().toLowerCase()!==n.d.mun.trim().toLowerCase())add('Alertas','Município do prestador diferente do tomador',false,'alerta','O prestador e o tomador estão em municípios diferentes.','Em regra o ISS é devido ao município do prestador, mas a LC 116 (art. 3º) lista exceções.','Confira se o item do serviço é uma exceção.');
  if(/mercadoria|produto|venda de/i.test(n.s.desc))add('Alertas','Descrição sugere venda de mercadoria',false,'alerta','A descrição parece venda de produto.','Venda de mercadoria usa NF-e (ICMS), não NFS-e.','Se for mercadoria, emita NF-e.');
  return L}
function totaisNF(n){let liq=0,ic=0,st=0;n.itens.forEach(it=>{liq+=r2(num(it.q)*num(it.v)-num(it.dsc));ic+=num(it.ic);if(it.cst==='10'||it.cst==='30')st+=num(it.ist)});return{liq:r2(liq),icms:r2(ic),st:r2(st),total:num(n.t.total)}}
function totaisNFSe(n){return{total:num(n.s.valor),imp:num(n.s.iss)}}
function inssFaixas(b){b=Math.min(b,8475.55);let p=0;const out=[];for(const x of INSS_F){if(b>p){const parte=r2(Math.min(b,x[0])-p);out.push({parte,a:x[1],v:r2(parte*x[1]/100)})}p=x[0]}return out}
function inssCalc(b){return r2(inssFaixas(b).reduce((t,x)=>t+x.v,0))}
const IR_F=[[2428.80,0,0],[2826.65,7.5,182.16],[3751.05,15,394.16],[4664.68,22.5,675.49],[Infinity,27.5,908.73]];
const INSS_F=[[1621.00,7.5],[2902.84,9],[4354.27,12],[8475.55,14]];
function irrfCalc(b,inss,dep){
  const legal=inss+dep*189.59,ded=Math.max(legal,607.20),base=Math.max(0,b-ded),f=IR_F.find(x=>base<=x[0]);
  const imp=Math.max(0,base*f[1]/100-f[2]);let red=0;
  if(b<=5000)red=Math.min(imp,312.89);else if(b<=7350)red=Math.min(imp,Math.max(0,978.62-0.133145*b));
  return{ded:r2(ded),simples:legal<607.20,base:r2(base),imp:r2(imp),red:r2(red),irrf:r2(Math.max(0,imp-red)),aliq:f[1]}}
function repHtml(L,msg){
  const erros=L.filter(x=>!x.ok&&x.nivel==='erro'),als=L.filter(x=>!x.ok&&x.nivel==='alerta'),oks=L.filter(x=>x.ok);
  const pctOk=Math.round(oks.length/L.length*100);
  const card=x=>`<div class="res ${x.nivel==='erro'?'err':'warn'}"><div class="row"><span class="pill ${x.nivel==='erro'?'err':'warn'}">${x.nivel==='erro'?'Erro: bloqueia o envio':'Alerta'}</span><strong>${esc(x.g)} · ${esc(x.t)}</strong></div>
    <dl><dt>O que aconteceu</dt><dd>${esc(x.m)}</dd><dt>Por que importa</dt><dd>${esc(x.p)}</dd><dt>Como corrigir</dt><dd>${esc(x.c)}</dd></dl></div>`;
  return `<div class="stack">${msg||''}
    <div class="row"><strong>${oks.length} de ${L.length} verificações aprovadas</strong><span class="pill ${erros.length?'err':'ok'}">${erros.length} erro${erros.length===1?'':'s'}</span><span class="pill ${als.length?'warn':''}">${als.length} alerta${als.length===1?'':'s'}</span></div>
    <div class="bar ${erros.length?'err':''}"><i style="width:${pctOk}%"></i></div>
    ${erros.map(card).join('')}${als.map(card).join('')}
    <details><summary>Ver as ${oks.length} verificações aprovadas</summary><ul>${oks.map(x=>`<li>${esc(x.g)} · ${esc(x.t)}</li>`).join('')}</ul></details></div>`}
function chaveRes(k){
  k=digits(k);const campos=[['UF (cUF)',k.slice(0,2)],['Ano e mês',k.slice(2,6)],['CNPJ do emitente',k.slice(6,20)],['Modelo',k.slice(20,22)],['Série',k.slice(22,25)],['Número da nota',k.slice(25,34)],['Tipo de emissão',k.slice(34,35)],['Código numérico',k.slice(35,43)],['Dígito verificador',k.slice(43,44)]];
  const ufNome=Object.keys(UFS).find(u=>UFS[u]===+k.slice(0,2));const mm=+k.slice(4,6);
  const chk=[];
  chk.push([k.length===44,'Tem 44 dígitos numéricos',k.length+' dígitos informados.']);
  if(k.length===44){
    chk.push([!!ufNome,'Código de UF existente',ufNome?'UF '+ufNome:'Código de UF '+k.slice(0,2)+' não existe.']);
    chk.push([mm>=1&&mm<=12,'Mês válido','Mês '+pad(mm,2)]);
    chk.push([cnpjOk(k.slice(6,20)),'CNPJ do emitente válido','Os dígitos do CNPJ '+(cnpjOk(k.slice(6,20))?'conferem.':'não conferem.')]);
    chk.push([k.slice(20,22)==='55'||k.slice(20,22)==='65','Modelo 55 (NF-e) ou 65 (NFC-e)','Modelo '+k.slice(20,22)]);
    const dv=dvChave(k.slice(0,43));chk.push([dv===k[43],'Dígito verificador (módulo 11)','Calculado '+dv+', informado '+k[43]+'.']);
  }
  return `<div class="stack">${k.length===44?`<div class="scroll"><table><tbody>${campos.map(c=>`<tr><th>${c[0]}</th><td class="mono">${esc(c[1])}</td></tr>`).join('')}</tbody></table></div>`:''}
  ${chk.map(c=>`<div class="res ${c[0]?'ok':'err'}"><strong>${c[0]?'✓':'✗'} ${esc(c[1])}</strong><span class="small">${esc(c[2])}</span></div>`).join('')}</div>`}
