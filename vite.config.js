import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/*
 * O motor contábil (src/engine) e as telas ainda em template string (src/ui) compartilham
 * funções e constantes entre arquivos, como se fossem um único script. Este plugin junta
 * os arquivos na ordem abaixo num módulo virtual, que o React importa uma única vez.
 * Ao migrar uma tela para React, remova o arquivo daqui. Veja docs/MIGRACAO.md.
 */
const ORDER = [
  'engine/lib.js', 'engine/core1.js', 'engine/core2.js', 'engine/core3.js', 'engine/core4.js', 'engine/core5.js', 'engine/bank.js', 'engine/core6.js', 'engine/core7.js', 'engine/core8.js', 'engine/core9.js', 'engine/core10.js', 'engine/faq.js', 'engine/docs.js',
  'ui/ui1.js', 'ui/ui2.js', 'ui/ui3.js', 'ui/ui4.js', 'ui/ui5.js', 'ui/ui6.js', 'ui/ui7.js',
];
const ID = 'virtual:emet-legacy';
const abs = (f) => fileURLToPath(new URL('./src/' + f, import.meta.url));

function emetLegacy() {
  return {
    name: 'emet-legacy',
    resolveId: (s) => (s === ID ? '\0' + ID : null),
    load(id) {
      if (id !== '\0' + ID) return null;
      ORDER.forEach((f) => this.addWatchFile(abs(f)));
      return ORDER.map((f) => `/* ---- ${f} ---- */\n` + readFileSync(abs(f), 'utf8')).join('\n');
    },
  };
}

// base './' deixa o build funcionar no GitHub Pages (repositório/subcaminho) e em qualquer pasta
export default defineConfig({ base: './', plugins: [react(), emetLegacy()], build: { chunkSizeWarningLimit: 1500 } });
