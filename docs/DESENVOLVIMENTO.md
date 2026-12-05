# Guia para desenvolvedores

Instruções técnicas do projeto Emet · Desenvolvimento Contábil.

## Como rodar

### No GitHub Codespaces (recomendado)
1. Suba este projeto para um repositório seu no GitHub.
2. **Code → Codespaces → Create codespace on main**.
3. O ambiente instala as dependências e abre o sistema na porta 5173.

### Na sua máquina
```bash
npm install
npm run dev        # desenvolvimento, http://localhost:5173
npm test           # testes do motor contábil (rápidos, sem navegador)
npm run build      # gera dist/
npm run test:e2e   # teste de ponta a ponta no navegador (npx playwright install chromium antes)
```

### Publicar no GitHub Pages
Em **Settings → Pages**, escolha **Source: GitHub Actions**. O workflow `.github/workflows/deploy.yml` roda os testes, faz o build e publica a cada push na `main`.

## O que funciona fora do Claude
O sistema roda 100% no navegador e guarda os dados no `localStorage` (cada pessoa vê só os seus). Estas partes dependem do ambiente do Claude e ficam **indisponíveis** em Codespaces e GitHub Pages, sem quebrar o resto:

| Recurso | Fora do Claude |
|---|---|
| Gerar novas questões (Academia e Exame CRC) e o professor | Indisponível |
| Upload real de arquivos no portal do cliente | Indisponível (registro em texto) |
| Banco compartilhado entre pessoas | Indisponível (dados locais) |
| Download de arquivos (SPED simulado, modelos, pacote) | **Funciona** (download do navegador) |

Quer reativar a geração de questões? Veja a seção "Próximos passos" em `docs/MIGRACAO.md`.

## Estrutura
```
src/
  main.jsx, App.jsx          entrada React e controle de sessão
  components/                componentes React: Login, Logo, Shell, WorkTabs, StatusBar
  engine/                    motor contábil e fiscal, sem DOM (lib, core1 a core5)
  ui/                        telas ainda em template string (ui1 a ui6)
  styles/emet.css            identidade visual (azul-marinho, dourado, prata)
tests/                       testes do motor (npm test) e e2e (npm run test:e2e)
docs/MIGRACAO.md             como mover as telas restantes para React
```

O código está em **migração gradual para React**: a casca, o login, as abas de trabalho e a barra de status já são componentes React. As telas de negócio (painel, vendas, fiscal, folha…) ainda são escritas como template string e rodam dentro dessa casca. O guia `docs/MIGRACAO.md` explica o padrão para migrar uma tela por vez sem quebrar o resto.

## Licença
Código sob licença MIT (veja `LICENSE`). O nome "Emet", a logo e a identidade visual são do autor e não estão cobertos pela licença.
