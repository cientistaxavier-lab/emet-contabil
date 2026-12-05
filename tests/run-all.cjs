// Gera os executores a partir de src/engine e roda cada um. Falha se alguma linha começar com FAIL/ERRO.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const os = require('node:os');

const jobs = [
  ['core.test.cjs', [], 'emet_run_core.js', ['presumido']],
  ['core.test.cjs', [], 'emet_run_core.js', ['simples']],
  ['core4.test.cjs', [], 'emet_run_core4.js', []],
  ['core7.test.cjs', [], 'emet_run_core7.js', []],
];
let bad = 0;
for (const [gen, , run, args] of jobs) {
  spawnSync(process.execPath, [path.join(__dirname, gen)], { stdio: 'inherit' });
  const r = spawnSync(process.execPath, [path.join(os.tmpdir(), run), ...args], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const falhas = out.split('\n').filter((l) => /^(FAIL|ERRO)/.test(l));
  console.log(`${gen} ${args.join(' ')}: ${falhas.length || r.status ? 'FALHOU' : 'ok'} (${out.split('\n').filter((l) => /^\s+ok /.test(l)).length} verificações)`);
  falhas.forEach((l) => console.log('   ' + l));
  if (falhas.length || r.status) bad++;
}
process.exit(bad ? 1 : 0);
