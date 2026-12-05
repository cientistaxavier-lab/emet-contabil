/* ===== Emet · núcleo 6: backup dos dados ===== */
const BK_APP='emet-contabil';
function backupExportar(){
 if(Store.mode==='db')E('O backup funciona no modo local. Aqui os dados ficam no banco compartilhado.');
 Store.flush();const dados={};
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('emet.')&&k!=='emet.sess')dados[k]=localStorage.getItem(k)}
 return{app:BK_APP,v:1,quando:new Date().toISOString(),dados}}
function backupValidar(o){
 if(!o||o.app!==BK_APP||o.v!==1||!o.dados||typeof o.dados!=='object')E('Este arquivo não é um backup do Emet.');
 const ks=Object.keys(o.dados);if(!ks.length)E('O backup está vazio.');
 ks.forEach(k=>{if(!/^emet\.[\w.\-]+$/.test(k)||typeof o.dados[k]!=='string')E('Backup com dados inválidos ('+k.slice(0,30)+').');try{JSON.parse(o.dados[k])}catch(e){E('Backup corrompido na parte "'+k+'".')}});
 const co=ks.filter(k=>k.startsWith('emet.co.')||k==='emet.v1.data').length;
 return{chaves:ks.length,empresas:co,quando:o.quando}}
function backupImportar(o){backupValidar(o);
 const velhas=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('emet.'))velhas.push(k)}
 velhas.forEach(k=>localStorage.removeItem(k));Object.keys(o.dados).forEach(k=>localStorage.setItem(k,o.dados[k]))}
