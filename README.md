# Emet · Desenvolvimento Contábil

Sistema web de **estudos** que reproduz a rotina de um escritório de contabilidade: cadastros, compras, vendas e notas fiscais (com validação), financeiro e conciliação bancária, escrituração (diário, razão, balancete, DRE e balanço), apuração de impostos, obrigações e SPED simulado, folha e departamento pessoal, carteira de clientes, portal do cliente, honorários e uma Academia (trilhas, quiz, casos práticos e preparação para o Exame de Suficiência).

> **Material didático.** As regras fiscais, trabalhistas e tributárias estão simplificadas e os arquivos SPED, DCTFWeb e PGDAS-D são **simulações**. Não substitui a legislação nem um contador. Não use dados reais de clientes: o login é só visual e tudo fica no navegador de quem usa.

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

## Novidades desta versão

- **Banco de questões offline** (104 questões, 8 por matéria do Exame CRC) e **modo prova** com cronômetro, sem consulta e correção só no final. Não são questões oficiais do CFC e precisam de revisão antes de qualquer uso comercial.
- **Backup**: exportar e importar todos os dados do navegador em um arquivo JSON (Gestão, Dados).
- **Tour guiado** no primeiro acesso, **ajuda por tela** (botão "?": o que faz, base legal, erro mais comum) e **glossário** pesquisável (também na busca Ctrl K).
- **Obrigações extras simuladas**: EFD-Contribuições, EFD-Reinf, ECD, ECF e DIRF (histórica, extinta a partir de 2025), com conferência antes de "transmitir".
- **Calculadoras**: IRPF mensal e carnê-leão (tabela 2026 com a redução da Lei 15.270/2025), MEI (DAS e limite) e Lucro Real com LALUR simplificado.
- **Tabelas por vigência**: cada parâmetro mostra vigência, fonte e data da última revisão.
- **Progresso**: meta semanal, histórico dos últimos 7 dias, desempenho por matéria e certificado de estudos em PNG.
- **Acessibilidade**: tamanho do texto, alto contraste, link para pular ao conteúdo, respeito a "reduzir movimento".
- **Rotina do dia** por perfil (estagiário, analista, diretor, contador): gerada sozinha a cada novo dia, com tarefas encadeadas (ao concluir uma, surge a próxima etapa), botão "Quero mais uma tarefa" e sequência de dias seguidos.
- Dois novos cenários em **Caça ao erro** (CNPJ inválido e lançamento em duplicidade).

Todo o conteúdo é didático. Tabelas e alíquotas precisam ser conferidas na legislação vigente antes de qualquer uso profissional.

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

## Perfis para treinar
Estagiário, analista, diretor, contador (escritório externo) e cliente (portal). Cada um enxerga e pode fazer coisas diferentes, como na rotina real. A separação de perfis é visual e didática, não é segurança.

## Aviso sobre questões geradas por IA
As questões geradas (quando disponíveis) podem conter erros: confira na legislação e nas normas (CPC, NBC) antes de estudar por elas. O projeto não tem vínculo com o CFC nem com o exame oficial.

## Licença
Código sob licença MIT (veja `LICENSE`). O nome "Emet", a logo e a identidade visual são do autor e não estão cobertos pela licença.
