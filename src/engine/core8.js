/* ===== Emet · núcleo 8: tabelas por vigência, IRPF (carnê-leão), MEI e Lucro Real (LALUR simplificado) =====
   Valores de estudo conferidos em fontes públicas (ver TABELAS). Sempre confirme na legislação vigente. */
const TABELAS=[
 {id:'irpf',nome:'IRPF mensal (progressiva)',vig:'a partir de 01/2026',fonte:'Lei 9.250/1995 e Lei 15.270/2025; orientação da Receita Federal (dez/2025)',rev:'2026-12-04',
  desc:'Faixas: até 2.428,80 isento; até 2.826,65 a 7,5%; até 3.751,05 a 15%; até 4.664,68 a 22,5%; acima a 27,5%. Redutor da Lei 15.270: isenção efetiva até R$ 5.000 e redução gradual até R$ 7.350.'},
 {id:'mei',nome:'MEI (DAS e limite)',vig:'2026',fonte:'Receita Federal / Agência Brasil (jan/2026); LC 123/2006',rev:'2026-12-04',
  desc:'DAS = 5% do salário mínimo (R$ 81,05) + R$ 1,00 de ICMS (comércio/indústria) e/ou R$ 5,00 de ISS (serviços). Limite de R$ 81.000/ano.'},
 {id:'sm',nome:'Salário mínimo',vig:'2026',fonte:'Decreto de reajuste do salário mínimo 2026',rev:'2026-12-04',desc:'R$ 1.621,00.'},
 {id:'lr',nome:'IRPJ e CSLL (Lucro Real)',vig:'vigente',fonte:'Lei 9.249/1995; Lei 9.430/1996; Lei 7.689/1988',rev:'2026-12-04',
  desc:'IRPJ 15% + adicional de 10% sobre o que passar de R$ 20.000 por mês (R$ 60.000 no trimestre). CSLL 9% (empresas em geral). Compensação de prejuízo fiscal limitada a 30% do lucro do período.'},
 {id:'simples',nome:'Simples Nacional (anexos e faixas)',vig:'vigente',fonte:'LC 123/2006 e Resolução CGSN 140/2018',rev:'2026-12-04',desc:'Já usado nos cálculos do sistema. Limite de R$ 4,8 milhões de receita bruta em 12 meses.'},
 {id:'inss',nome:'INSS do empregado',vig:'conforme tabela do sistema',fonte:'Portaria interministerial de reajuste do RGPS',rev:'2026-12-04',desc:'O sistema usa a tabela progressiva configurada na folha. Confira o teto e as alíquotas do ano na Portaria vigente.'}
];

const IRPF_FAIXAS=[[2428.80,0,0],[2826.65,0.075,182.16],[3751.05,0.15,394.16],[4664.68,0.225,675.49],[Infinity,0.275,908.73]];
const IRPF_DEP=189.59,IRPF_SIMPL=607.20;
function irpfBruto(base){for(const [lim,a,d] of IRPF_FAIXAS)if(base<=lim)return r2(Math.max(0,base*a-d));return 0}
function irpfRedutor(renda,imp){let r=0;if(renda<=5000)r=312.89;else if(renda<=7350)r=978.62-0.133145*renda;return r2(Math.min(Math.max(r,0),imp))}
/* rend: rendimentos tributáveis do mês; ded: {prev, dep(n), pensao, lcx}; simpl: usa desconto simplificado se maior */
function irpfMensal(rend,ded){ded=ded||{};
 const legais=r2((ded.prev||0)+(ded.dep||0)*IRPF_DEP+(ded.pensao||0)+(ded.lcx||0)),usaS=!!ded.simpl&&IRPF_SIMPL>legais,desc=usaS?IRPF_SIMPL:legais;
 const base=r2(Math.max(0,rend-desc)),bruto=irpfBruto(base),red=irpfRedutor(rend,bruto),devido=r2(bruto-red);
 return{rend,desc,usaS,base,bruto,red,devido,efetiva:rend>0?devido/rend*100:0};
}
/* carnê-leão: lista de rendimentos de PF/exterior no mês */
function carneLeao(rends,ded){const tot=r2((rends||[]).reduce((t,x)=>t+num(x),0));const r=irpfMensal(tot,ded);r.darf=r.devido>=10?r.devido:0;r.obs=r.devido>0&&r.devido<10?'Imposto abaixo de R$ 10,00: não se emite DARF, acumula para o mês seguinte.':'';return r}

const MEI_SM=1621,MEI_LIM=81000;
function meiCalc({ativ,fat,mesesAno}){const m=Math.min(12,Math.max(1,mesesAno||12)),lim=MEI_LIM/12*m,base=r2(MEI_SM*0.05),add=ativ==='servico'?5:ativ==='ambos'?6:1;
 const exc=Math.max(0,fat-lim),pc=lim>0?exc/lim*100:0;
 const sit=exc===0?'ok':pc<=20?'excesso até 20%':'excesso acima de 20%';
 const msg=exc===0?'Dentro do limite. Continua MEI.':pc<=20?'Excedeu até 20%: continua no MEI neste ano, mas paga DAS complementar sobre o excesso e passa para ME no ano seguinte.':'Excedeu mais de 20%: desenquadramento retroativo a 1º de janeiro do ano, com tributação como ME desde então.';
 return{lim:r2(lim),base,add,das:r2(base+add),exc:r2(exc),pc,sit,msg}}

/* Lucro Real: LAIR + adições − exclusões = lucro real antes da compensação */
function lalur({lair,adic,excl,prej,periodo}){const adicoes=r2(num(adic)),exclusoes=r2(num(excl)),lrAnt=r2(num(lair)+adicoes-exclusoes);
 const lim=lrAnt>0?r2(lrAnt*0.30):0,comp=r2(Math.min(num(prej),lim)),lr=r2(lrAnt-(lrAnt>0?comp:0));
 const th=periodo==='mes'?20000:60000,irpj15=r2(Math.max(0,lr)*0.15),adicional=r2(Math.max(0,lr-th)*0.10);
 const csllBase=r2(lrAnt),csll=r2(Math.max(0,csllBase)*0.09);
 const saldoPrej=r2(num(prej)-comp+(lrAnt<0?-lrAnt:0));
 return{lrAnt,lim,comp,lr,irpj15,adicional,irpj:r2(irpj15+adicional),csll,total:r2(irpj15+adicional+csll),saldoPrej,th}}
