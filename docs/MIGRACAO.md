# Migrando as telas para React

## Como funciona hoje
- `src/engine/*` é o motor (regras contábeis e fiscais). **Não depende de React nem de DOM** (exceto `cap()` para recursos do navegador). É a parte mais valiosa e já tem testes (`npm test`).
- `src/ui/*` são as telas legadas: funções que devolvem HTML (template string) e um mapa de ações `A['nome']` ligado por `data-a="nome"` (delegação de eventos em `document`).
- `vite.config.js` junta `engine/*` e `ui/*` num módulo virtual (`virtual:emet-legacy`) porque os arquivos compartilham funções e constantes entre si. O `App.jsx` importa esse módulo depois que o `Shell` existe.
- A comunicação entre React e legado é por `window.__emet` (`UI`, `A`, `Store`, `Me`, `go`, `entrar`, `sair`) e por eventos (`emet:ready`, `emet:logout`, `emet:chrome`).

## Já em React
`Login`, `Logo`, `Shell`, `WorkTabs` (abas de trabalho) e `StatusBar`. O motor publica os dados no evento `emet:chrome`; o componente só desenha.

## Padrão para migrar uma tela (exemplo: Painel)
1. Crie `src/components/Painel.jsx`. Leia os dados do motor com as mesmas funções que a tela legada usa (`list('titles')`, `balancete(...)`, `filaOffice()`…). Para reagir a mudanças, ouça `emet:chrome` ou crie um evento `emet:data` disparado em `Store.on(...)`.
2. Troque os `data-a="..."` por `onClick={() => A['nome'](...)}`. As ações do motor (`A[...]`) continuam funcionando.
3. Registre a tela: em `ui1.js`, `VIEWS.painel` passa a devolver um contêiner vazio (`<div id="react-painel"></div>`) e o componente é montado nele com `createPortal`. Quando todas as telas estiverem migradas, o `Shell` renderiza `<Routes>` e `#main` deixa de existir.
4. Remova o código legado da tela, rode `npm test` e `npm run test:e2e`.

Ordem sugerida: Painel → Cadastros → Compras → Vendas → Financeiro → Contabilidade → Fiscal → Folha → Escritório e Portal → Gestão → Academia.

## Próximos passos úteis
- **Gerar questões fora do Claude:** `UI.smp` é o gerador. Dá para implementar uma função com a mesma assinatura (`smp.json(prompt)`) chamando sua própria API de IA por um servidor seu (nunca coloque chave de API no front-end).
- **Dados compartilhados:** `Store` tem um modo `db` e um modo local. Dá para criar um terceiro modo com Supabase ou Firebase, mantendo a mesma interface (`apply`, `list`, `G`).
- **TypeScript e ESLint:** o motor é bom candidato a migrar para TypeScript primeiro.
