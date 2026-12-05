// Teste de ponta a ponta no build (dist/): login em React, abas, busca, status e SPED. Requer: npx playwright install chromium
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist');
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = createServer(async (req, res) => {
  try {
    const p = req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0];
    res.writeHead(200, { 'content-type': (tipos[extname(p)] || 'text/plain') + '; charset=utf-8' });
    res.end(await readFile(join(root, p)));
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${srv.address().port}/`;

let falhas = 0;
const ok = (c, m) => { console.log((c ? '  ok ' : 'FAIL ') + m); if (!c) falhas++; };
const browser = await chromium.launch();
for (const [nome, vp] of [['desktop', { width: 1440, height: 900 }], ['celular', { width: 390, height: 844 }]]) {
  console.log(nome);
  const p = await (await browser.newContext({ viewport: vp })).newPage();
  p.on('pageerror', (e) => { console.log('FAIL erro de página: ' + e.message); falhas++; });
  await p.goto(url);
  await p.waitForSelector('#login .btn.primary:not([disabled])', { timeout: 20000 });
  await p.click('#login button[type=submit]');
  ok(await p.isVisible('.lgerr'), 'login exige usuário');
  await p.fill('#lg-u', 'Maria Teste');
  await p.click('#login button[type=submit]');
  await p.waitForSelector('#login', { state: 'detached' });
  ok(true, 'login entra e some');
  await p.click('[data-a=seed][data-r=presumido]');
  await p.click('[data-a=modal-ok]');
  await p.waitForSelector('.wtab', { timeout: 20000 });
  await p.waitForSelector('[data-a=tour-end]', { timeout: 5000 }).then(() => p.click('[data-a=tour-end]')).catch(() => {});
  await p.evaluate(() => window.__emet.go('contabil'));
  await p.evaluate(() => window.__emet.go('fiscal'));
  await p.waitForTimeout(300);
  ok((await p.$$('.wtab')).length >= 2, 'abas de trabalho (React) aparecem');
  ok((await p.textContent('#status')).includes('Regime: Lucro Presumido'), 'barra de status (React) mostra o regime');
  await p.click('.wtab:nth-child(1) button');
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__emet.UI.mod) !== 'fiscal', 'clicar na aba troca de módulo');
  await p.keyboard.press('Control+k');
  await p.type('#qs-in', 'balancete');
  ok((await p.$$('.qr')).length > 0, 'busca rápida (Ctrl K) acha resultados');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__emet.UI.mod) === 'contabil', 'Enter abre a tela escolhida');
  await p.evaluate(() => { window.__emet.UI.tab.fi2 = 'sped'; window.__emet.go('fiscal'); });
  await p.click('[data-a=sp-gen]');
  await p.waitForSelector('.spchk li');
  ok((await p.$$('.spchk li')).length > 5, 'SPED simulado gera e confere');
  ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'sem rolagem lateral');
  await p.click('[data-a=logout]').catch(() => {});
  if (nome === 'desktop') ok(await p.waitForSelector('#login', { timeout: 3000 }).then(() => true, () => false), 'Sair volta ao login');
}
await browser.close();
srv.close();
console.log(falhas ? `${falhas} falha(s)` : 'tudo certo');
process.exit(falhas ? 1 : 0);
