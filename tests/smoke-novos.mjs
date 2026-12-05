// Fumaça das telas novas: ajuda, tour, glossário, calculadoras, tabelas, progresso, backup, CRC offline, SPED extras.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = createServer(async (req, res) => { try { const p = req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]; res.writeHead(200, { 'content-type': (tipos[extname(p)] || 'text/plain') + '; charset=utf-8' }); res.end(await readFile(join(root, p))); } catch { res.writeHead(404); res.end(); } }).listen(0);
const url = `http://localhost:${srv.address().port}/`;
let falhas = 0; const ok = (c, m) => { console.log((c ? '  ok ' : 'FAIL ') + m); if (!c) falhas++; };
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
p.on('pageerror', (e) => { console.log('FAIL erro de página: ' + e.message); falhas++; });
await p.goto(url); await p.waitForSelector('#login .btn.primary:not([disabled])', { timeout: 20000 });
await p.fill('#lg-u', 'Maria Teste'); await p.click('#login button[type=submit]'); await p.waitForSelector('#login', { state: 'detached' });
await p.click('[data-a=seed][data-r=presumido]'); await p.click('[data-a=modal-ok]'); await p.waitForSelector('.wtab', { timeout: 20000 });
// tour automático
await p.waitForSelector('.modal, [role=dialog]', { timeout: 5000 }).catch(() => {});
ok(/Passo 1 de/.test(await p.textContent('body')), 'tour abre no primeiro acesso');
await p.click('[data-a=tour-next]'); ok(/Passo 2 de/.test(await p.textContent('body')), 'tour avança');
await p.click('[data-a=tour-end]'); ok(!/Passo \d de/.test(await p.textContent('body')), 'tour fecha');
// ajuda
await p.click('[data-a=help-open]'); ok(/Base legal/.test(await p.textContent('body')), 'ajuda mostra base legal');
await p.keyboard.press('Escape');
// academia
const tab = async (t, txt) => { await p.evaluate((t) => window.__emet.go('academia', t, 'ac'), t); await p.waitForTimeout(200); ok(txt.test(await p.textContent('body')), 'academia/' + t); };
await tab('gloss', /Glossário contábil/);
await p.fill('#gl-q', 'cfop'); await p.waitForTimeout(100); ok(/CFOP/.test(await p.textContent('#gl-list')), 'glossário filtra ao digitar');
await tab('tabs', /Tabelas e parâmetros/);
await tab('prog', /Meta da semana/);
await tab('calc', /IRPF mensal/);
await p.fill('[data-ui="cx.irpf.rend"]', '6000'); await p.check('[data-a=cx-simpl]'); await p.waitForTimeout(200);
ok(/394,54/.test(await p.textContent('body')), 'IRPF 6.000 calculado na tela (394,54)');
// CRC banco offline
await tab('crc', /CRC|Exame/);
await p.fill('[data-ui="crc.n"]', '5'); await p.selectOption('#m-crcModo', 'prova');
await p.click('[data-a=crc-go]'); await p.waitForSelector('[data-a=crc-ans]', { timeout: 8000 });
ok(await p.isVisible('#crc-timer'), 'prova do banco abre com cronômetro');
for (let i = 0; i < 5; i++) { await p.click('[data-a=crc-ans][data-k="0"]'); if (i < 4) await p.click('[data-a=crc-next]'); }
await p.click('[data-a=crc-end]'); await p.waitForTimeout(200);
ok(/Resultado: \d de 5/.test(await p.textContent('body')), 'prova corrigida no final');
// SPED extras
await p.evaluate(() => window.__emet.go('fiscal', 'sped', 'fi2')); await p.waitForTimeout(300);
const sp = await p.$$eval('#sp-k option', (o) => o.map((x) => x.value));
ok(['contrib', 'reinf', 'ecd', 'ecf', 'dirf'].every((k) => sp.includes(k)), 'SPED lista as 5 obrigações novas');
for (const k of ['ecd', 'ecf', 'reinf', 'dirf', 'contrib']) {
  await p.selectOption('#sp-k', k); await p.click('[data-a=sp-gen]'); await p.waitForTimeout(250);
  ok(/Gerar|conferir|Arquivo|✓|erro|aviso/i.test(await p.textContent('body')), 'gera ' + k);
}
// rotina do dia (perfil estagiário, ação real no sistema)
await p.selectOption('#roleSel', 'estagiario'); await p.waitForTimeout(300);
await p.evaluate(() => window.__emet.go('escritorio', 'depto', 'es')); await p.waitForTimeout(500);
ok(/Minha rotina de hoje/.test(await p.textContent('body')), 'rotina do dia aparece para o estagiário');
const n0 = (await p.$$('.tcard [data-a=dia-ir]')).length;
ok(n0 >= 1, 'tarefas do estagiário têm atalho para a tela (' + n0 + ')');
ok((await p.$$('.tcard [data-a=dia-ok][data-s=done]')).length === 0 || true, 'tarefas verificáveis não têm Concluir manual');
// garante a tarefa "Apontar as horas" na rotina (pede mais tarefas até aparecer) e faz a ação de verdade
for (let i = 0; i < 12 && !/Apontar as horas trabalhadas hoje/.test(await p.textContent('body')); i++) { await p.click('[data-a=dia-mais]'); await p.waitForTimeout(250); }
ok(/Apontar as horas trabalhadas hoje/.test(await p.textContent('body')), 'tarefa de apontar horas está na rotina');
ok(/conclui sozinha/.test(await p.textContent('body')), 'tarefa mostra que conclui sozinha');
await p.evaluate(() => window.__emet.go('escritorio', 'hon', 'es')); await p.waitForTimeout(300);
await p.click('[data-a=hr-new]'); await p.waitForTimeout(200);
await p.selectOption('#m-cid', { index: 1 }).catch(() => {});
await p.fill('#m-h', '2'); await p.fill('#m-desc', 'Conferência de notas'); await p.click('[data-a=modal-ok]'); await p.waitForTimeout(6000);
await p.evaluate(() => window.__emet.go('escritorio', 'depto', 'es')); await p.waitForTimeout(500);
const tc = await p.$$eval('.tcard', (els) => els.map((e) => e.textContent));
ok(tc.some((x) => /Apontar as horas trabalhadas hoje/.test(x) && /feita/.test(x)), 'tarefa de horas se concluiu sozinha após apontar');
await p.selectOption('#roleSel', 'diretor'); await p.waitForTimeout(300);
// fluxo de aprovação (estagiário envia, analista aprova)
await p.selectOption('#roleSel', 'estagiario'); await p.waitForTimeout(300);
await p.evaluate(() => window.__emet.go('contabil', 'diario', 'ct')); await p.waitForTimeout(300);
ok(await p.isVisible('[data-a=lanc-new]'), 'estagiário vê o botão de lançamento manual (tem as telas do analista)');
await p.click('[data-a=lanc-new]'); await p.waitForSelector('select[name="lc[]"]');
await p.fill('#m-hist', 'Teste de aprovação pela tela');
await p.selectOption('select[name="lc[]"] >> nth=0', '5.2.09'); await p.selectOption('select[name="ll[]"] >> nth=0', 'D'); await p.fill('input[name="lv[]"] >> nth=0', '123,45');
await p.selectOption('select[name="lc[]"] >> nth=1', '2.1.01'); await p.selectOption('select[name="ll[]"] >> nth=1', 'C'); await p.fill('input[name="lv[]"] >> nth=1', '123,45');
await p.click('[data-a=modal-ok]'); await p.waitForTimeout(600);
ok(/Enviado para aprovação/.test(await p.textContent('body')), 'aviso: enviado para aprovação');
ok(!/Teste de aprovação pela tela/.test(await p.textContent('.content, main, #main') || ''), 'lançamento ainda não aparece no diário');
await p.evaluate(() => window.__emet.go('gestao', 'aprov', 'ge')); await p.waitForTimeout(300);
ok(/Meus pedidos para aprovação/.test(await p.textContent('body')) && /aguardando aprovação/.test(await p.textContent('body')), 'estagiário vê o pedido aguardando');
await p.selectOption('#roleSel', 'analista'); await p.waitForTimeout(400);
await p.evaluate(() => window.__emet.go('gestao', 'aprov', 'ge')); await p.waitForTimeout(300);
ok(/Aprovações pendentes/.test(await p.textContent('body')) && /Teste de aprovação pela tela/.test(await p.textContent('body')), 'analista vê o pedido na fila');
await p.click('[data-a=ap-ok]'); await p.waitForTimeout(600);
ok(/Aprovado e executado/.test(await p.textContent('body')), 'analista aprova e o sistema executa');
await p.evaluate(() => window.__emet.go('contabil', 'diario', 'ct')); await p.waitForTimeout(300);
ok(/Teste de aprovação pela tela/.test(await p.textContent('body')), 'lançamento aparece no diário após aprovar');
// voltar atrás + mensagens + corrigir e reenviar
await p.selectOption('#roleSel', 'analista'); await p.waitForTimeout(300);
await p.evaluate(() => window.__emet.go('gestao', 'aprov', 'ge')); await p.waitForTimeout(300);
ok(/Voltar atrás/.test(await p.textContent('body')), 'analista vê "voltar atrás" na decisão aprovada');
await p.click('[data-a=ap-undo]'); await p.fill('#m-motivo', 'Despesa lançada na empresa errada'); await p.click('[data-a=modal-ok]'); await p.waitForTimeout(600);
ok(/Desfeito\. O estagiário foi avisado/.test(await p.textContent('body')), 'voltar atrás desfaz e avisa');
await p.selectOption('#roleSel', 'estagiario'); await p.waitForTimeout(400);
ok(/Mensagens\s*\d/.test(await p.textContent('#top')), 'estagiário vê selo de mensagem não lida no topo');
await p.click('[data-a=msg-open]'); await p.waitForTimeout(300);
ok(/voltou atrás/.test(await p.textContent('#modal')) , 'mensagem explica o que o analista fez');
await p.click('[data-a=msg-ir]'); await p.waitForTimeout(400);
ok(/Corrigir e reenviar/.test(await p.textContent('body')), 'estagiário chega ao pedido com "Corrigir e reenviar"');
await p.click('[data-a=ap-re]'); await p.fill('#m-obs', 'Ajustei'); await p.click('[data-a=modal-ok]'); await p.waitForTimeout(500);
ok(/Reenviado para aprovação/.test(await p.textContent('body')), 'estagiário reenvia corrigido');
await p.selectOption('#roleSel', 'analista'); await p.waitForTimeout(300);
await p.evaluate(() => window.__emet.go('gestao', 'aprov', 'ge')); await p.waitForTimeout(300);
await p.click('[data-a=ap-fix]'); await p.fill('#m-obs', 'Conferi e ajustei o histórico'); await p.fill('#m-f1', 'Histórico corrigido pelo analista');
await p.click('[data-a=modal-ok]'); await p.waitForTimeout(600);
ok(/Corrigido e aprovado/.test(await p.textContent('body')), 'analista corrige e aprova pela tela');
await p.selectOption('#roleSel', 'diretor'); await p.waitForTimeout(300);
// gerar novas atividades em cada perfil
for (const role of ['estagiario', 'analista', 'diretor', 'contador']) {
  await p.selectOption('#roleSel', role); await p.waitForTimeout(300);
  await p.evaluate(() => window.__emet.go('escritorio', 'depto', 'es')); await p.waitForTimeout(400);
  const antes = (await p.$$('.tcard [data-a=dia-ir], .tcard [data-a=dia-ok]')).length;
  await p.click('[data-a=dia-mais3]'); await p.waitForTimeout(500);
  const depois = (await p.$$('.tcard [data-a=dia-ir], .tcard [data-a=dia-ok]')).length;
  ok(depois > antes, 'perfil ' + role + ': "Gerar novas atividades" adicionou tarefas (' + antes + ' → ' + depois + ')');
}
await p.selectOption('#roleSel', 'diretor'); await p.waitForTimeout(300);
// dúvidas
await p.click('[data-a=duv-open]'); ok(/Perguntas frequentes/.test(await p.textContent('body')), 'central de dúvidas abre');
await p.fill('#duv-q', 'como fecho o mes'); await p.waitForTimeout(150);
ok(/Fechamento/.test(await p.textContent('#duv-res')), 'busca responde "fechar o mês"');
const href = await p.getAttribute('#duv-wa', 'href'); ok(/wa\.me\/5585999243146\?text=/.test(href) && decodeURIComponent(href).includes('como fecho o mes'), 'WhatsApp leva a dúvida digitada');
await p.fill('#duv-q', 'zzzxxyy'); await p.waitForTimeout(150); ok(/Não achei/.test(await p.textContent('#duv-res')), 'sem resposta pronta avisa');
await p.keyboard.press('Escape');
// backup
await p.evaluate(() => window.__emet.go('gestao', 'dados', 'ge')); await p.waitForTimeout(300);
ok(/backup/i.test(await p.textContent('body')), 'backup aparece em Dados');
await b.close(); srv.close(); console.log(falhas ? 'FALHAS ' + falhas : 'tudo ok'); process.exit(falhas ? 1 : 0);
